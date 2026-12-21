const { spawnSync } = require('node:child_process');
const fs = require('node:fs/promises');
const { join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  hasLatexExportRuntime,
  hasWeasyExportRuntime,
  launchDokuApp,
  stubSaveDialog,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');
const { hasPdfTools, readPdfImages, readPdfPageCount, readPdfText } = require('./helpers/pdfAudit.cjs');

/**
 * A book: fifty notes of a folder printed as one PDF in both profiles, with a
 * title page, the contents, a chapter per note on its own page, links between
 * chapters that jump inside the PDF, embeds expanded, a query printed as its
 * table, a canvas as a picture and a tag index with page numbers.
 */

const CHAPTERS = 50;
const pad = (n) => String(n).padStart(2, '0');

const TRIP = {
  nodes: [
    { id: 't1', type: 'text', text: 'Plan MARK_CANVAS', x: 0, y: 0, width: 260, height: 140, color: '4' },
    { id: 't2', type: 'text', text: 'Route', x: 400, y: 0, width: 260, height: 140 },
  ],
  edges: [{ id: 'e1', fromNode: 't1', fromSide: 'right', toNode: 't2', toSide: 'left' }],
};

function chapterNote(n) {
  const lines = [`# Chapter ${pad(n)}`, '', `MARK_${pad(n)} opens chapter ${n}. #part-${n <= 25 ? 'a' : 'b'}`, ''];
  if (n < CHAPTERS) lines.push(`Next: [[Chapter ${pad(n + 1)}]].`, '');
  if (n === 1) lines.push('Outside the book: [[Outside]].', '');
  if (n === 2) lines.push('![[Shared]]', '');
  if (n === 3) lines.push('```doku-query', 'from: notes', 'where:', '  - tags contains "shelf"', 'view: table', 'columns: [title]', '```', '');
  if (n === 4) lines.push('![[Trip.canvas]]', '');
  return lines.join('\n');
}

/** Internal links of the PDF, as poppler lists them: `href` targets that stay in the file. */
function readInternalLinks(pdfPath) {
  const result = spawnSync('pdftohtml', ['-xml', '-i', '-q', '-stdout', pdfPath], { encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 });
  return [...result.stdout.matchAll(/<a href="([^"]*)"/g)].map((match) => match[1]).filter((href) => !/^[a-z]+:/i.test(href));
}

/** Text of one page (1-based). */
function pageText(pdfPath, page) {
  return spawnSync('pdftotext', ['-f', String(page), '-l', String(page), '-layout', pdfPath, '-'], { encoding: 'utf-8' }).stdout;
}

function auditBook(pdfPath) {
  const text = readPdfText(pdfPath);
  // Title page: the title, the subtitle, the author, nothing else.
  const titlePage = pageText(pdfPath, 1);
  expect(titlePage).toContain('Field book');
  expect(titlePage).toContain('Notes from a year');
  expect(titlePage).toContain('Ada Lovelace');
  expect(titlePage).not.toContain('MARK_');
  // The contents list every chapter with its page.
  const contents = pageText(pdfPath, 2) + pageText(pdfPath, 3);
  expect(contents).toContain('Contents');
  expect(contents).toMatch(/Chapter 01[ .]*\d+/);
  expect(contents).toMatch(/Chapter 50[ .]*\d+/);
  for (let n = 1; n <= CHAPTERS; n += 1) expect(text).toContain(`MARK_${pad(n)}`);
  // One chapter per page at least, then the tag index.
  expect(readPdfPageCount(pdfPath)).toBeGreaterThanOrEqual(CHAPTERS + 2);
  expect(text).toContain('MARK_EMBED');
  // The query, printed as its table: the one note it finds.
  expect(text).toMatch(/\bShelf\b/);
  expect(readPdfImages(pdfPath).length).toBeGreaterThanOrEqual(1);
  expect(text).toContain('Tag index');
  expect(text).toMatch(/#part-a: Chapter 01, \d+; Chapter 02, \d+/);
  // A note left out is plain text; no syntax shows.
  expect(text).toContain('Outside the book: Outside.');
  for (const syntax of ['{#doku-note', '[[', '![[', 'doku-query', '"nodes"']) expect(text).not.toContain(syntax);
  // Links between chapters jump inside the PDF: next chapter (49), contents and tag index.
  expect(readInternalLinks(pdfPath).length).toBeGreaterThanOrEqual(CHAPTERS - 1 + CHAPTERS + CHAPTERS);
}

test.describe('book export', () => {
  let context;

  test.skip(!hasPdfTools(), 'poppler-utils is required to audit the PDF.');
  test.skip(!hasLatexExportRuntime() || !hasWeasyExportRuntime(), 'The PDF runtimes are not installed.');

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('prints fifty notes of a folder as a book, in both profiles', async () => {
    test.setTimeout(900_000);
    const vault = await prepareLinksVault(context, {
      features: { vault: true, links: true, import: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await fs.mkdir(join(vault.vaultDir, 'Book'), { recursive: true });
    for (let n = 1; n <= CHAPTERS; n += 1) await vault.write(`Book/Chapter ${pad(n)}.md`, chapterNote(n));
    await vault.write('Shared.md', 'Shared text MARK_EMBED.\n');
    await vault.write('Outside.md', 'Not in the book.\n');
    await vault.write('Shelf.md', '---\ntags: [shelf]\n---\nShelf MARK_VIEW.\n');
    await vault.write('Trip.canvas', JSON.stringify(TRIP, null, '\t'));
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { app, page } = run;
      await waitForIndex(page);
      await page.keyboard.press('Control+K');
      const palette = page.getByRole('dialog', { name: 'Command palette' });
      await palette.getByRole('combobox').fill('export a book');
      await palette.getByRole('option', { name: /Export a book…/ }).click();

      const dialog = page.getByRole('dialog', { name: 'Export a book' });
      await dialog.getByRole('radio', { name: 'Folder' }).click();
      await dialog.getByRole('combobox', { name: 'Folder' }).selectOption('Book');
      await dialog.getByRole('button', { name: `Add the notes (${CHAPTERS})` }).click();
      await expect(dialog.getByRole('heading', { name: `Chapters: ${CHAPTERS}` })).toBeVisible();
      // Chapter 50 first, then back where it was: the order is the reader's.
      const last = dialog.getByRole('listitem').filter({ hasText: 'Chapter 50' });
      await last.focus();
      await page.keyboard.press('Alt+ArrowUp');
      await expect(dialog.getByText('Chapter 50 is now chapter 49.')).toBeAttached();
      await page.keyboard.press('Alt+ArrowDown');
      await dialog.getByRole('textbox', { name: 'Title', exact: true }).fill('Field book');
      await dialog.getByRole('textbox', { name: /Subtitle/ }).fill('Notes from a year');
      await dialog.getByRole('textbox', { name: /Author/ }).fill('Ada Lovelace');
      await dialog.getByRole('button', { name: 'Continue to the PDF…' }).click();
      await expect(dialog).toBeHidden();

      const exportDialog = page.getByRole('dialog', { name: 'Export PDF' });
      await expect(exportDialog).toBeVisible();
      await expect(page.getByTestId('export-offscreen-preview').locator('.markdown-preview__visual--canvas svg')).toHaveCount(1, {
        timeout: 30_000,
      });
      for (const [profile, file] of [
        ['Web/print', 'book-web.pdf'],
        ['Typographic', 'book-latex.pdf'],
      ]) {
        const outputPath = join(context.rootDir, file);
        await stubSaveDialog(app, outputPath);
        await exportDialog.getByRole('radiogroup', { name: 'PDF profile' }).getByRole('radio', { name: profile }).click();
        await exportDialog.getByRole('button', { name: 'Export PDF', exact: true }).click();
        await expect(exportDialog.getByText(outputPath)).toBeVisible({ timeout: 400_000 });
        auditBook(outputPath);
      }
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
