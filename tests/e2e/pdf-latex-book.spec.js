const { spawnSync } = require('node:child_process');
const { join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  hasLatexExportRuntime,
  launchDokuApp,
  prepareDokuProfile,
  stubSaveDialog,
} = require('./helpers/dokuApp.cjs');
const { PT_PER_MM, hasPdfTools, readPdfPageCount, readPdfWords, textBandForPage } = require('./helpers/pdfAudit.cjs');
const { inkColour, pixel, renderPdfPage } = require('./helpers/pageRaster.cjs');

/**
 * The typographic (LuaLaTeX) PDF is a book, not a copy of the preview:
 * justified and hyphenated text, indented paragraphs, running heads and
 * folios on the outer edge, quotations set narrower and smaller, no tinted
 * cards or accent colours anywhere, every font embedded.
 */

const SENTENCE =
  'Internationalization characteristically accompanies uncompromising telecommunications ' +
  'infrastructure, notwithstanding extraordinarily comprehensive representations of ' +
  'interdisciplinary responsibilities and incomprehensibly sophisticated considerations. ';

const SAMPLE = `# Bookproof Title

JUSTIFYSTART ${SENTENCE.repeat(5)}

INDENTMARK ${SENTENCE.repeat(3)}

> QUOTEMARK A quotation in a book is set narrower and one size smaller, with no box, bar or tint around it.

Linked [LINKMARK](https://example.com) text continues the paragraph after the quotation.

\`\`\`
CODEMARK = 1
\`\`\`

${`${SENTENCE.repeat(4)}\n\n`.repeat(4)}
## Recto Heading

${`${SENTENCE.repeat(4)}\n\n`.repeat(6)}`;

const PX_PER_PT = 96 / 72;
const TOP_MARGIN_PT = 25 * PT_PER_MM;
const BOTTOM_MARGIN_PT = 25 * PT_PER_MM;
const A4_HEIGHT_PT = 841.89;

async function exportLatexPdf(page) {
  await page.getByRole('button', { name: 'Export' }).click();
  const profiles = page.getByRole('radiogroup', { name: 'PDF profile' });
  await profiles.waitFor({ state: 'visible' });
  await profiles.getByRole('radio', { name: 'Typographic' }).click();
  await page.getByRole('button', { name: 'Export PDF', exact: true }).click();
  await expect(page.getByText('Export completed')).toBeVisible({ timeout: 180_000 });
}

/** Text lines of one page: words grouped by baseline, left to right. */
function linesOf(words, pageNumber) {
  const lines = [];
  for (const word of words.filter((entry) => entry.page === pageNumber).sort((a, b) => a.yMax - b.yMax)) {
    const line = lines.find((candidate) => Math.abs(candidate.yMax - word.yMax) < 2);
    if (line) line.words.push(word);
    else lines.push({ yMax: word.yMax, words: [word] });
  }
  for (const line of lines) line.words.sort((a, b) => a.xMin - b.xMin);
  return lines;
}

const first = (words, text) => words.find((word) => word.text.startsWith(text));
const chroma = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);

