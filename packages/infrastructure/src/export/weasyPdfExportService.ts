import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { PdfExportRequestSchema, type PdfExportRequest, type PdfExportResult } from '@doku/schemas';
import { shouldInjectPandocTitle } from './markdownTitle.js';
import { BOOK_WEASY_CSS, bookPandocArgs } from './bookFormat.js';
import { drawFormulas } from './formulas.js';
import { joinFormulaLines, pandocFilterEnv, pandocInputFormat } from './pandocInput.js';
import { buildWeasyPaletteCss, buildWeasyTypographyCss, fileUrl, resolvePdfTypography } from './pdfTypography.js';
import { materializeVisualAssets } from './visualAssets.js';

const execFileAsync = promisify(execFile);
const DEFAULT_WEASY_SCRIPT_PATH = fileURLToPath(new URL('./scripts/render_weasy_pdf.py', import.meta.url));
const DEFAULT_PRINT_STYLESHEET_PATH = fileURLToPath(new URL('./printStylesheet.css', import.meta.url));
const DEFAULT_TABLE_FILTER_PATH = fileURLToPath(new URL('./tableWidths.lua', import.meta.url));

interface WeasyPdfExportServiceOptions {
  weasyScriptPath?: string;
  printStylesheetPath?: string;
  pythonExecutablePath?: string;
  pandocPath?: string;
  nativeLibraryDir?: string;
  pythonHome?: string;
  pythonPath?: string;
  /** Pandoc Lua filter shared with the LuaLaTeX profile (table widths, task boxes). */
  tableFilterPath?: string;
  /** KaTeX's stylesheet, with its fonts next to it (`katex/` in the export runtime). */
  katexStylesheetPath?: string;
}

export class WeasyPdfExportService {
  private readonly weasyScriptPath: string;
  private readonly printStylesheetPath: string;
  private readonly pythonExecutablePath: string;
  private readonly pandocPath: string;
  private readonly tableFilterPath: string;
  private readonly katexStylesheetPath: string;
  private readonly runtimeEnv: NodeJS.ProcessEnv;

  constructor(options: WeasyPdfExportServiceOptions = {}) {
    this.weasyScriptPath = options.weasyScriptPath ?? DEFAULT_WEASY_SCRIPT_PATH;
    this.printStylesheetPath = options.printStylesheetPath ?? DEFAULT_PRINT_STYLESHEET_PATH;
    this.pythonExecutablePath = options.pythonExecutablePath ?? 'python3';
    this.pandocPath = options.pandocPath ?? 'pandoc';
    this.tableFilterPath = options.tableFilterPath ?? DEFAULT_TABLE_FILTER_PATH;
    this.katexStylesheetPath =
      options.katexStylesheetPath ?? join(dirname(this.printStylesheetPath), 'katex/katex.min.css');
    this.runtimeEnv = buildNativeRuntimeEnvironment(
      options.nativeLibraryDir,
      options.pythonHome,
      options.pythonPath,
    );
  }

