#!/usr/bin/env node

const { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { ensureBuildTmpdir } = require('./lib/build-tmpdir.cjs');
const { certifyAssistantServer } = require('./lib/smoke-assistant-server.cjs');

const rootDir = process.cwd();
const outputDir = join(rootDir, 'build/desktop');
const version = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8')).version;
const rpmPath = readdirSync(outputDir)
  .filter((name) => name.endsWith('.rpm') && name.includes(version))
  .map((name) => join(outputDir, name))
  .sort((left, right) => statSync(right).mtimeMs - statSync(left).mtimeMs)[0];

if (!rpmPath || !existsSync(rpmPath)) fail(`RPM ${version} mancante in ${outputDir}`);

require('./lib/rpm-runtime.cjs').certifyRpm(rpmPath);

// The program as the package installs it; the PDF runtime is the one certified with the bundle.
ensureBuildTmpdir();
const temporary = mkdtempSync(join(tmpdir(), 'doku-rpm-smoke-'));
execFileSync('sh', ['-c', 'rpm2cpio "$1" | cpio -idm --quiet -f "*export-runtime*"', 'sh', rpmPath], { cwd: temporary, stdio: 'inherit' });
certifyAssistantServer({
  executable: join(temporary, 'opt/Doku/doku'),
  asar: join(temporary, 'opt/Doku/resources/app.asar'),
})
  .finally(() => rmSync(temporary, { recursive: true, force: true }))
  .then(
    () => console.log(`Certificazione RPM senza dipendenze superata: ${rpmPath}`),
    (error) => fail(error.message),
  );

function fail(message) {
  console.error(`Certificazione RPM fallita: ${message}`);
  process.exit(1);
}
