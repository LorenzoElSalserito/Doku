import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const meta = require('../../scripts/lib/release-meta.js')
const { DEBIAN, requirementsOf } = require('../../scripts/lib/linux-libraries.cjs')
const { APP_ID, ICON_SIZES, copyright, metainfo, transactionEnd } = require('../../scripts/linux-files.cjs')
const { lintianErrors } = require('../../scripts/verify-linux-packages.cjs')
const { build } = meta.readJson(meta.paths.desktopPackageJson)
const has = (command) => spawnSync('sh', ['-c', `command -v ${command}`], { stdio: 'ignore' }).status === 0
const electron = path.join(meta.paths.repoRoot, 'node_modules/electron/dist')

test('deb and rpm declare every library Electron asks for', { skip: process.platform !== 'linux' || !has('objdump') || !fs.existsSync(path.join(electron, 'electron')) }, () => {
  const deb = build.deb.depends.flatMap((item) => item.split(/\s*\|\s*/)).map((item) => item.replace(/ .*$/, ''))
  for (const [library] of requirementsOf(electron).libraries) {
    assert.ok(DEBIAN[library], `${library} has no Debian package in the table`)
    for (const name of DEBIAN[library]) assert.ok(deb.includes(name), `deb: ${name}`)
    if (!library.startsWith('ld-linux')) assert.ok(build.rpm.depends.includes(`${library}()(64bit)`), `rpm: ${library}`)
  }
})

test('a library carried by the PDF runtime does not answer for the app', { skip: !has('objdump') || !has('cc') }, (t) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'doku-libraries-'))
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }))
  const runtime = path.join(folder, 'resources/export-runtime')
  fs.mkdirSync(runtime, { recursive: true })
  const build = (...args) => assert.equal(spawnSync('cc', args, { cwd: folder, input: 'int main(void){return 0;}' }).status, 0)
  build('-shared', '-x', 'c', '-', '-Wl,-soname,libcarried.so.1', '-o', path.join(runtime, 'libcarried.so.1'))
  for (const program of ['app', 'resources/export-runtime/tool']) {
    build('-x', 'c', '-', '-x', 'none', '-Wl,--no-as-needed', path.join(runtime, 'libcarried.so.1'), '-o', program)
  }
  assert.equal(requirementsOf(folder).libraries.get('libcarried.so.1'), 'app')
  fs.rmSync(path.join(folder, 'app'))
  assert.equal(requirementsOf(folder).libraries.has('libcarried.so.1'), false)
})

test('an rpm may ask for system libraries by name, and for nothing the bundle has to carry', () => {
  const { verifyRequirements } = require('../../scripts/lib/rpm-runtime.cjs')
  assert.doesNotThrow(() => verifyRequirements(['libgbm.so.1()(64bit)', 'libc.so.6(GLIBC_2.35)(64bit)', 'xdg-utils']))
  for (const entry of ['libgbm.so.1(GBM_9)(64bit)', 'libpango-1.0.so.0', 'libluatex.so.1()(64bit)', '__proto__()(64bit)']) {
    assert.throws(() => verifyRequirements([entry]), entry)
  }
})

test('the application card names this version and speaks the six languages', () => {
  const card = metainfo()
  assert.ok(card.includes(`<release version="${meta.readJson(meta.paths.desktopPackageJson).version}"`))
  for (const code of ['it', 'de', 'es', 'fr', 'pt']) assert.ok(card.includes(`<summary xml:lang="${code}">`), code)
  assert.equal(build.linux.extraFiles[0].to, `usr/share/metainfo/${APP_ID}.metainfo.xml`)
})

test('the copyright file holds the whole license, and an upgrade keeps the command', () => {
  assert.match(copyright(), /^License: AGPL-3\.0-only\n {21}GNU AFFERO GENERAL PUBLIC LICENSE/m)
  assert.match(copyright(), /END OF TERMS AND CONDITIONS/)
  assert.doesNotMatch(transactionEnd(), /\$\{[a-zA-Z]+\}/)
  assert.ok(build.rpm.fpm.includes('--rpm-posttrans'))
  assert.equal(build.rpm.fpm[build.rpm.fpm.indexOf('--directories') + 1], '/opt/Doku')
  assert.deepEqual(ICON_SIZES.filter((size) => size > 512), [])
})

test('the package builder gets its options before the files, or it takes an option for a file', () => {
  for (const { fpm } of [build.deb, build.rpm]) {
    const firstFile = fpm.findIndex((item) => item.includes('=/'))
    assert.ok(firstFile > 0)
    assert.deepEqual(fpm.slice(firstFile).filter((item) => !item.includes('=/')), [])
    assert.equal(fpm[fpm.indexOf('--exclude') + 1], 'opt/Doku/usr')
  }
})

test('the check of the deb counts every error but those inside TeX Live and Python', () => {
  const runtime = 'E: doku: shell-script-fails-syntax-check [opt/Doku/resources/export-runtime/latex/pdfxup]'
  const ours = ['E: doku: no-copyright-file', 'E: doku: missing-dep-for-interpreter lua [opt/Doku/resources/tool.lua]']
  assert.deepEqual(lintianErrors([runtime, 'W: doku: hardening-no-pie [opt/Doku/doku]', ...ours, ''].join('\n')), ours)
  // Ubuntu 22.04, where the releases are built, writes the file without brackets.
  const older = [runtime, ...ours].map((line) => line.replace(/[[\]]/g, ''))
  assert.deepEqual(lintianErrors(older.join('\n')), older.slice(1))
})

test('the packages may carry programs built on Ubuntu 22.04, which ask for the resolver of glibc by name', () => {
  assert.deepEqual(DEBIAN['libresolv.so.2'], ['libc6'])
  assert.ok(build.rpm.depends.includes('libresolv.so.2()(64bit)'))
})

test('the packages list the same changes as the changelog', () => {
  const [release] = meta.readJson(path.join(meta.paths.repoRoot, 'scripts/release-history.json')).releases
  const changelog = fs.readFileSync(path.join(meta.paths.repoRoot, 'CHANGELOG.md'), 'utf8')
  const section = changelog.split(/^## /m).find((part) => part.startsWith(`[${release.version}]`))
  assert.deepEqual(release.entries, section.split('\n').filter((line) => line.startsWith('- ')).map((line) => line.slice(2)))
})
