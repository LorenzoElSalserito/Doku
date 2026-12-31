const { existsSync, readdirSync, lstatSync } = require('node:fs');
const { join } = require('node:path');
const { execFileSync } = require('node:child_process');

function verifyExportRuntime(runtime, platform) {
  const windows = platform === 'win32';
  const suffix = windows ? '.exe' : '';
  const required = [
    'fontconfig.conf', 'printStylesheet.css', 'latexPreamble.tex', 'tableWidths.lua', 'scripts/render_weasy_pdf.py', 'fonts/Inter.ttf',
    'katex/katex.min.css', 'katex/fonts/KaTeX_Main-Regular.woff2',
    `weasy-python/${windows ? 'python.exe' : 'bin/python'}`,
    `latex/bin/pandoc${suffix}`, `latex/bin/lualatex${suffix}`,
    'latex/share/pandoc',
    'latex/share/texlive/texmf-dist/web2c/texmf.cnf',
  ];
  if (windows) required.push('weasy-python/Lib/encodings/__init__.py', 'weasy-python/Lib/site-packages/weasyprint/__init__.py', 'lib/libgobject-2.0-0.dll', 'lib/libpango-1.0-0.dll');
  else {
    const lib = join(runtime, 'weasy-python/lib');
    const version = existsSync(lib) && readdirSync(lib).find((entry) => /^python\d/.test(entry));
    if (!version) throw new Error('Bundled Python standard library missing');
    required.push(`weasy-python/lib/${version}/encodings/__init__.py`, `weasy-python/lib/${version}/site-packages/weasyprint/__init__.py`);
    // linux-runtime.json: the oldest glibc the runtime runs on (scripts/lib/glibc.cjs).
    if (platform === 'linux') required.push('lib/libgobject-2.0.so.0', 'lib/libpango-1.0.so.0', 'linux-runtime.json');
    // The names ctypes.util.find_library resolves for WeasyPrint's CFFI; the
    // bundler stages each of these libraries once, under exactly this name.
    else required.push('lib/libgobject-2.0.dylib', 'lib/libpango-1.0.dylib', 'lib/libpangoft2-1.0.dylib',
      'lib/libharfbuzz.dylib', 'lib/libfontconfig.dylib');
  }
  const missing = required.filter((entry) => !existsSync(join(runtime, entry)));
  if (missing.length) throw new Error(`Bundled export runtime incomplete: ${missing.join(', ')}`);
  function checkLinks(directory) {
    for (const entry of readdirSync(directory)) {
      const file = join(directory, entry);
      const stat = lstatSync(file);
      if (stat.isSymbolicLink()) throw new Error(`Host-dependent symlink in export runtime: ${file}`);
      if (stat.isDirectory()) checkLinks(file);
    }
  }
  checkLinks(join(runtime, 'latex'));
  verifyHyphenationPatterns(join(runtime, 'latex'));
}

// The typographic PDF hyphenates in the document's language: every app
// language needs its patterns (English ships with the TeX base).
const HYPHENATION_PATTERNS = ['hyph-it', 'hyph-es', 'hyph-fr', 'hyph-de-1996', 'hyph-pt'];

function verifyHyphenationPatterns(latexRoot) {
  const found = new Set();
  (function walk(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(directory, entry.name));
      else if (entry.name.endsWith('.pat.txt')) found.add(entry.name.slice(0, -'.pat.txt'.length));
    }
  })(latexRoot);
  const missing = HYPHENATION_PATTERNS.filter((name) => !found.has(name));
  if (missing.length) throw new Error(`Hyphenation patterns missing from the LaTeX runtime: ${missing.join(', ')}`);
}

exports.verifyExportRuntime = verifyExportRuntime;
exports.verifyHyphenationPatterns = verifyHyphenationPatterns;
exports.default = async (context) => {
  execFileSync(process.execPath, [join(__dirname, 'verify-packaging-assets.js'), '--require-build'], { stdio: 'inherit' });
  verifyExportRuntime(join(__dirname, '../build/export-runtime'), context.electronPlatformName);
};
