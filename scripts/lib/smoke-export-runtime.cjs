const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const { ensureBuildTmpdir } = require('./build-tmpdir.cjs');
const { join, delimiter } = require('node:path');
const katex = require('katex');
const { compareVersions, glibcFloor, hostDependencies, hostGlibcVersion } = require('./glibc.cjs');

function certifyExportRuntime(source) {
  ensureBuildTmpdir();
  const temporary = fs.mkdtempSync(join(tmpdir(), 'doku portable '));
  const runtime = join(temporary, 'export-runtime');
  try {
    fs.cpSync(source, runtime, { recursive: true, dereference: true });
    // dyld and /proc/self/maps report real paths; on macOS the temp dir lives
    // under /var, a symlink to /private/var.
    const runtimeRoot = fs.realpathSync(runtime);
    const windows = process.platform === 'win32';
    const pythonHome = join(runtime, 'weasy-python');
    const python = join(pythonHome, windows ? 'python.exe' : 'bin/python');
    const version = windows ? '' : fs.readdirSync(join(pythonHome, 'lib')).find((name) => /^python\d/.test(name));
    const pythonPath = windows ? join(pythonHome, 'Lib/site-packages') : join(pythonHome, 'lib', version, 'site-packages');
    const latex = join(runtime, 'latex');
    const bin = join(latex, 'bin');
    const suffix = windows ? '.exe' : '';
    // Keep only OS essentials. No Python, GTK, Pandoc or TeX from the build PATH.
    const env = {
      ...(windows ? { SystemRoot: process.env.SystemRoot, WINDIR: process.env.WINDIR } : {}),
      PATH: bin,
      // TMPDIR too: Pandoc and TeX write scratch files there on Unix, and the
      // sandbox has no /tmp unless the relocated runtime happens to live in it.
      HOME: temporary, USERPROFILE: temporary, TEMP: temporary, TMP: temporary, TMPDIR: temporary,
      XDG_CACHE_HOME: temporary,
      XDG_DATA_HOME: runtime,
      PYTHONHOME: pythonHome, PYTHONPATH: pythonPath, PYTHONNOUSERSITE: '1',
      LD_LIBRARY_PATH: join(runtime, 'lib'),
      DYLD_LIBRARY_PATH: join(runtime, 'lib'),
      DYLD_FALLBACK_LIBRARY_PATH: join(runtime, 'lib'),
      FONTCONFIG_FILE: join(runtime, 'fontconfig.conf'),
      WEASYPRINT_DLL_DIRECTORIES: join(runtime, 'lib'),
      TEXMFROOT: join(latex, 'share/texlive'),
      TEXMFDIST: join(latex, 'share/texlive/texmf-dist'),
      TEXMFHOME: temporary, TEXMFCONFIG: temporary,
      TEXMFDEBIAN: join(latex, 'share/texmf-debian'),
      TEXMFLOCAL: join(latex, 'share/texmf'),
      TEXMFSYSVAR: join(latex, 'var/lib/texmf'),
      TEXMFSYSCONFIG: join(latex, 'etc/texmf'),
      TEXMFCNF: [join(latex, 'etc/texmf/web2c'), join(latex, 'share/texlive/texmf-dist/web2c')].join(delimiter),
      TEXMFVAR: temporary, TEXMFCACHE: temporary,
      OSFONTDIR: join(runtime, 'fonts'),
    };
    const hostGlibc = process.platform === 'linux' ? certifyGlibcBoundary(runtime) : [];
    const isolate = process.platform === 'linux' && process.env.DOKU_SMOKE_ISOLATE === '1';
    const run = (command, args) => {
      const options = { env, cwd: temporary, stdio: 'inherit', timeout: 180_000 };
      if (!isolate) return execFileSync(command, args, options);
      // Of the host, only glibc is visible: no /usr, other libraries, fonts,
      // TeX trees, Python or network.
      return execFileSync('/usr/bin/bwrap', [
        '--die-with-parent', '--unshare-net', '--bind', temporary, temporary,
        ...hostGlibc.flatMap((file) => ['--ro-bind', file, file]),
        '--proc', '/proc', '--dev', '/dev', '--chdir', temporary, '--', command, ...args,
      ], options);
    };
    run(python, ['-c', [
      'from weasyprint.text.ffi import ffi, fontconfig',
      'config = ffi.gc(fontconfig.FcInitLoadConfigAndFonts(), fontconfig.FcConfigDestroy)',
      'fonts = fontconfig.FcConfigGetFonts(config, fontconfig.FcSetSystem)',
      'assert fonts != ffi.NULL and fonts.nfont > 0, "Bundled Fontconfig found no fonts"',
      'print("Bundled Fontconfig fonts:", fonts.nfont)',
    ].join('; ')]);
    const markdown = join(temporary, 'document.md');
    const html = join(temporary, 'document.html');
    fs.writeFileSync(markdown, '# Doku\n\nDocumento portabile: accenti àèìòù, **grassetto**, formula $x^2$.\n');
    run(join(bin, `pandoc${suffix}`), [markdown, `--data-dir=${join(latex, 'share/pandoc')}`, '--standalone', '--metadata=title:Doku', '--output', html]);
    run(python, [join(runtime, 'scripts/render_weasy_pdf.py'), html, join(temporary, 'weasy.pdf')]);
    // A formula drawn as the app draws it, with the stylesheet and fonts inside the runtime.
    const formula = join(temporary, 'formula.html');
    fs.writeFileSync(formula, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="export-runtime/katex/katex.min.css">${katex.renderToString('\\frac{a}{b} = \\sqrt{x}', { output: 'html' })}`);
    run(python, ['-c', 'from weasyprint import HTML; HTML(filename="formula.html").write_pdf("formula.pdf", uncompressed_pdf=True)']);
    if (!fs.readFileSync(join(temporary, 'formula.pdf')).includes('KaTeX_Main')) throw new Error('Formulas are not drawn with the bundled KaTeX fonts');
    if (process.platform === 'linux') {
      // Import succeeds on a developer host even when dlopen roots were omitted.
      run(python, ['-c', [
        'import os',
        'from weasyprint import HTML',
        'HTML(string="<p>Doku</p>").write_pdf("probe.pdf")',
        'paths = [line.split(None, 5)[-1].strip() for line in open("/proc/self/maps") if "/" in line]',
        `escaped = [p for p in paths if any(n in p for n in ('libpango', 'libgobject', 'libharfbuzz', 'libfontconfig', 'libfreetype')) and not p.startswith(${JSON.stringify(runtimeRoot)})]`,
        'assert not escaped, "Libraries loaded from host: " + str(escaped)',
      ].join('; ')]);
    }
    if (process.platform === 'darwin') {
      run(python, ['-c', [
        'from weasyprint import HTML',
        'HTML(string="<p>Doku</p>").write_pdf()',
        'import ctypes',
        'dyld = ctypes.CDLL(None)',
        'dyld._dyld_get_image_name.restype = ctypes.c_char_p',
        'paths = [dyld._dyld_get_image_name(i).decode() for i in range(dyld._dyld_image_count())]',
        `escaped = [p for p in paths if not p.startswith(('/System/Library/', '/usr/lib/', ${JSON.stringify(runtimeRoot)}))]`,
        'assert not escaped, "Libraries loaded from host: " + str(escaped)',
      ].join('; ')]);
    }
    run(join(bin, `pandoc${suffix}`), [markdown, `--data-dir=${join(latex, 'share/pandoc')}`, '--standalone', `--pdf-engine=${join(bin, `lualatex${suffix}`)}`,
      '--pdf-engine-opt=-halt-on-error', '-V', 'mainfont=Inter', '-V', 'colorlinks=true', '-V', 'linkcolor=dokuaccent', '-V', 'urlcolor=dokuaccent',
      `--include-in-header=${join(runtime, 'latexPreamble.tex')}`, `--lua-filter=${join(runtime, 'tableWidths.lua')}`, '--no-highlight',
      '--output', join(temporary, 'latex.pdf')]);
    for (const name of ['weasy.pdf', 'latex.pdf']) {
      const pdf = fs.readFileSync(join(temporary, name));
      if (pdf.length < 500 || pdf.subarray(0, 5).toString() !== '%PDF-') throw new Error(`Invalid PDF: ${name}`);
    }
    console.log('- Pandoc, WeasyPrint and LuaLaTeX export after relocation with host PATH disabled');
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

/**
 * The runtime takes only glibc from the host, and says which one: no glibc
 * library of its own (it would not match the host's loader), every other
 * library inside it, and a recorded minimum that matches its programs.
 * Returns the host's glibc files the programs use.
 */
function certifyGlibcBoundary(runtime) {
  const manifest = join(runtime, 'linux-runtime.json');
  if (!fs.existsSync(manifest)) throw new Error('linux-runtime.json missing from the export runtime');
  const recorded = JSON.parse(fs.readFileSync(manifest, 'utf8')).glibc;
  const { glibc, setBy } = glibcFloor(runtime);
  if (recorded !== glibc) throw new Error(`linux-runtime.json says glibc ${recorded}, the programs need ${glibc} (${setBy})`);
  const host = hostGlibcVersion();
  if (!host || compareVersions(host, glibc) < 0) {
    throw new Error(`The export runtime needs glibc ${glibc} (${setBy}); this system has ${host ?? 'none'}`);
  }
  const { host: files, problems } = hostDependencies(runtime);
  if (problems.length) throw new Error(`The export runtime depends on the host beyond glibc:\n${problems.join('\n')}`);
  console.log(`- Only glibc from the host (${files.length} files), ${glibc} or newer`);
  return files;
}

module.exports = { certifyExportRuntime };
