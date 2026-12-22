import { app } from 'electron';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { glibcTooOldMessage } from '@doku/application';

export interface ExportRuntimePaths {
  printStylesheetPath: string;
  latexPreamblePath: string;
  tableFilterPath: string;
  weasyScriptPath: string;
  weasyPythonPath?: string;
  pandocPath?: string;
  lualatexPath?: string;
  latexRuntimeRoot?: string;
  nativeLibraryDir?: string;
  pythonHome?: string;
  pythonPath?: string;
  /** Linux: the oldest glibc the bundled programs run on (linux-runtime.json). */
  requiredGlibc?: string;
}

export function findMissingExportRuntimeEntries(paths: ExportRuntimePaths): string[] {
  const required: ReadonlyArray<readonly [string, string | undefined]> = [
    ['printStylesheet.css', paths.printStylesheetPath],
    ['latexPreamble.tex', paths.latexPreamblePath],
    ['tableWidths.lua', paths.tableFilterPath],
    ['scripts/render_weasy_pdf.py', paths.weasyScriptPath],
    ['weasy-python', paths.weasyPythonPath],
    ['latex/bin/pandoc', paths.pandocPath],
    ['latex/bin/lualatex', paths.lualatexPath],
    ['latex runtime', paths.latexRuntimeRoot],
    ['native libraries', paths.nativeLibraryDir],
    ['Python home', paths.pythonHome],
    ['Python packages', paths.pythonPath],
  ];

  return required
    .filter(([, path]) => !path || !existsSync(path))
    .map(([name]) => name);
}

export function resolveExportRuntimePaths(baseDir: string): ExportRuntimePaths {
  const bundledDevRuntime = join(baseDir, '../../../../build/export-runtime');
  const sourceRuntime = join(baseDir, '../../../../packages/infrastructure/src/export');
  const exportRoot = app.isPackaged
    ? join(process.resourcesPath, 'export-runtime')
    : existsSync(join(bundledDevRuntime, 'scripts/render_weasy_pdf.py'))
      ? bundledDevRuntime
      : sourceRuntime;

  const weasyPythonPath = process.platform === 'win32'
    ? join(exportRoot, 'weasy-python/python.exe')
    : join(exportRoot, 'weasy-python/bin/python');
  const latexRuntimeRoot = join(exportRoot, 'latex');
  const nativeLibraryDir = join(exportRoot, 'lib');
  const pythonHome = join(exportRoot, 'weasy-python');
  const pythonPath = resolvePythonSitePackages(pythonHome);
  const executableSuffix = process.platform === 'win32' ? '.exe' : '';
  const pandocPath = join(latexRuntimeRoot, `bin/pandoc${executableSuffix}`);
  const lualatexPath = join(latexRuntimeRoot, `bin/lualatex${executableSuffix}`);

  return {
    printStylesheetPath: join(exportRoot, 'printStylesheet.css'),
    latexPreamblePath: join(exportRoot, 'latexPreamble.tex'),
    tableFilterPath: join(exportRoot, 'tableWidths.lua'),
    weasyScriptPath: join(exportRoot, 'scripts/render_weasy_pdf.py'),
    weasyPythonPath: existsSync(weasyPythonPath) ? weasyPythonPath : undefined,
    pandocPath: existsSync(pandocPath) ? pandocPath : undefined,
    lualatexPath: existsSync(lualatexPath) ? lualatexPath : undefined,
    latexRuntimeRoot: existsSync(latexRuntimeRoot) ? latexRuntimeRoot : undefined,
    nativeLibraryDir: existsSync(nativeLibraryDir) ? nativeLibraryDir : undefined,
    pythonHome: existsSync(pythonHome) ? pythonHome : undefined,
    pythonPath,
    requiredGlibc: process.platform === 'linux' ? readRequiredGlibc(join(exportRoot, 'linux-runtime.json')) : undefined,
  };
}

function readRequiredGlibc(file: string): string | undefined {
  try {
    const value: unknown = JSON.parse(readFileSync(file, 'utf8')).glibc;
    return typeof value === 'string' && /^\d+(\.\d+)+$/.test(value) ? value : undefined;
  } catch {
    // A development runtime may predate the record: nothing to check against.
    return undefined;
  }
}

function compareVersions(left: string, right: string): number {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return Math.sign(difference);
  }
  return 0;
}

/** Why the bundled programs cannot run on this system, or null when they can. */
export function glibcProblem(required: string | undefined, system: string | null | undefined): string | null {
  if (!required || !system) return null;
  return compareVersions(system, required) < 0 ? glibcTooOldMessage(required, system) : null;
}

/** The system's glibc version, e.g. "2.41"; null off glibc or when Node cannot tell. */
export function systemGlibcVersion(): string | null {
  const report = process.report?.getReport() as { header?: { glibcVersionRuntime?: string } } | undefined;
  return report?.header?.glibcVersionRuntime ?? null;
}

function resolvePythonSitePackages(pythonHome: string): string | undefined {
  const windowsPackages = join(pythonHome, 'Lib/site-packages');
  if (existsSync(windowsPackages)) return windowsPackages;
  const libDir = join(pythonHome, 'lib');
  if (!existsSync(libDir)) return undefined;
  const versionDir = readdirSync(libDir).find((entry) => entry.startsWith('python'));
  if (!versionDir) return undefined;
  const sitePackages = join(libDir, versionDir, 'site-packages');
  return existsSync(sitePackages) ? sitePackages : undefined;
}