test.describe('typographic PDF is a book', () => {
  let context;

  test.skip(!hasLatexExportRuntime(), 'Pandoc/LuaLaTeX runtime is not installed.');
  test.skip(!hasPdfTools(), 'poppler-utils is required to audit the PDF.');

  test.beforeEach(async () => {
    context = createDokuE2EContext();
    await prepareDokuProfile(context, { workspaceViewMode: 'preview' });
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('justified, hyphenated, running heads, no colour, fonts embedded', async () => {
    test.setTimeout(300_000);
    const documentPath = await createMarkdownFile(context, 'book.md', SAMPLE);
    const outputPath = join(context.rootDir, 'book.pdf');
    const run = await launchDokuApp(context, documentPath);

    try {
      await run.page.getByRole('group', { name: 'Preview zoom' }).waitFor({ state: 'visible' });
      await stubSaveDialog(run.app, outputPath);
      await exportLatexPdf(run.page);
    } finally {
      await closeDokuApp(run.app);
    }

    const words = readPdfWords(outputPath);
    expect(readPdfPageCount(outputPath)).toBeGreaterThanOrEqual(3);
    const band = textBandForPage(1);

    // Justified: every line of the first paragraph but its last ends on the
    // right edge of the text band (optical margin alignment may hang a
    // hyphen or comma up to ~2.5pt past it).
    const start = first(words, 'JUSTIFYSTART');
    const next = first(words, 'INDENTMARK');
    const paragraph = linesOf(words, 1)
      .filter((line) => line.yMax >= start.yMax - 1 && line.yMax < next.yMax - 1)
      .slice(0, -1);
    expect(paragraph.length).toBeGreaterThanOrEqual(4);
    for (const line of paragraph) {
      const right = line.words[line.words.length - 1].xMax;
      expect(Math.abs(right - band.right), `line at ${line.yMax.toFixed(0)}pt ends at ${right}`).toBeLessThan(3.5);
    }

    // Hyphenated: long words break at the line end somewhere in the text.
    const lineEnds = [1, 2, 3].flatMap((pageNumber) =>
      linesOf(words, pageNumber).map((line) => line.words[line.words.length - 1].text),
    );
    expect(lineEnds.some((text) => /[a-z]-$/.test(text))).toBe(true);

    // First paragraph after a heading flush left, the next one indented.
    expect(Math.abs(start.xMin - band.left)).toBeLessThan(2);
    expect(first(words, 'INDENTMARK').xMin - band.left).toBeGreaterThan(10);

    // Quotation: narrower and smaller than the body.
    const quote = first(words, 'QUOTEMARK');
    expect(quote.xMin - band.left).toBeGreaterThan(12);
    expect(quote.yMax - quote.yMin).toBeLessThan(start.yMax - start.yMin);

    // Running heads above the text band: the title on the verso (page 2),
    // the current section on the recto (page 3). Folios on the outer edge.
    const head = (pageNumber) =>
      words
        .filter((word) => word.page === pageNumber && word.yMax < TOP_MARGIN_PT)
        .map((word) => word.text)
        .join(' ');
    expect(head(2)).toMatch(/Bookproof|book/);
    expect(head(3)).toContain('Recto');
    const folio = (pageNumber) =>
      words.find(
        (word) =>
          word.page === pageNumber && word.yMin > A4_HEIGHT_PT - BOTTOM_MARGIN_PT && word.text === String(pageNumber),
      );
    expect(Math.abs(folio(2).xMin - textBandForPage(2).left)).toBeLessThan(2);
    expect(Math.abs(folio(3).xMax - textBandForPage(3).right)).toBeLessThan(2);

    // No colour anywhere: ink and paper only. The quote and code have no
    // tinted card: the paper right of their (short) lines is white.
    const raster = renderPdfPage(outputPath, context.rootDir, 1);
    let coloured = 0;
    for (let y = 0; y < raster.height; y += 2) {
      for (let x = 0; x < raster.width; x += 2) {
        if (chroma(pixel(raster, x, y)) > 24) coloured += 1;
      }
    }
    expect(coloured).toBe(0);
    for (const marker of [quote, first(words, 'CODEMARK')]) {
      const paper = pixel(raster, (band.right - 6) * PX_PER_PT, ((marker.yMin + marker.yMax) / 2) * PX_PER_PT);
      expect(Math.min(...paper), `${marker.text} sits on bare paper`).toBeGreaterThanOrEqual(250);
    }
    const link = first(words, 'LINKMARK');
    const linkInk = inkColour(raster, {
      left: link.xMin * PX_PER_PT,
      right: link.xMax * PX_PER_PT,
      top: link.yMin * PX_PER_PT,
      bottom: link.yMax * PX_PER_PT,
    });
    expect(Math.max(...linkInk), 'links are set in ink').toBeLessThan(90);

    // Every font is embedded.
    const fonts = spawnSync('pdffonts', [outputPath], { encoding: 'utf-8' })
      .stdout.split('\n')
      .slice(2)
      .filter(Boolean);
    expect(fonts.length).toBeGreaterThan(0);
    for (const line of fonts) expect(line, line).toMatch(/\byes\s+(yes|no)\s+(yes|no)\s+\d+\s+\d+\s*$/);
  });
});
