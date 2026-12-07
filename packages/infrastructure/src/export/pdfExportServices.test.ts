import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LatexPdfExportService } from './latexPdfExportService.js';
import { WeasyPdfExportService } from './weasyPdfExportService.js';

const execFileMock = vi.hoisted(() => vi.fn());

vi.mock('node:child_process', () => ({
  execFile: execFileMock,
}));

describe('PDF export services', () => {
  beforeEach(() => {
    execFileMock.mockReset();
    execFileMock.mockImplementation((command: string, args: string[], optionsOrCallback: unknown, maybeCallback: unknown) => {
      const callback = typeof optionsOrCallback === 'function' ? optionsOrCallback : maybeCallback;
      if (typeof callback !== 'function') {
        throw new Error('Missing execFile callback');
      }

      const outputPath = resolveOutputPath(command, args);
      void writeFile(outputPath, '%PDF-1.7\n%Doku test PDF\n').then(() => {
        callback(null, '', '');
      });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exports a typographic PDF through Pandoc and LuaLaTeX', async () => {
    const outputPath = join('/tmp', `doku-lualatex-${Date.now()}.pdf`);
    const service = new LatexPdfExportService({
      pandocPath: '/opt/Doku/resources/export-runtime/latex/bin/pandoc',
      lualatexPath: '/opt/Doku/resources/export-runtime/latex/bin/lualatex',
      latexRuntimeRoot: '/opt/Doku/resources/export-runtime/latex',
    });

    const result = await service.exportPdf(
      {
        engine: 'lualatex',
        title: 'Export Check',
        content: '# Export Check\n\nHello **Doku**.',
        language: 'it',
      },
      outputPath,
    );

    expect(result).toEqual(
      expect.objectContaining({
        outputPath,
        engine: 'lualatex',
      }),
    );
    expect(result.fileSizeBytes).toBeGreaterThan(0);
    expect(execFileMock).toHaveBeenCalledWith(
      '/opt/Doku/resources/export-runtime/latex/bin/pandoc',
      expect.arrayContaining([
        '--pdf-engine=/opt/Doku/resources/export-runtime/latex/bin/lualatex',
        '--pdf-engine-opt=-halt-on-error',
        '--variable=papersize:a4',
        '--variable=classoption:twoside',
        '--variable=geometry:inner=26mm,outer=16mm,top=25mm,bottom=25mm,headsep=8mm,footskip=12mm',
        '--from=gfm-raw_html-implicit_figures',
        '--variable=fontsize:11pt',
        '--variable=linestretch:1.08',
        '--variable=linkcolor:dokulink',
        // Hyphenation in the document's language.
        '--variable=lang:it',
        '--no-highlight',
        expect.stringMatching(/^--include-in-header=.*latexPreamble\.tex$/),
        expect.stringMatching(/^--lua-filter=.*tableWidths\.lua$/),
        expect.stringMatching(/^--variable=mainfontoptions:BoldFont=/),
        '--output',
        outputPath,
      ]),
      expect.objectContaining({
        env: expect.objectContaining({
          TEXMFCACHE: expect.any(String),
          TEXMFVAR: expect.any(String),
          XDG_CACHE_HOME: expect.any(String),
          TEXMFROOT: '/opt/Doku/resources/export-runtime/latex/share/texlive',
          TEXMFDIST: '/opt/Doku/resources/export-runtime/latex/share/texlive/texmf-dist',
          TEXMFSYSVAR: '/opt/Doku/resources/export-runtime/latex/var/lib/texmf',
        }),
      }),
      expect.any(Function),
    );
  });

  it('exports a web-style PDF through Pandoc HTML and the Weasy renderer script', async () => {
    const outputPath = join('/tmp', `doku-weasy-${Date.now()}.pdf`);
    const service = new WeasyPdfExportService({
      printStylesheetPath: 'packages/infrastructure/src/export/printStylesheet.css',
      weasyScriptPath: 'packages/infrastructure/src/export/scripts/render_weasy_pdf.py',
      nativeLibraryDir: '/opt/Doku portable/resources/export-runtime/lib',
      pythonExecutablePath: '/opt/Doku/resources/export-runtime/weasy-python/bin/python',
      pandocPath: '/opt/Doku/resources/export-runtime/latex/bin/pandoc',
    });

    const result = await service.exportPdf(
      {
        engine: 'weasy',
        title: 'Export Check',
        content: '# Export Check\n\nHello **Doku**.',
      },
      outputPath,
    );

    expect(result).toEqual(
      expect.objectContaining({
        outputPath,
        engine: 'weasy',
      }),
    );
    expect(result.fileSizeBytes).toBeGreaterThan(0);
    expect(execFileMock).toHaveBeenNthCalledWith(
      1,
      '/opt/Doku/resources/export-runtime/latex/bin/pandoc',
      expect.arrayContaining([
        '--from=gfm-raw_html-implicit_figures',
        '--to=html5',
        '--no-highlight',
        expect.stringMatching(/^--lua-filter=.*tableWidths\.lua$/),
        '--output',
      ]),
      expect.objectContaining({ env: expect.objectContaining({
        XDG_DATA_HOME: '/opt/Doku portable/resources/export-runtime',
        FONTCONFIG_FILE: '/opt/Doku portable/resources/export-runtime/fontconfig.conf',
      }) }),
      expect.any(Function),
    );
    expect(execFileMock).toHaveBeenNthCalledWith(
      2,
      '/opt/Doku/resources/export-runtime/weasy-python/bin/python',
      expect.arrayContaining(['packages/infrastructure/src/export/scripts/render_weasy_pdf.py', outputPath]),
      expect.objectContaining({ env: expect.objectContaining({
        XDG_DATA_HOME: '/opt/Doku portable/resources/export-runtime',
        FONTCONFIG_FILE: '/opt/Doku portable/resources/export-runtime/fontconfig.conf',
      }) }),
      expect.any(Function),
    );
  });

  it('does not inject a fallback title into Pandoc when the markdown has no explicit title metadata', async () => {
    const latexOutputPath = join('/tmp', `doku-lualatex-no-title-${Date.now()}.pdf`);
    const latexService = new LatexPdfExportService({
      pandocPath: '/opt/Doku/resources/export-runtime/latex/bin/pandoc',
      lualatexPath: '/opt/Doku/resources/export-runtime/latex/bin/lualatex',
      latexRuntimeRoot: '/opt/Doku/resources/export-runtime/latex',
    });

    await latexService.exportPdf(
      {
        engine: 'lualatex',
        content: 'Body only',
      },
      latexOutputPath,
    );

    const weasyOutputPath = join('/tmp', `doku-weasy-no-title-${Date.now()}.pdf`);
    const weasyService = new WeasyPdfExportService({
      printStylesheetPath: 'packages/infrastructure/src/export/printStylesheet.css',
      weasyScriptPath: 'packages/infrastructure/src/export/scripts/render_weasy_pdf.py',
      pythonExecutablePath: '/opt/Doku/resources/export-runtime/weasy-python/bin/python',
    });

    await weasyService.exportPdf(
      {
        engine: 'weasy',
        content: 'Body only',
      },
      weasyOutputPath,
    );

    const latexPandocArgs = execFileMock.mock.calls[0]?.[1];
    const weasyPandocArgs = execFileMock.mock.calls[1]?.[1];

    expect(latexPandocArgs).not.toContain('--metadata');
    expect(weasyPandocArgs).not.toContain('--metadata');
  });

  it('does not duplicate the markdown heading as Pandoc title metadata', async () => {
    const latexOutputPath = join('/tmp', `doku-lualatex-heading-title-${Date.now()}.pdf`);
    const latexService = new LatexPdfExportService({
      pandocPath: '/opt/Doku/resources/export-runtime/latex/bin/pandoc',
      lualatexPath: '/opt/Doku/resources/export-runtime/latex/bin/lualatex',
      latexRuntimeRoot: '/opt/Doku/resources/export-runtime/latex',
    });

    await latexService.exportPdf(
      {
        engine: 'lualatex',
        title: 'Documento di Prova',
        content: '# Documento di Prova\n\nQuesto è un documento di prova provata',
      },
      latexOutputPath,
    );

    const weasyOutputPath = join('/tmp', `doku-weasy-heading-title-${Date.now()}.pdf`);
    const weasyService = new WeasyPdfExportService({
      printStylesheetPath: 'packages/infrastructure/src/export/printStylesheet.css',
      weasyScriptPath: 'packages/infrastructure/src/export/scripts/render_weasy_pdf.py',
      pythonExecutablePath: '/opt/Doku/resources/export-runtime/weasy-python/bin/python',
    });

    await weasyService.exportPdf(
      {
        engine: 'weasy',
        title: 'Documento di Prova',
        content: '# Documento di Prova\n\nQuesto è un documento di prova provata',
      },
      weasyOutputPath,
    );

    const latexPandocArgs = execFileMock.mock.calls[0]?.[1];
    const weasyPandocArgs = execFileMock.mock.calls[1]?.[1];

    expect(latexPandocArgs).not.toContain('--metadata');
    expect(weasyPandocArgs).not.toContain('--metadata');
  });

  it('reads note links in both profiles only when the preview draws them (PRD V2.5.2)', async () => {
    const latex = new LatexPdfExportService({ pandocPath: 'pandoc', lualatexPath: 'lualatex' });
    const weasy = new WeasyPdfExportService({ pandocPath: 'pandoc', pythonExecutablePath: 'python' });
    const content = 'Vedi [[Nota]].';
    await latex.exportPdf({ engine: 'lualatex', content, noteLinks: true }, join('/tmp', `doku-nl-${Date.now()}.pdf`));
    await weasy.exportPdf({ engine: 'weasy', content, noteLinks: true }, join('/tmp', `doku-nl-${Date.now()}-w.pdf`));
    for (const call of [execFileMock.mock.calls[0], execFileMock.mock.calls[1]]) {
      expect(call?.[1]).toContain('--from=gfm+wikilinks_title_after_pipe-raw_html-implicit_figures');
      expect(call?.[2]).toMatchObject({ env: expect.objectContaining({ DOKU_NOTE_LINKS: '1' }) });
    }
  });
});

function resolveOutputPath(command: string, args: string[]): string {
  if (args[0]?.endsWith('render_weasy_pdf.py')) {
    return args[2] ?? join('/tmp', 'doku-missing-weasy-output.pdf');
  }

  const outputFlagIndex = args.indexOf('--output');
  return args[outputFlagIndex + 1] ?? join('/tmp', 'doku-missing-pandoc-output.pdf');
}
