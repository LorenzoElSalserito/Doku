#!/usr/bin/env node
const fs = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { execFileSync } = require('node:child_process');
const { certifyExportRuntime } = require('./lib/smoke-export-runtime.cjs');
const { certifyAssistantServer } = require('./lib/smoke-assistant-server.cjs');
const { ensureBuildTmpdir } = require('./lib/build-tmpdir.cjs');
const { version } = require('../package.json');
const artifact = join(__dirname, `../build/desktop/doku_v${version}.deb`);
ensureBuildTmpdir();
const temporary = fs.mkdtempSync(join(tmpdir(), 'doku-deb-smoke-'));
certify()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => fs.rmSync(temporary, { recursive: true, force: true }));

async function certify() {
  const actual = execFileSync('dpkg-deb', ['-f', artifact, 'Version'], { encoding: 'utf8' }).trim();
  if (actual !== version) throw new Error(`DEB version mismatch: ${actual}`);
  execFileSync('dpkg-deb', ['--extract', artifact, temporary], { stdio: 'inherit' });
  certifyExportRuntime(join(temporary, 'opt/Doku/resources/export-runtime'));
  await certifyAssistantServer({
    executable: join(temporary, 'opt/Doku/doku'),
    asar: join(temporary, 'opt/Doku/resources/app.asar'),
  });
  console.log(`Finalized DEB runtime verified: ${artifact}`);
}
