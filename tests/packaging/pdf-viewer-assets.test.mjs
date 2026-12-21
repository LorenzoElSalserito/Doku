import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

test('a renderer bundle with the PDF viewer must carry the pdf.js worker and data folders', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'doku-pdf-assets-'))
  try {
    for (const file of ['package.json', 'package-lock.json', 'CHANGELOG.md',
      'apps/desktop/package.json', 'scripts/release-history.json',
      'scripts/lib/release-meta.js', 'scripts/verify-packaging-assets.js',
      'apps/desktop/src/assets/icon.png', 'apps/desktop/src/assets/icon.ico',
      'apps/desktop/src/assets/icon.icns', 'packages/ui/src/icons/bootstrapIcons.generated.ts']) {
      const target = path.join(temp, file)
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.copyFileSync(path.join(repoRoot, file), target)
    }
    const out = path.join(temp, 'apps/desktop/out')
    for (const entry of ['main/index.js', 'preload/index.js', 'renderer/index.html']) {
      fs.mkdirSync(path.dirname(path.join(out, entry)), { recursive: true })
      fs.writeFileSync(path.join(out, entry), 'compiled fixture')
    }
    const check = () => spawnSync(process.execPath, ['scripts/verify-packaging-assets.js', '--require-build'], { cwd: temp, encoding: 'utf8' })
    // The viewer code asks for its data folders next to the page.
    fs.mkdirSync(path.join(out, 'renderer/assets'), { recursive: true })
    fs.writeFileSync(path.join(out, 'renderer/assets/index-abc.js'), 'const url = new URL(`pdfjs/${folder}/`, document.baseURI)')
    const bare = check()
    assert.equal(bare.status, 1)
    assert.match(bare.stderr, /PDF viewer assets: pdfjs\/cmaps, pdfjs\/standard_fonts, pdfjs\/wasm, pdfjs\/LICENSE/)
    assert.match(bare.stderr, /PDF viewer worker/)
    for (const folder of ['cmaps', 'standard_fonts', 'wasm']) fs.mkdirSync(path.join(out, 'renderer/pdfjs', folder), { recursive: true })
    fs.writeFileSync(path.join(out, 'renderer/pdfjs/LICENSE'), 'Apache-2.0')
    fs.writeFileSync(path.join(out, 'renderer/assets/pdf.worker.min-abc.mjs'), 'worker')
    const complete = check()
    assert.equal(complete.status, 0, complete.stderr)
    fs.rmSync(path.join(out, 'renderer/pdfjs/standard_fonts'), { recursive: true })
    const missingFonts = check()
    assert.equal(missingFonts.status, 1)
    assert.match(missingFonts.stderr, /pdfjs\/standard_fonts/)
  } finally { fs.rmSync(temp, { recursive: true, force: true }) }
})
