import { describe, expect, it, vi } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseGlibcTooOld } from '@doku/application';
import {
  findMissingExportRuntimeEntries,
  glibcProblem,
  resolveExportRuntimePaths,
  systemGlibcVersion,
} from './exportRuntime.js';

vi.mock('electron', () => ({ app: { isPackaged: false } }));

describe('findMissingExportRuntimeEntries', () => {
  it('rejects missing executables instead of allowing host fallbacks', () => {
    expect(
      findMissingExportRuntimeEntries({
        printStylesheetPath: '/missing/printStylesheet.css',
        latexPreamblePath: '/missing/latexPreamble.tex',
        tableFilterPath: '/missing/tableWidths.lua',
        weasyScriptPath: '/missing/render_weasy_pdf.py',
      }),
    ).toEqual([
      'printStylesheet.css',
      'latexPreamble.tex',
      'tableWidths.lua',
      'scripts/render_weasy_pdf.py',
      'weasy-python',
      'latex/bin/pandoc',
      'latex/bin/lualatex',
      'latex runtime',
      'native libraries',
      'Python home',
      'Python packages',
    ]);
  });
});


it('resolves a self-contained Windows Python layout without a venv launcher', () => {
  const temp = mkdtempSync(join(tmpdir(), 'doku-win-layout-'));
  const runtime = join(temp, 'build/export-runtime');
  const original = Object.getOwnPropertyDescriptor(process, 'platform')!;
  try {
    for (const entry of ['scripts/render_weasy_pdf.py', 'printStylesheet.css', 'latexPreamble.tex', 'tableWidths.lua',
      'weasy-python/python.exe', 'weasy-python/Lib/site-packages/weasyprint/__init__.py',
      'latex/bin/pandoc.exe', 'latex/bin/lualatex.exe', 'lib/libgobject-2.0-0.dll']) {
      const file = join(runtime, entry);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, 'fixture');
    }
    Object.defineProperty(process, 'platform', { value: 'win32' });
    const paths = resolveExportRuntimePaths(join(temp, 'apps/desktop/out/main'));
    expect(paths.weasyPythonPath).toBe(join(runtime, 'weasy-python/python.exe'));
    expect(paths.pythonPath).toBe(join(runtime, 'weasy-python/Lib/site-packages'));
    expect(findMissingExportRuntimeEntries(paths)).toEqual([]);
  } finally {
    Object.defineProperty(process, 'platform', original);
    rmSync(temp, { recursive: true, force: true });
  }
});

describe('glibc of the Linux export runtime', () => {
  it('stops the export on a system older than the runtime, in a message the dialog can translate', () => {
    const problem = glibcProblem('2.35', '2.31');
    expect(problem).not.toBeNull();
    expect(parseGlibcTooOld(problem!)).toEqual({ required: '2.35', system: '2.31' });
    // Versions compare as numbers: 2.4 is older than 2.35.
    expect(parseGlibcTooOld(glibcProblem('2.35', '2.4')!)).toEqual({
      required: '2.35',
      system: '2.4',
    });
  });

  it('lets the export run on the same or a newer glibc, or when either side is unknown', () => {
    expect(glibcProblem('2.35', '2.35')).toBeNull();
    expect(glibcProblem('2.35', '2.41')).toBeNull();
    expect(glibcProblem('2.35', '3.0')).toBeNull();
    expect(glibcProblem('2.35', null)).toBeNull();
    expect(glibcProblem(undefined, '2.17')).toBeNull();
  });

  it('reads the minimum the bundled runtime records on Linux', () => {
    const temp = mkdtempSync(join(tmpdir(), 'doku-linux-layout-'));
    const runtime = join(temp, 'build/export-runtime');
    const original = Object.getOwnPropertyDescriptor(process, 'platform')!;
    try {
      mkdirSync(join(runtime, 'scripts'), { recursive: true });
      writeFileSync(join(runtime, 'scripts/render_weasy_pdf.py'), 'fixture');
      Object.defineProperty(process, 'platform', { value: 'linux' });
      const base = join(temp, 'apps/desktop/out/main');
      expect(resolveExportRuntimePaths(base).requiredGlibc).toBeUndefined();
      writeFileSync(
        join(runtime, 'linux-runtime.json'),
        JSON.stringify({ glibc: '2.35', setBy: 'lib/libgcc_s.so.1' }),
      );
      expect(resolveExportRuntimePaths(base).requiredGlibc).toBe('2.35');
      writeFileSync(join(runtime, 'linux-runtime.json'), JSON.stringify({ glibc: 'new' }));
      expect(resolveExportRuntimePaths(base).requiredGlibc).toBeUndefined();
    } finally {
      Object.defineProperty(process, 'platform', original);
      rmSync(temp, { recursive: true, force: true });
    }
  });

  it('tells the system glibc on a glibc Linux', () => {
    const version = systemGlibcVersion();
    if (process.platform === 'linux') expect(version ?? '2.0').toMatch(/^\d+(\.\d+)+$/);
    else expect(version).toBeNull();
  });
});
