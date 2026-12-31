import { execFile, type ChildProcess } from 'node:child_process';
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { PdfExportRequestSchema, type PdfExportRequest, type PdfExportResult } from '@doku/schemas';
import { shouldInjectPandocTitle } from './markdownTitle.js';
import { BOOK_LATEX_PREAMBLE, bookPandocArgs } from './bookFormat.js';
import { readFormulas, undrawableFormulas } from './formulas.js';
import { joinFormulaLines, pandocFilterEnv, pandocInputFormat } from './pandocInput.js';
import { buildLatexFontVariables, resolvePdfTypography } from './pdfTypography.js';
import { materializeVisualAssets } from './visualAssets.js';

const execFileAsync = promisify(execFile);
const DEFAULT_FONT_ASSETS_DIR = fileURLToPath(new URL('./fonts', import.meta.url));
const DEFAULT_PREAMBLE_PATH = fileURLToPath(new URL('./latexPreamble.tex', import.meta.url));
const DEFAULT_TABLE_FILTER_PATH = fileURLToPath(new URL('./tableWidths.lua', import.meta.url));

interface LatexPdfExportServiceOptions {
  pandocPath?: string;
  lualatexPath?: string;
  latexRuntimeRoot?: string;
  fontAssetsDir?: string;
  nativeLibraryDir?: string;
  /** LaTeX preamble appended to pandoc's own (typography, code wrapping, rules). */
  preamblePath?: string;
  /** Pandoc Lua filter that keeps wide tables inside the text column. */
  tableFilterPath?: string;
  /** Milliseconds LaTeX has while it draws formulas (default: `formulaTimeLimit`). */
  formulaTimeLimitMs?: number;
}

export class LatexPdfExportService {
  private readonly pandocPath: string;
  private readonly lualatexPath: string;
  private readonly latexRuntimeRoot?: string;
  private readonly fontAssetsDir: string;
  private readonly nativeLibraryDir?: string;
  private readonly preamblePath: string;
  private readonly tableFilterPath: string;
  private readonly formulaTimeLimitMs?: number;

  constructor(options: LatexPdfExportServiceOptions = {}) {
    this.pandocPath = options.pandocPath ?? 'pandoc';
    this.lualatexPath = options.lualatexPath ?? 'lualatex';
    this.latexRuntimeRoot = options.latexRuntimeRoot;
    this.fontAssetsDir = options.fontAssetsDir ?? DEFAULT_FONT_ASSETS_DIR;
    this.nativeLibraryDir = options.nativeLibraryDir;
    this.preamblePath = options.preamblePath ?? DEFAULT_PREAMBLE_PATH;
    this.tableFilterPath = options.tableFilterPath ?? DEFAULT_TABLE_FILTER_PATH;
    this.formulaTimeLimitMs = options.formulaTimeLimitMs;
  }

