#!/usr/bin/env node
/**
 * Downloads the extra faces the catalog names besides the roman file: the
 * true italic of every family that has one, and the bold / bold italic of
 * the static families. Same upstream as the roman files (google/fonts;
 * OpenDyslexic from its own repository), into both font folders:
 *
 *   packages/ui/src/fonts/                  (app, preview)
 *   packages/infrastructure/src/export/fonts/ (PDF export)
 *
 * Development tool, run by hand when the catalog changes: the downloaded files
 * are committed with the app, nothing is fetched at build or run time.
 *
 *   node scripts/fetch-font-faces.cjs           download the missing files
 *   node scripts/fetch-font-faces.cjs --check   fail if a catalog italic is missing
 */
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');
const CATALOG = join(ROOT, 'packages/schemas/src/validation/fonts.ts');
const TARGETS = [join(ROOT, 'packages/ui/src/fonts'), join(ROOT, 'packages/infrastructure/src/export/fonts')];
const GOOGLE_FONTS = 'https://api.github.com/repos/google/fonts/contents';
const LICENSE_DIRS = ['ofl', 'apache', 'ufl'];
// Not in google/fonts: the OpenDyslexic project publishes its own files.
const DIRECT_SOURCES = {
  'OpenDyslexic-Italic.otf':
    'https://raw.githubusercontent.com/antijingoist/opendyslexic/master/compiled/OpenDyslexic-Italic.otf',
  'OpenDyslexic-Bold.otf':
    'https://raw.githubusercontent.com/antijingoist/opendyslexic/master/compiled/OpenDyslexic-Bold.otf',
  'OpenDyslexic-BoldItalic.otf':
    'https://raw.githubusercontent.com/antijingoist/opendyslexic/master/compiled/OpenDyslexic-Bold-Italic.otf',
};
// Upstream file name of each face kind in google/fonts.
const UPSTREAM_PATTERNS = {
  italicFileName: [/-Italic\[[^\]]+\]\.ttf$/, /-Italic\.ttf$/],
  boldFileName: [/-Bold\.ttf$/],
  boldItalicFileName: [/-BoldItalic\.ttf$/],
};

/** `{ family, kind, fileName }` of every extra face the catalog names. */
function catalogFaces(source = readFileSync(CATALOG, 'utf8')) {
  const faces = [];
  for (const match of source.matchAll(/\{[^{}]*family: '([^']+)'[^{}]*\}/g)) {
    for (const kind of Object.keys(UPSTREAM_PATTERNS)) {
      const file = new RegExp(`${kind}: '([^']+)'`).exec(match[0]);
      if (file) faces.push({ family: match[1], kind, fileName: file[1] });
    }
  }
  return faces;
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'doku-font-fetch' } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

async function upstreamUrl({ family, kind, fileName }) {
  if (DIRECT_SOURCES[fileName]) return DIRECT_SOURCES[fileName];
  const directory = family.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const license of LICENSE_DIRS) {
    const listing = await fetchJson(`${GOOGLE_FONTS}/${license}/${directory}`);
    if (!listing) continue;
    for (const pattern of UPSTREAM_PATTERNS[kind]) {
      const pick = listing.find((entry) => pattern.test(entry.name));
      if (pick) return pick.download_url;
    }
  }
  throw new Error(`No upstream ${kind} for ${family}`);
}

async function main() {
  const check = process.argv.includes('--check');
  const faces = catalogFaces();
  const missing = [];
  for (const entry of faces) {
    const absent = TARGETS.filter((dir) => !existsSync(join(dir, entry.fileName)));
    if (absent.length === 0) continue;
    if (check) {
      missing.push(entry.fileName);
      continue;
    }
    const url = await upstreamUrl(entry);
    const response = await fetch(url, { headers: { 'User-Agent': 'doku-font-fetch' } });
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    for (const dir of absent) writeFileSync(join(dir, entry.fileName), bytes);
    console.log(`${entry.fileName}  ${(bytes.length / 1024).toFixed(0)} KB  ${url}`);
  }
  if (missing.length) {
    console.error(`Missing font files: ${missing.join(', ')}`);
    process.exit(1);
  }
  console.log(`${faces.length} extra faces ${check ? 'present' : 'ready'}.`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}

module.exports = { catalogFaces };
