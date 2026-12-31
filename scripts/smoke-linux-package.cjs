#!/usr/bin/env node

const { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { listPackage } = require('@electron/asar');
const { certifyExportRuntime } = require('./lib/smoke-export-runtime.cjs');
const { certifyAssistantServer } = require('./lib/smoke-assistant-server.cjs');

const rootDir = process.cwd();
const outputDir = join(rootDir, 'build/desktop');
const unpackedDir = join(outputDir, 'linux-unpacked');
const packageJson = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8'));
const appImage = readdirSync(outputDir)
  .filter((name) => name.endsWith('.AppImage') && name.includes(packageJson.version))
  .map((name) => join(outputDir, name))
  .sort((left, right) => statSync(right).mtimeMs - statSync(left).mtimeMs)[0];

const requiredFiles = [
  'doku',
  'resources/app.asar',
  'resources/export-runtime/printStylesheet.css',
  'resources/export-runtime/katex/katex.min.css',
  'resources/export-runtime/katex/fonts/KaTeX_Main-Regular.woff2',
  'resources/export-runtime/scripts/render_weasy_pdf.py',
  'resources/export-runtime/weasy-python/bin/python',
  'resources/export-runtime/latex/bin/pandoc',
  'resources/export-runtime/latex/bin/lualatex',
  'resources/export-runtime/latex/share/texlive/texmf-dist/web2c/texmf.cnf',
  'resources/export-runtime/linux-runtime.json',
];

if (!appImage) fail(`AppImage ${packageJson.version} mancante in ${outputDir}`);
assertExists(appImage, 'AppImage portabile');
assertExists(unpackedDir, 'directory linux-unpacked');

for (const relativePath of requiredFiles) {
  assertExists(join(unpackedDir, relativePath), `runtime bundle: ${relativePath}`);
}

const asarEntries = listPackage(join(unpackedDir, 'resources/app.asar'));
if (asarEntries.some((entry) => entry === '/node_modules' || entry.startsWith('/node_modules/'))) {
  fail('app.asar contiene node_modules: dipendenze non pre-bundled');
}
console.log('- app.asar senza node_modules runtime');
certifyExportRuntime(join(unpackedDir, 'resources/export-runtime'));

// The AppImage itself, as assistants start it; where it cannot mount (CI without FUSE), its content.
const mounts = existsSync('/dev/fuse') && /libfuse\.so\.2/.test(execFileSync('sh', ['-c', 'PATH="$PATH:/sbin:/usr/sbin" ldconfig -p'], { encoding: 'utf8' }));
const extracted = mounts ? null : mkdtempSync(join(tmpdir(), 'doku-appimage-'));
if (extracted) execFileSync(appImage, ['--appimage-extract'], { cwd: extracted, stdio: 'ignore' });
certifyAssistantServer({
  executable: extracted ? join(extracted, 'squashfs-root/AppRun') : appImage,
  asar: join(unpackedDir, 'resources/app.asar'),
  appImage: true,
}).finally(() => extracted && rmSync(extracted, { recursive: true, force: true })).then(
  () => {
    console.log(`Certificazione bundle Linux superata: ${appImage}`);
    console.log(`Dimensione: ${formatBytes(statSync(appImage).size)}`);
    console.log('Runtime applicativi richiesti inclusi: Electron, Pandoc, LuaLaTeX, Python, WeasyPrint.');
  },
  (error) => fail(error.message),
);

function assertExists(path, label) {
  if (!existsSync(path)) fail(`${label}: mancante in ${path}`);
  console.log(`- ${label}`);
}

function formatBytes(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fail(message) {
  console.error(`Certificazione bundle Linux fallita: ${message}`);
  process.exit(1);
}
