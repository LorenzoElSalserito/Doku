import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

test('a main bundle that starts the script worker must ship it with QuickJS and its WebAssembly inline', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'doku-script-worker-'))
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
    fs.mkdirSync(main, { recursive: true })
    fs.writeFileSync(path.join(main, 'index.js'), "new Worker(join(__dirname, 'scriptWorker.js'))")
    const check = () => spawnSync(process.execPath, ['scripts/verify-packaging-assets.js', '--require-build'], { cwd: temp, encoding: 'utf8' })

    const missing = check()
    assert.equal(missing.status, 1)
    assert.match(missing.stderr, /missing the script worker \(out\/main\/scriptWorker\.js\)/)

    // A worker that would load the engine from node_modules at run time is not enough.
    fs.writeFileSync(path.join(main, 'scriptWorker.js'), "require('quickjs-emscripten-core')")
    const external = check()
    assert.equal(external.status, 1)
    assert.match(external.stderr, /does not embed the QuickJS WebAssembly/)

    fs.writeFileSync(path.join(main, 'scriptWorker.js'), 'var QuickJSRaw = () => {}; var wasm = "\\0asm\\x01\\0\\0\\0";')
    const complete = check()
    assert.equal(complete.status, 0, complete.stderr)

    // A main bundle without scripts does not ask for the worker.
    fs.rmSync(path.join(main, 'scriptWorker.js'))
    fs.writeFileSync(path.join(main, 'index.js'), 'compiled fixture')
    const withoutScripts = check()
    assert.equal(withoutScripts.status, 0, withoutScripts.stderr)
  } finally { fs.rmSync(temp, { recursive: true, force: true }) }
})

test('the script sandbox is a build-time dependency of the desktop app, never a runtime one', () => {
  const root = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'))
  const desktop = JSON.parse(fs.readFileSync(path.join(repoRoot, 'apps/desktop/package.json'), 'utf8'))
  for (const name of ['quickjs-emscripten-core', '@jitl/quickjs-singlefile-cjs-release-sync']) {
    assert.ok(desktop.devDependencies?.[name], `${name} devDependency`)
    assert.equal(desktop.dependencies?.[name], undefined)
    assert.equal(root.dependencies?.[name], undefined)
  }
})