  async exportPdf(raw: unknown, outputPath: string): Promise<PdfExportResult> {
    const input = PdfExportRequestSchema.parse(raw);

    if (!input.content.trim()) {
      throw new Error('The document is empty. Write something before exporting the PDF.');
    }

    const tempDir = await mkdtemp(join(tmpdir(), 'doku-latex-export-'));

    try {
      const markdownPath = join(tempDir, 'document.md');
      const cacheDir = join(tempDir, '.tex-cache');
      // LuaLaTeX embeds raster pictures only: captured diagrams go in as PNG.
      const { markdown } = await materializeVisualAssets(
        input.content,
        input.visualAssets,
        tempDir,
        'png-only',
      );
      await writeFile(markdownPath, joinFormulaLines(markdown), 'utf-8');
      const bookPreamblePath = input.book ? join(tempDir, 'book.tex') : undefined;
      if (bookPreamblePath) await writeFile(bookPreamblePath, BOOK_LATEX_PREAMBLE, 'utf-8');
      await mkdir(cacheDir, { recursive: true });
      await mkdir(dirname(outputPath), { recursive: true });

      const runtime: PandocRuntime = {
        pandocPath: this.pandocPath,
        lualatexPath: this.lualatexPath,
        latexRuntimeRoot: this.latexRuntimeRoot,
        fontAssetsDir: this.fontAssetsDir,
        nativeLibraryDir: this.nativeLibraryDir,
        preamblePath: this.preamblePath,
        bookPreamblePath,
        tableFilterPath: this.tableFilterPath,
        formulaTimeLimitMs: this.formulaTimeLimitMs ?? formulaTimeLimit(markdown),
      };
      await runPandocAroundFormulas(markdownPath, outputPath, input, cacheDir, runtime);

      const details = await stat(outputPath);
      return {
        outputPath,
        fileSizeBytes: details.size,
        engine: 'lualatex',
        exportedAt: new Date().toISOString(),
      };
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  }
}

interface PandocRuntime {
  pandocPath: string;
  lualatexPath: string;
  latexRuntimeRoot?: string;
  fontAssetsDir: string;
  nativeLibraryDir?: string;
  preamblePath: string;
  bookPreamblePath?: string;
  tableFilterPath: string;
  formulaTimeLimitMs: number;
}

/** Each retry sets aside the formulas behind one more LaTeX error, the last one all of them. */
const MAX_FORMULA_RETRIES = 4;

/**
 * How long LaTeX may work on a text with formulas: far more than a slow computer needs, ten minutes
 * and as many again for each million characters. A short formula can keep it busy for years
 * (`\text{$\text{$…$}$}` is set four times at each level); a text without formulas always ends.
 */
const formulaTimeLimit = (markdown: string) => 600_000 * (1 + markdown.length / 1_000_000);

/**
 * One formula must not cost the whole PDF. LaTeX gets only those that passed
 * `readFormulas`, and the others print as they were written; when one stops the
 * export, or keeps it busy without end, it prints as written too and the export runs again.
 */
async function runPandocAroundFormulas(
  markdownPath: string,
  outputPath: string,
  input: PdfExportRequest,
  cacheDir: string,
  runtime: PandocRuntime,
): Promise<void> {
  const listPath = join(cacheDir, 'formulas');
  let drawn: string[] = [];
  // `$…$`, or a block of code marked `math`.
  if (/\$|math/.test(input.content)) {
    const html = await convertToHtml(markdownPath, input, cacheDir, runtime).catch((error: unknown) => {
      throw humanizeExportError(error);
    });
    const { sources, unreadable } = readFormulas(html);
    drawn = sources.filter((formula) => !unreadable.includes(formula));
  }
  for (let retries = 1; ; retries += 1) {
    if (drawn.length > 0) await writeFile(listPath, drawn.join('\x1e'), 'utf-8');
    try {
      await runPandoc(markdownPath, outputPath, input, cacheDir, runtime, drawn.length > 0 ? listPath : undefined);
      return;
    } catch (error: unknown) {
      if (error instanceof OutOfTime) {
        // LaTeX does not say which formula it was at.
        drawn = [];
        continue;
      }
      const details = isExecFileError(error) ? (error.stderr ?? '') : '';
      // Without a formula to set aside, the error is about something else: it is the one to show.
      if (!/^!/m.test(details) || drawn.length === 0) throw humanizeExportError(error);
      const guilty = undrawableFormulas(drawn, details);
      // An error that points at none of them may still come from one.
      drawn = guilty.length > 0 && retries < MAX_FORMULA_RETRIES ? drawn.filter((formula) => !guilty.includes(formula)) : [];
    }
  }
}

/** The document as the shared filter writes it for a page, formulas as placeholders. */
async function convertToHtml(
  markdownPath: string,
  input: PdfExportRequest,
  cacheDir: string,
  runtime: PandocRuntime,
): Promise<string> {
  const { stdout } = await execFileAsync(
    runtime.pandocPath,
    [
      markdownPath,
      ...(runtime.latexRuntimeRoot ? [`--data-dir=${join(runtime.latexRuntimeRoot, 'share/pandoc')}`] : []),
      pandocInputFormat(input),
      '--to=html5',
      // With its front matter: a formula in the title or the author counts too.
      '--standalone',
      `--lua-filter=${runtime.tableFilterPath}`,
    ],
    {
      env: {
        ...buildLatexEnvironment(cacheDir, runtime.latexRuntimeRoot, runtime.fontAssetsDir, runtime.nativeLibraryDir),
        ...pandocFilterEnv(input),
      },
      maxBuffer: 256 * 1024 * 1024,
    },
  );
  return stdout;
}

async function runPandoc(
  markdownPath: string,
  outputPath: string,
  input: PdfExportRequest,
  cacheDir: string,
  runtime: PandocRuntime,
  formulasPath?: string,
): Promise<void> {
  const args = [
    markdownPath,
    ...(runtime.latexRuntimeRoot ? [`--data-dir=${join(runtime.latexRuntimeRoot, 'share/pandoc')}`] : []),
    pandocInputFormat(input),
    '--standalone',
    `--pdf-engine=${runtime.lualatexPath}`,
    '--pdf-engine-opt=-halt-on-error',
    '--variable=papersize:a4',
    '--variable=classoption:twoside',
    // Binding-safe text band (26 mm gutter, 16 mm outer edge) with room for
    // the running head above and the folio below.
    '--variable=geometry:inner=26mm,outer=16mm,top=25mm,bottom=25mm,headsep=8mm,footskip=12mm',
    '--variable=fontsize:11pt',
    // Book leading: 11 on 14.7 pt (LaTeX's 1.2 × size stretched by 1.08).
    '--variable=linestretch:1.08',
    // Links are part of the text: ink colour, no boxes.
    '--variable=colorlinks:true',
    '--variable=linkcolor:dokulink',
    '--variable=urlcolor:dokulink',
    '--variable=citecolor:dokulink',
    '--variable=urlstyle:same',
    // Hyphenation and quotation rules of the document's language.
    ...(input.language ? [`--variable=lang:${input.language}`] : []),
    // Plain monospace code: no syntax colours, and every line wraps
    // (highlighted tokens would be unbreakable macro arguments).
    '--no-highlight',
    `--include-in-header=${runtime.preamblePath}`,
    // A book: the title on a page of its own, then the contents.
    ...(runtime.bookPreamblePath ? [`--include-in-header=${runtime.bookPreamblePath}`] : []),
    `--lua-filter=${runtime.tableFilterPath}`,
    ...buildLatexFontVariables(resolvePdfTypography(input.typography)),
    '--output',
    outputPath,
  ];

  if (input.book) {
    args.splice(args.length - 2, 0, ...bookPandocArgs(input));
  } else if (shouldInjectPandocTitle(input.content, input.title)) {
    args.splice(args.length - 2, 0, '--metadata', `title=${input.title.trim()}`);
  }

  const running = execFileAsync(runtime.pandocPath, args, {
    env: {
      ...buildLatexEnvironment(cacheDir, runtime.latexRuntimeRoot, runtime.fontAssetsDir, runtime.nativeLibraryDir),
      ...pandocFilterEnv(input),
      ...(formulasPath ? { DOKU_LATEX_FORMULAS: formulasPath } : {}),
    },
  });
  if (!formulasPath) return void (await running);
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    stopWithChildren(running.child);
  }, runtime.formulaTimeLimitMs);
  try {
    await running;
  } catch (error: unknown) {
    throw late ? new OutOfTime() : error;
  } finally {
    clearTimeout(timer);
  }
}

