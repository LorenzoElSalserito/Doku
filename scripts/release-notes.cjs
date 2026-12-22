#!/usr/bin/env node
// Prints the notes of the GitHub release of a version tag, from that version's CHANGELOG section.
// Usage: node scripts/release-notes.cjs v0.3.22 [--glibc 2.35]
// Refuses a tag that is not the app's version, and a version the CHANGELOG has no entries for.
const path = require('node:path')
const meta = require('./lib/release-meta.js')

function releaseNotes(args) {
  const tag = args[0] ?? ''
  if (!/^v\d+\.\d+\.\d+$/.test(tag)) throw new Error(`"${tag}" is not a version tag like v1.2.3`)
  const version = tag.slice(1)
  const glibcAt = args.indexOf('--glibc')
  const glibc = glibcAt >= 0 ? args[glibcAt + 1] : undefined
  if (glibcAt >= 0 && !/^\d+\.\d+$/.test(glibc ?? '')) throw new Error(`--glibc needs a version like 2.35, not "${glibc ?? ''}"`)
  for (const file of [meta.paths.packageJson, meta.paths.desktopPackageJson]) {
    const own = meta.readJson(file).version
    if (own !== version) throw new Error(`Tag ${tag} does not match version ${own} in ${path.relative(meta.paths.repoRoot, file)}`)
  }
  const section = meta.extractVersionBody(meta.readChangelog(), version)
  const entries = section.found ? meta.parseEntries(section.body) : []
  if (entries.length === 0) throw new Error(`CHANGELOG.md has no entries for ${version}`)
  return meta.renderReleaseNotes(entries, { glibc })
}

module.exports = { releaseNotes }
if (require.main === module) try { process.stdout.write(releaseNotes(process.argv.slice(2))) } catch (error) { console.error(`[release-notes] ${error.message}`); process.exit(1) }
