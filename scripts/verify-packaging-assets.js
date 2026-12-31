#!/usr/bin/env node
const fs = require('node:fs')
const path = require('node:path')
const meta = require('./lib/release-meta')

const root = meta.readJson(meta.paths.packageJson)
const desktop = meta.readJson(meta.paths.desktopPackageJson)
const lock = meta.readJson(meta.paths.packageLock)
const problems = []
const rpm = desktop.build?.rpm
if (rpm?.compression !== 'gzip') problems.push('RPM compression must be gzip to avoid unbounded xzmt memory usage')
if (!rpm?.depends?.length || !rpm.depends.every((name) => name === 'xdg-utils' || /^lib\S+\.so[.\d]*\(\)\(64bit\)$/.test(name)) ||
    !rpm.fpm?.includes('--no-rpm-autoreqprov') ||
    rpm.fpm.some((arg) => /^--rpm-auto(req|prov)/.test(arg))) {
  problems.push('RPM must disable automatic runtime dependencies and declare the system libraries by name')
}
// Repository checks run before compilation on a fresh CI checkout.
const required = ['apps/desktop/src/assets/icon.png', 'apps/desktop/src/assets/icon.ico', 'apps/desktop/src/assets/icon.icns']
if (process.argv.includes('--require-build')) required.push('apps/desktop/out/main/index.js', 'apps/desktop/out/preload/index.js', 'apps/desktop/out/renderer/index.html')
const missing = required.filter((file) => !fs.existsSync(path.join(meta.paths.repoRoot, file)))
if (root.name !== 'doku' || desktop.name !== 'doku-desktop') problems.push('npm identity must remain doku / doku-desktop')
if (root.productName !== 'Doku' || desktop.productName !== 'Doku') problems.push('productName must remain Doku')
if (root.version !== desktop.version || lock.version !== root.version || lock.packages?.['']?.version !== root.version || lock.packages?.['apps/desktop']?.version !== root.version) problems.push('root, desktop and lock versions differ')
if (desktop.build?.artifactName !== 'doku_v${version}.${ext}') problems.push('build.artifactName must be literal doku_v${version}.${ext}')
if (desktop.build?.afterAllArtifactBuild !== 'build-hooks/finalize-artifacts.cjs') problems.push('afterAllArtifactBuild hook missing')
if (desktop.build?.beforePack !== 'build-hooks/verify-runtime.cjs') problems.push('beforePack runtime guard missing')
if (desktop.build?.afterPack !== 'build-hooks/certify-runtime.cjs') problems.push('afterPack runtime certification missing')
if (desktop.build?.linux?.executableName !== 'doku' || desktop.build?.deb?.packageName !== 'doku') problems.push('Linux identity must remain doku')
if (desktop.build?.deb?.packageCategory !== 'misc' || desktop.build?.deb?.priority !== 'optional') problems.push('Debian category/priority inconsistent')
// Windows: one-time NSIS installer plus an extract-and-run archive. The NSIS "portable" self-extractor
// unpacked the multi-GB PDF runtime into %TEMP% on every launch and looked like it never started.
const winTargets = Array.isArray(desktop.build?.win?.target) ? desktop.build.win.target.map((t) => (typeof t === 'string' ? t : t?.target)) : []
if (!winTargets.includes('nsis') || !winTargets.includes('zip') || winTargets.includes('portable')) problems.push('Windows targets must be exactly nsis + zip (no NSIS portable self-extractor)')
if (desktop.build?.win?.artifactName !== 'doku_v${version}-portable.${ext}') problems.push('win.artifactName must be literal doku_v${version}-portable.${ext}')
if (desktop.build?.nsis?.artifactName !== 'doku_v${version}-setup.${ext}') problems.push('nsis.artifactName must be literal doku_v${version}-setup.${ext}')
if (desktop.build?.nsis?.oneClick !== false || desktop.build?.nsis?.perMachine !== false) problems.push('NSIS installer must be per-user and assisted (oneClick: false, perMachine: false)')
// Icons are embedded from bootstrap-icons at build time: it must stay a devDependency, never a runtime one.
for (const [name, pkg] of [['root', root], ['desktop', desktop]]) {
  if (pkg.dependencies?.['bootstrap-icons']) problems.push(`bootstrap-icons must not be a runtime dependency (${name})`)
}
if (!root.devDependencies?.['bootstrap-icons']) problems.push('bootstrap-icons devDependency missing (icon registry generator)')
// The script sandbox (QuickJS compiled to WebAssembly) is bundled into the script worker at build time.
for (const name of ['quickjs-emscripten-core', '@jitl/quickjs-singlefile-cjs-release-sync']) {
  if (root.dependencies?.[name] || desktop.dependencies?.[name]) problems.push(`${name} must not be a runtime dependency`)
  if (!desktop.devDependencies?.[name]) problems.push(`${name} devDependency missing (script sandbox)`)
}
// Formulas (KaTeX) are bundled into the renderer at build time, fonts included.
if (root.dependencies?.katex || desktop.dependencies?.katex) problems.push('katex must not be a runtime dependency')
if (!desktop.devDependencies?.katex) problems.push('katex devDependency missing (formulas in the preview)')
if (!fs.existsSync(path.join(meta.paths.repoRoot, 'packages/ui/src/icons/bootstrapIcons.generated.ts'))) problems.push('embedded icon registry missing: run npm run icons:bootstrap')
if (!meta.readHistory().releases.some((release) => release.version === root.version)) problems.push(`release-history.json has no ${root.version}`)
if (!meta.readChangelog().includes(`## [${root.version}]`)) problems.push(`CHANGELOG.md has no ${root.version}`)
if (missing.length) problems.push(`missing assets: ${missing.join(', ')}`)
if (process.argv.includes('--require-build') && missing.length === 0) {
  // The renderer must be self-contained: no CDN scripts, stylesheets or icon fonts.
  const rendererDir = path.join(meta.paths.repoRoot, 'apps/desktop/out/renderer')
  const external = []
  const walk = (dir) => { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { const file = path.join(dir, entry.name); if (entry.isDirectory()) walk(file); else if (/\.(html|css)$/.test(entry.name)) { const text = fs.readFileSync(file, 'utf8'); for (const match of text.matchAll(/(?:src|href)=["'](https?:)?\/\/[^"']+["']|@import\s+(?:url\()?["']?https?:\/\/[^"')]+/g)) external.push(`${path.relative(meta.paths.repoRoot, file)}: ${match[0]}`) } } }
  walk(rendererDir)
  if (external.length) problems.push(`renderer references external resources: ${external.join('; ')}`)
  // A main bundle that starts the script worker must ship it with the QuickJS engine and its WebAssembly inline.
  const mainDir = path.join(meta.paths.repoRoot, 'apps/desktop/out/main')
  if (fs.readFileSync(path.join(mainDir, 'index.js'), 'utf8').includes('scriptWorker.js')) {
    const workerFile = path.join(mainDir, 'scriptWorker.js')
    const worker = fs.existsSync(workerFile) ? fs.readFileSync(workerFile, 'utf8') : ''
    if (!worker) problems.push('main is missing the script worker (out/main/scriptWorker.js)')
    else if (!worker.includes('QuickJSRaw') || !['\\0asm', '\\x00asm', '\0asm'].some((magic) => worker.includes(magic))) problems.push('out/main/scriptWorker.js does not embed the QuickJS WebAssembly')
  }
  // A main bundle that gives assistants the MCP server must ship it, whole: it runs outside the app, with Node's modules only.
  if (fs.readFileSync(path.join(mainDir, 'index.js'), 'utf8').includes('doku-mcp.cjs')) {
    const serverFile = path.join(mainDir, 'mcp/doku-mcp.cjs')
    if (!fs.existsSync(serverFile)) problems.push('main is missing the assistant server (out/main/mcp/doku-mcp.cjs)')
    else {
      const outside = [...fs.readFileSync(serverFile, 'utf8').matchAll(/\brequire\(["']([^"']+)["']\)/g)].map((match) => match[1]).filter((name) => !require('node:module').isBuiltin(name))
      if (outside.length) problems.push(`out/main/mcp/doku-mcp.cjs is not self-contained: ${outside.join(', ')}`)
    }
  }
  // A bundle with the PDF viewer (its code asks for `pdfjs/<folder>/`) must carry the worker, fonts,
  // character maps and decoders it loads (never from a CDN).
  const assets = path.join(rendererDir, 'assets')
  const assetNames = fs.existsSync(assets) ? fs.readdirSync(assets) : []
  const bundlesPdfViewer = assetNames.some((name) => name.endsWith('.js') && fs.readFileSync(path.join(assets, name), 'utf8').includes('pdfjs/'))
  if (bundlesPdfViewer) {
    const pdfjs = path.join(rendererDir, 'pdfjs')
    const pdfjsMissing = ['cmaps', 'standard_fonts', 'wasm', 'LICENSE'].filter((entry) => !fs.existsSync(path.join(pdfjs, entry)))
    if (pdfjsMissing.length) problems.push(`renderer is missing the PDF viewer assets: pdfjs/${pdfjsMissing.join(', pdfjs/')}`)
    if (!assetNames.some((name) => /^pdf\.worker\.min-.*\.mjs$/.test(name))) problems.push('renderer is missing the PDF viewer worker (assets/pdf.worker.min-*.mjs)')
  }
  // A renderer that draws formulas (KaTeX rules in its stylesheet) must carry the KaTeX fonts (never from a CDN).
  const drawsFormulas = assetNames.some((name) => name.endsWith('.css') && fs.readFileSync(path.join(assets, name), 'utf8').includes('.katex-display'))
  if (drawsFormulas && !assetNames.some((name) => /^KaTeX_Main-Regular-.*\.woff2$/.test(name))) problems.push('renderer is missing the KaTeX fonts (assets/KaTeX_*.woff2)')
}
if (problems.length) { console.error('[verify-packaging-assets] Packaging inconsistent:'); for (const problem of problems) console.error(`  - ${problem}`); process.exit(1) }
console.log(`[verify-packaging-assets] Packaging coherent (Doku ${root.version}).`)