/** LaTeX was still busy with the formulas when its time ended. */
class OutOfTime extends Error {}

/** Stops pandoc and the LaTeX it started, which would go on by itself. */
function stopWithChildren(child: ChildProcess): void {
  if (process.platform === 'win32') execFile('taskkill', ['/PID', String(child.pid), '/T', '/F'], () => undefined);
  // Interrupted, pandoc stops LaTeX before it ends; killed, it could not.
  else child.kill('SIGINT');
}

function buildLatexEnvironment(
  cacheDir: string,
  latexRuntimeRoot: string | undefined,
  bundledFontAssetsDir: string,
  nativeLibraryDir?: string,
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    TEXMFCACHE: cacheDir,
    TEXMFVAR: cacheDir,
    XDG_CACHE_HOME: cacheDir,
  };
  if (nativeLibraryDir) {
    env.LD_LIBRARY_PATH = env.LD_LIBRARY_PATH
      ? `${nativeLibraryDir}${delimiter}${env.LD_LIBRARY_PATH}`
      : nativeLibraryDir;
  }

  const runtimeFontAssetsDir = latexRuntimeRoot ? join(dirname(latexRuntimeRoot), 'fonts') : null;
  const fontAssetsDir = runtimeFontAssetsDir ?? bundledFontAssetsDir;
  env.OSFONTDIR = fontAssetsDir;

  if (!latexRuntimeRoot) {
    return env;
  }

  env.TEXMFROOT = join(latexRuntimeRoot, 'share/texlive');
  env.TEXMFDIST = join(latexRuntimeRoot, 'share/texlive/texmf-dist');
  env.TEXMFHOME = cacheDir;
  env.TEXMFCONFIG = cacheDir;
  env.TEXMFDEBIAN = join(latexRuntimeRoot, 'share/texmf-debian');
  env.TEXMFLOCAL = join(latexRuntimeRoot, 'share/texmf');
  env.TEXMFSYSVAR = join(latexRuntimeRoot, 'var/lib/texmf');
  env.TEXMFSYSCONFIG = join(latexRuntimeRoot, 'etc/texmf');
  env.TEXMFCNF = [
    join(latexRuntimeRoot, 'etc/texmf/web2c'),
    join(latexRuntimeRoot, 'share/texlive/texmf-dist/web2c'),
  ].join(delimiter);
  env.PATH = `${join(latexRuntimeRoot, 'bin')}${delimiter}${env.PATH ?? ''}`;

  return env;
}

function humanizeExportError(error: unknown): Error {
  if (isMissingExecutable(error, 'pandoc')) {
    return new Error('Pandoc is not available on this machine, so PDF export cannot start yet.');
  }

  if (isMissingExecutable(error, 'lualatex')) {
    return new Error('LuaLaTeX is not available on this machine, so PDF export cannot complete.');
  }

  if (isExecFileError(error)) {
    const details = [error.stderr, error.stdout]
      .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
      .join('\n')
      .trim();

    if (details) {
      return new Error(`PDF export failed. ${truncate(details, 320)}`);
    }
  }

  return new Error('PDF export failed before the file could be generated.');
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1).trimEnd()}…`;
}

function isMissingExecutable(error: unknown, executable: string): boolean {
  return (
    isExecFileError(error) &&
    error.code === 'ENOENT' &&
    (error.path === executable || error.spawnargs?.includes(executable) === true)
  );
}

function isExecFileError(
  error: unknown,
): error is Error & {
  code?: string;
  path?: string;
  spawnargs?: string[];
  stderr?: string;
  stdout?: string;
} {
  return error instanceof Error;
}
