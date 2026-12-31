import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

test('a main bundle that offers the assistant server must ship it whole, with Node modules only', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'doku-assistant-server-'))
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
    for (const entry of ['preload/index.js', 'renderer/index.html']) {
      fs.mkdirSync(path.dirname(path.join(out, entry)), { recursive: true })
      fs.writeFileSync(path.join(out, entry), 'compiled fixture')
    }
    const main = path.join(out, 'main')
    fs.mkdirSync(path.join(main, 'mcp'), { recursive: true })
    fs.writeFileSync(path.join(main, 'index.js'), "join(__dirname, 'mcp', 'doku-mcp.cjs')")
    const check = () => spawnSync(process.execPath, ['scripts/verify-packaging-assets.js', '--require-build'], { cwd: temp, encoding: 'utf8' })

    const missing = check()
    assert.equal(missing.status, 1)
    assert.match(missing.stderr, /missing the assistant server \(out\/main\/mcp\/doku-mcp\.cjs\)/)

    // Assistants run it outside the app, where Electron and node_modules do not exist.
    fs.writeFileSync(path.join(main, 'mcp/doku-mcp.cjs'), 'require("node:fs"); require("electron"); require("./chunk.js")')
    const outside = check()
    assert.equal(outside.status, 1)
    assert.match(outside.stderr, /not self-contained: electron, \.\/chunk\.js/)

    fs.writeFileSync(path.join(main, 'mcp/doku-mcp.cjs'), 'require("node:fs"); require("path")')
    const complete = check()
    assert.equal(complete.status, 0, complete.stderr)
  } finally { fs.rmSync(temp, { recursive: true, force: true }) }
})
