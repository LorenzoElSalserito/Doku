import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LatexPdfExportService } from './latexPdfExportService.js';
import { WeasyPdfExportService } from './weasyPdfExportService.js';

const execFileMock = vi.hoisted(() => vi.fn());

vi.mock('node:child_process', () => ({
  execFile: execFileMock,
}));

const BOOK = {
  title: 'Field notes',
  content: '# Plan {#doku-note-1}\n\nSee [Notes](#doku-note-2).\n\n# Notes {#doku-note-2}\n\nText.\n',
  noteLinks: true,
  book: { subtitle: 'A year of work', author: 'Ada', contents: 'Contents' },
} as const;

interface Call {
  command: string;
  args: string[];
  env: NodeJS.ProcessEnv;
  files: Record<string, string>;
}

describe('book export', () => {
  let calls: Call[];
  let outDir: string;

  beforeEach(async () => {
    calls = [];
    outDir = await mkdtemp(join(tmpdir(), 'doku-book-test-'));
    execFileMock.mockReset();
    execFileMock.mockImplementation((command: string, args: string[], options: { env?: NodeJS.ProcessEnv }, callback: (...a: unknown[]) => void) => {
      // Read what the service prepared before it cleans its folder up.
      const headers = args.filter((arg) => arg.startsWith('--include-in-header=')).map((arg) => arg.slice(20));
      const css = args.includes('--css') ? [args[args.indexOf('--css') + 1]!] : [];
      void Promise.all([...headers, ...css].map(async (file) => [file, await readFile(file, 'utf-8')] as const)).then(async (entries) => {
        calls.push({ command, args, env: options.env ?? {}, files: Object.fromEntries(entries) });
        const output = args[0]?.endsWith('.py') ? args[2]! : args[args.indexOf('--output') + 1]!;
        await writeFile(output, '%PDF-1.7\n');
        callback(null, '', '');
      });
    });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(outDir, { recursive: true, force: true });
  });

  it('prints a title page, the contents and chapters on new pages with LuaLaTeX', async () => {
    const service = new LatexPdfExportService({ pandocPath: 'pandoc', lualatexPath: 'lualatex' });
    await service.exportPdf({ engine: 'lualatex', ...BOOK }, join(outDir, 'book.pdf'));
    const [call] = calls;
    expect(call!.args).toEqual(
      expect.arrayContaining([
        '--from=gfm+wikilinks_title_after_pipe+attributes-raw_html-implicit_figures',
        '--toc',
        '--toc-depth=1',
        'title=Field notes',
        'subtitle=A year of work',
        'author=Ada',
        'toc-title=Contents',
      ]),
    );
    expect(call!.env.DOKU_BOOK).toBe('1');
    expect(Object.values(call!.files).some((text) => text.includes('\\renewcommand{\\maketitle}') && text.includes('\\begin{titlepage}'))).toBe(true);
  });

  it('breaks pages and numbers the contents in the web PDF', async () => {
    const service = new WeasyPdfExportService({ pandocPath: 'pandoc', pythonExecutablePath: 'python3' });
    await service.exportPdf({ engine: 'weasy', ...BOOK, book: { contents: 'Contents' } }, join(outDir, 'book.pdf'));
    const pandoc = calls.find((call) => call.command === 'pandoc')!;
    expect(pandoc.args).toEqual(expect.arrayContaining(['--toc', 'toc-title=Contents', 'title=Field notes']));
    expect(pandoc.args.some((arg) => arg.startsWith('subtitle=') || arg.startsWith('author='))).toBe(false);
    expect(pandoc.env.DOKU_BOOK).toBe('1');
    const css = Object.values(pandoc.files).join('\n');
    expect(css).toContain("target-counter(attr(href), page)");
    expect(css).toContain('h1:not(.title)');
  });

  it('leaves a single note exactly as before', async () => {
    const service = new LatexPdfExportService({ pandocPath: 'pandoc', lualatexPath: 'lualatex' });
    await service.exportPdf({ engine: 'lualatex', title: 'Note', content: 'Text.', noteLinks: true }, join(outDir, 'note.pdf'));
    const [call] = calls;
    expect(call!.args).toContain('--from=gfm+wikilinks_title_after_pipe-raw_html-implicit_figures');
    expect(call!.args).not.toContain('--toc');
    expect(call!.args).not.toContain('--variable=classoption:titlepage');
    expect(call!.env.DOKU_BOOK).toBe('0');
  });
});
