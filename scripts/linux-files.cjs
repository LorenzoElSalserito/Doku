#!/usr/bin/env node
/**
 * The files the Linux packages carry besides the app: the card shown by software centers (AppStream), the
 * copyright file with the whole license, the README, the icons, and the script the rpm runs when a transaction ends.
 */
const fs = require('node:fs')
const path = require('node:path')
const meta = require('./lib/release-meta')

const APP_ID = 'io.github.lorenzoelsalserito.Doku'
const OUTPUT = path.join(meta.paths.repoRoot, 'build', 'linux-files')
const RELEASES = 10
/** The sizes of the hicolor theme: desktops do not look in the folders of the larger pictures. */
const ICON_SIZES = [16, 24, 32, 48, 64, 128, 256, 512]
const pkg = meta.readJson(meta.paths.desktopPackageJson)
const texts = meta.readJson(path.join(__dirname, 'linux', 'appstream-texts.json'))

const xml = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const lang = (code) => (code === 'en' ? '' : ` xml:lang="${code}"`)

function metainfo(history = meta.readHistory()) {
  const languages = Object.keys(texts)
  const releases = history.releases.slice(0, RELEASES)
    .map(({ version, date }) => `    <release version="${version}" date="${meta.isoDate(new Date(date))}"/>`)
  return `<?xml version="1.0" encoding="UTF-8"?>
<component type="desktop-application">
  <id>${APP_ID}</id>
  <metadata_license>CC0-1.0</metadata_license>
  <project_license>${pkg.license}</project_license>
  <name>Doku</name>
${languages.map((code) => `  <summary${lang(code)}>${xml(texts[code].summary)}</summary>`).join('\n')}
  <developer id="io.github.lorenzoelsalserito">
    <name>${xml(pkg.author.name)}</name>
  </developer>
  <description>
${languages.map((code) => `    <p${lang(code)}>${xml(texts[code].description)}</p>`).join('\n')}
  </description>
  <launchable type="desktop-id">doku.desktop</launchable>
  <icon type="stock">doku</icon>
  <categories>
    <category>Office</category>
  </categories>
  <url type="homepage">${pkg.homepage}</url>
  <url type="bugtracker">${pkg.homepage}/issues</url>
  <content_rating type="oars-1.1"/>
  <releases>
${releases.join('\n')}
  </releases>
</component>
`
}

/** Debian Policy 12.5: a license missing from /usr/share/common-licenses, as the AGPL is, must be in this file as a whole. */
function copyright(license = fs.readFileSync(meta.paths.license, 'utf8')) {
  const holder = `${pkg.author.name} <${pkg.author.email}>`
  const body = license.replace(/\r\n/g, '\n').trimEnd().split('\n').map((line) => (line.trim() ? ` ${line.trimEnd()}` : ' .'))
  return [
    'Format: https://www.debian.org/doc/packaging-manuals/copyright-format/1.0/',
    'Upstream-Name: Doku', `Upstream-Contact: ${holder}`, `Source: ${pkg.homepage}`, '',
    'Files: *', `Copyright: 2024-2026 ${holder}`, `License: ${pkg.license}`, ...body, '',
  ].join('\n')
}

/** electron-builder fills these names in for its own hooks; RPM's last hook has to be filled in here. */
function transactionEnd() {
  const names = { sanitizedProductName: pkg.productName, executable: pkg.build.linux.executableName }
  return fs.readFileSync(path.join(__dirname, 'linux', 'after-install.tpl'), 'utf8')
    .replace(/\$\{([a-zA-Z]+)\}/g, (match, name) => names[name] || match)
}

function write(folder = OUTPUT) {
  fs.mkdirSync(folder, { recursive: true })
  fs.writeFileSync(path.join(folder, `${APP_ID}.metainfo.xml`), metainfo())
  fs.writeFileSync(path.join(folder, 'copyright'), copyright())
  fs.writeFileSync(path.join(folder, 'posttrans.sh'), transactionEnd())
  fs.copyFileSync(path.join(meta.paths.repoRoot, 'README.md'), path.join(folder, 'README.md'))
  fs.mkdirSync(path.join(folder, 'icons'), { recursive: true })
  for (const size of ICON_SIZES) {
    fs.copyFileSync(path.join(meta.paths.repoRoot, 'apps/desktop/src/assets/linux-icons', `${size}x${size}.png`), path.join(folder, 'icons', `${size}x${size}.png`))
  }
}

if (require.main === module) {
  write()
  console.log(`[linux-files] ${path.relative(meta.paths.repoRoot, OUTPUT)}`)
}
module.exports = { APP_ID, ICON_SIZES, metainfo, copyright, transactionEnd, write }