  async exportPdf(raw: unknown, outputPath: string): Promise<PdfExportResult> {
    const input = PdfExportRequestSchema.parse(raw);

    if (!input.content.trim()) {
      throw new Error('The document is empty. Write something before exporting the PDF.');
    }

    const tempDir = await mkdtemp(join(tmpdir(), 'doku-weasy-export-'));

    try {
      const markdownPath = join(tempDir, 'document.md');
      const htmlPath = join(tempDir, 'document.html');
      const stylesheetPath = join(tempDir, 'doku-print.css');

      // Diagrams and charts captured by the app replace their code fences, so
      // the PDF shows exactly what the preview rendered.
      const { markdown } = await materializeVisualAssets(
        input.content,
        input.visualAssets,
        tempDir,
        'png-or-svg',
      );
      await writeFile(markdownPath, joinFormulaLines(markdown), 'utf-8');
      await copyFile(this.printStylesheetPath, stylesheetPath);
      await writeFile(
        stylesheetPath,
        buildWeasyTypographyCss(
          resolvePdfTypography(input.typography),
          join(dirname(this.printStylesheetPath), 'fonts'),
        ),
        { flag: 'a' },
      );
      if (input.palette) await writeFile(stylesheetPath, buildWeasyPaletteCss(input.palette), { flag: 'a' });
      if (input.book) await writeFile(stylesheetPath, BOOK_WEASY_CSS, { flag: 'a' });
      await mkdir(dirname(outputPath), { recursive: true });

      await renderHtml(
        markdownPath,
        htmlPath,
        stylesheetPath,
        input,
        this.pandocPath,
        this.tableFilterPath,
        this.katexStylesheetPath,
        this.runtimeEnv,
      );
      await renderPdf(htmlPath, outputPath, this.weasyScriptPath, this.pythonExecutablePath, this.runtimeEnv);

      const details = await stat(outputPath);
      return {
        outputPath,
        fileSizeBytes: details.size,
        engine: 'weasy',
        exportedAt: new Date().toISOString(),
      };
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  }
}

async function renderHtml(
  markdownPath: string,
  htmlPath: string,
  stylesheetPath: string,
  input: PdfExportRequest,
  pandocPath: string,
  tableFilterPath: string,
  katexStylesheetPath: string,
  runtimeEnv: NodeJS.ProcessEnv,
): Promise<void> {
  try {
    const args = [
      markdownPath,
      ...(isAbsolute(pandocPath) ? [`--data-dir=${join(dirname(pandocPath), '../share/pandoc')}`] : []),
      // The preview's dialect (images inline, no implicit figure captions);
      // code without syntax colours.
      pandocInputFormat(input),
      '--to=html5',
      '--standalone',
      '--no-highlight',
      `--lua-filter=${tableFilterPath}`,
      '--css',
      stylesheetPath,
      '--output',
      htmlPath,
    ];

    if (input.book) {
      args.splice(args.length - 2, 0, ...bookPandocArgs(input));
    } else if (shouldInjectPandocTitle(input.content, input.title)) {
      args.splice(args.length - 2, 0, '--metadata', `title=${input.title.trim()}`);
    }

    await execFileAsync(pandocPath, args, { env: { ...runtimeEnv, ...pandocFilterEnv(input) } });
  } catch (error: unknown) {
    throw humanizeWeasyError(error);
  }
  const html = await readFile(htmlPath, 'utf-8');
  const located = withFormulas(withDriveFileUrls(html), katexStylesheetPath);
  if (located !== html) await writeFile(htmlPath, located, 'utf-8');
}

/**
 * Pictures of a note arrive as absolute paths. A Windows one (`C:/…`) reads as a URL with the
 * scheme `c:` to WeasyPrint, which then cannot load it: it becomes a `file:///C:/…` URL.
 */
export function withDriveFileUrls(html: string): string {
  return html.replace(/(<img\b[^>]*?\ssrc=")([A-Za-z]):[\\/]/g, '$1file:///$2:/');
}

/** Draws the formulas; their stylesheet comes first, so the print stylesheet has the last word. */
function withFormulas(html: string, katexStylesheetPath: string): string {
  const drawn = drawFormulas(html, 'html');
  if (drawn === html) return html;
  return drawn.replace('<head>', () => `<head>\n<link rel="stylesheet" href="${fileUrl(katexStylesheetPath)}" />`);
}

async function renderPdf(
  htmlPath: string,
  outputPath: string,
  weasyScriptPath: string,
  pythonExecutablePath: string,
  runtimeEnv: NodeJS.ProcessEnv,
): Promise<void> {
  try {
    await execFileAsync(pythonExecutablePath, [weasyScriptPath, htmlPath, outputPath], { env: runtimeEnv });
  } catch (error: unknown) {
    throw humanizeWeasyError(error);
  }
}

function buildNativeRuntimeEnvironment(
  nativeLibraryDir: string | undefined,
  pythonHome: string | undefined,
  pythonPath: string | undefined,
): NodeJS.ProcessEnv {
  const env = { ...process.env };
  if (nativeLibraryDir) {
    // Fontconfig 2.13 (Ubuntu 22.04) resolves this via <dir prefix="xdg">.
    env.XDG_DATA_HOME = dirname(nativeLibraryDir);
    env.FONTCONFIG_FILE = join(dirname(nativeLibraryDir), 'fontconfig.conf');
    if (process.platform === 'darwin') env.DYLD_LIBRARY_PATH = nativeLibraryDir;
    if (process.platform === 'win32') env.WEASYPRINT_DLL_DIRECTORIES = nativeLibraryDir;
    env.LD_LIBRARY_PATH = env.LD_LIBRARY_PATH
      ? `${nativeLibraryDir}:${env.LD_LIBRARY_PATH}`
      : nativeLibraryDir;
  }
  if (pythonHome) {
    env.PYTHONHOME = pythonHome;
    env.PYTHONNOUSERSITE = '1';
  }
  if (pythonPath) env.PYTHONPATH = pythonPath;
  return env;
}

function humanizeWeasyError(error: unknown): Error {
  if (isMissingExecutable(error, 'pandoc')) {
    return new Error('Pandoc is not available on this machine, so web-style PDF export cannot start yet.');
  }

  if (isMissingExecutable(error, 'python3')) {
    return new Error('Python 3 is not available on this machine, so web-style PDF export cannot run.');
  }

  if (isExecFileError(error)) {
    const details = [error.stderr, error.stdout]
      .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
      .join('\n')
      .trim();

    if (details.includes('WeasyPrint is not installed')) {
      return new Error('WeasyPrint is not installed in the local Python runtime, so this export profile is not available yet.');
    }

    if (details) {
      return new Error(`Web-style PDF export failed. ${truncate(details, 320)}`);
    }
  }

  return new Error('Web-style PDF export failed before the file could be generated.');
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
