const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { tmpdir } = require('node:os');
const { join, sep } = require('node:path');
const { createInterface } = require('node:readline');
const { extractFile } = require('@electron/asar');
const { ensureBuildTmpdir } = require('./build-tmpdir.cjs');

const SERVER = 'out/main/mcp/doku-mcp.cjs';
const META = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientCapabilities': {},
};

/**
 * Starts the packaged MCP server the way an AI assistant does: the packaged
 * program in Node mode runs the server file taken out of the app, with no
 * PATH of the host. It must read a shared vault, refuse to write in it, and
 * give nothing at all once the vault is no longer shared. An AppImage is
 * tried as on a system that denies user namespaces (Ubuntu 24.04 and later).
 */
async function certifyAssistantServer({ executable, asar, appImage = false }) {
  ensureBuildTmpdir();
  const temporary = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'doku assistant ')));
  try {
    const file = join(temporary, 'doku-mcp.cjs');
    // Entries of the archive use the separator of the system that built it.
    fs.writeFileSync(file, extractFile(asar, SERVER.split('/').join(sep)));
    const vault = join(temporary, 'My vault');
    fs.mkdirSync(vault);
    fs.writeFileSync(join(vault, 'Città.md'), '# Città\n\nperché no\n');
    const share = (vaults) => fs.writeFileSync(join(temporary, 'settings.json'), JSON.stringify({ assistants: { vaults } }));
    const windows = process.platform === 'win32';
    const denied = join(temporary, 'denied');
    if (appImage) {
      fs.mkdirSync(denied);
      fs.writeFileSync(join(denied, 'unshare'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    }
    const start = (requests) =>
      talk(executable, [file, '--vault', vault, ...(appImage ? ['--no-sandbox'] : [])], {
        ...(windows ? { SystemRoot: process.env.SystemRoot, WINDIR: process.env.WINDIR } : { PATH: `${appImage ? `${denied}:` : ''}/usr/bin:/bin` }),
        HOME: temporary, USERPROFILE: temporary, TEMP: temporary, TMP: temporary,
        // Not the folder removed below: an AppImage mounts itself here and lets go a moment after it ends.
        TMPDIR: tmpdir(),
        ELECTRON_RUN_AS_NODE: '1',
        DOKU_DATA_DIR: temporary,
      }, requests);
    const call = (name, args) => ['tools/call', { name, arguments: args }];

    share([{ rootPath: vault, access: 'read' }]);
    const shared = await start([
      ['server/discover', {}],
      ['tools/list', {}],
      call('read_note', { path: 'Città.md' }),
      call('search_notes', { query: 'perché' }),
      // A separator that JSON allows as it is and some line readers end the line at.
      call('create_note', { path: 'New.md', content: 'x\u2028y' }),
    ]);
    const [discovered, listed, read, found, refused] = shared.answers;
    check(shared.code === 0, `ended with ${shared.code}: ${shared.stderr}`);
    check(discovered?.result?._meta?.['io.modelcontextprotocol/serverInfo']?.name === 'doku', 'server/discover');
    check(listed?.result?.tools?.length > 0, 'tools/list');
    check(read?.result?.content?.[0]?.text === '# Città\n\nperché no\n', 'read_note');
    check(JSON.parse(found?.result?.content?.[0]?.text ?? '[]')[0]?.path === 'Città.md', 'search_notes');
    check(refused?.error && fs.readdirSync(vault).join() === 'Città.md', 'a read-only vault was written');

    share([]);
    const closed = await start([['server/discover', {}]]);
    check(closed.code === 1 && closed.answers.length === 0, 'a vault that is not shared got an answer');
    console.log('- MCP server for assistants started from the packaged app, read-only and off when not shared');
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

function check(condition, what) {
  if (!condition) throw new Error(`Assistant server: ${what}`);
}

function talk(command, args, env, requests) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env, stdio: ['pipe', 'pipe', 'pipe'] });
    const answers = [];
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Assistant server: no answer in time. ${stderr}`));
    }, 60_000);
    child.on('error', reject);
    // The server may end before it reads: that is one of the cases.
    child.stdin.on('error', () => {});
    child.stderr.on('data', (chunk) => (stderr += String(chunk)));
    createInterface({ input: child.stdout }).on('line', (line) => answers.push(JSON.parse(line)));
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, answers, stderr });
    });
    requests.forEach(([method, params], index) =>
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: index + 1, method, params: { ...params, _meta: META } })}\n`));
    child.stdin.end();
  });
}

module.exports = { certifyAssistantServer };
