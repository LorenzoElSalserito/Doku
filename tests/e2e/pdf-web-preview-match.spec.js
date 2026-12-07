const { expect, test } = require('@playwright/test');
const { mkdtempSync } = require('node:fs');
const { join } = require('node:path');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  hasWeasyExportRuntime,
  launchDokuApp,
  prepareDokuProfile,
  stubSaveDialog,
} = require('./helpers/dokuApp.cjs');
const { hasPdfTools, readPdfFonts, readPdfWords } = require('./helpers/pdfAudit.cjs');
const {
  colourDistance,
  inkColour,
  parseCssColour,
  pixel,
  renderPdfPage,
} = require('./helpers/pageRaster.cjs');

/**
 * The web/print PDF is the preview page on paper (owner request,
 * 2026-12-07): same positions, colours, rounded corners and emphasis. The
 * A4 preview page is 794 CSS px wide, the PDF page rendered at 96 dpi too,
 * so both are compared pixel for pixel. Every block starts with a unique
 * word that locates it in both.
 */

const SAMPLE = `# Titolo Aurora

Paragrafo Borea con **grassetto**, *Corsivo* e un [Collegamento](https://example.com) e del \`Codice\` in riga.

## Sezione Cirro

- Voce Delta
- Voce Echo con una frase un po' più lunga
  - Voce Foxtrot annidata

Compiti Quebec da chiudere:

- [ ] Compito Golf
- [x] Compito Hotel

> Citazione India di qualche riga: la carta e l'inchiostro guidano il ritmo della lettura.

### Tabella Juliett

| Kilo | Lima |
|---|---|
| Mike | November |

\`\`\`
Oscar = 1
\`\`\`

---

Paragrafo Papa finale.
`;

const MARKERS = [
  'Aurora',
  'Borea',
  'Cirro',
  'Delta',
  'Echo',
  'Foxtrot',
  'Quebec',
  'Golf',
  'Hotel',
  'India',
  'Juliett',
  'Kilo',
  'Mike',
  'Oscar',
  'Papa',
];

const PX_PER_PT = 96 / 72;
/** Allowed drift of a block, in CSS px, relative to the title. */
const POSITION_TOLERANCE = 4;
/** Allowed colour difference per channel (antialiasing, colour rounding). */
const FILL_TOLERANCE = 6;
const INK_TOLERANCE = 40;

async function exportWebPdf(page) {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const profiles = page.getByRole('radiogroup', { name: 'PDF profile' });
  await profiles.waitFor({ state: 'visible' });
  await profiles.getByRole('radio', { name: 'Web/print' }).click();
  await page.getByRole('button', { name: 'Export PDF', exact: true }).click();
  await expect(page.getByText('Export completed')).toBeVisible({ timeout: 180_000 });
  await page.keyboard.press('Escape');
}

/** Boxes of the marker words and the styles to compare, in page px. */
async function readPreview(page) {
  return page.evaluate((markers) => {
    const sheet = document.querySelector('.markdown-preview');
    const origin = sheet.getBoundingClientRect();
    const box = (rect) => ({
      left: rect.left - origin.left,
      top: rect.top - origin.top,
      right: rect.right - origin.left,
      bottom: rect.bottom - origin.top,
    });
    const words = {};
    const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const marker of markers) {
        const at = node.data.indexOf(marker);
        if (at < 0 || words[marker]) continue;
        const range = document.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + marker.length);
        words[marker] = box(range.getBoundingClientRect());
      }
    }
    const element = (selector) => sheet.querySelector(selector);
    const style = (selector) => getComputedStyle(element(selector));
    return {
      width: origin.width,
      words,
      quote: { box: box(element('.markdown-preview__quote').getBoundingClientRect()), style: {
        background: style('.markdown-preview__quote').backgroundColor,
        border: style('.markdown-preview__quote').borderLeftColor,
        borderWidth: parseFloat(style('.markdown-preview__quote').borderLeftWidth),
      } },
      code: { box: box(element('.markdown-preview__code').getBoundingClientRect()), style: {
        background: style('.markdown-preview__code').backgroundColor,
        radius: parseFloat(style('.markdown-preview__code').borderTopLeftRadius),
      } },
      inlineCode: { box: box(element('.markdown-preview__inline-code').getBoundingClientRect()), style: {
        background: style('.markdown-preview__inline-code').backgroundColor,
      } },
      tableHead: { box: box(element('.markdown-preview__table th').getBoundingClientRect()), style: {
        background: style('.markdown-preview__table th').backgroundColor,
      } },
      ink: {
        heading: style('.markdown-preview__heading--1').color,
        body: style('.markdown-preview__paragraph').color,
        link: style('.markdown-preview__link').color,
      },
      emphasis: (() => {
        const em = element('.markdown-preview__paragraph em');
        return {
          italic: getComputedStyle(em).fontStyle === 'italic',
          width: em.getBoundingClientRect().width,
          // The bundled true italic is loaded, not a slanted roman.
          face: document.fonts.check(`italic 16px ${getComputedStyle(em).fontFamily}`),
        };
      })(),
    };
  }, MARKERS);
}

function pdfWordBox(words, marker) {
  const word = words.find((entry) => entry.page === 1 && entry.text.replace(/[.,:;]$/, '') === marker);
  if (!word) return null;
  return {
    left: word.xMin * PX_PER_PT,
    top: word.yMin * PX_PER_PT,
    right: word.xMax * PX_PER_PT,
    bottom: word.yMax * PX_PER_PT,
  };
}

const shift = (box, dx, dy) => ({
  left: box.left + dx,
  right: box.right + dx,
  top: box.top + dy,
  bottom: box.bottom + dy,
});

test.describe('web/print PDF matches the preview page', () => {
  let context;

  test.skip(!hasWeasyExportRuntime(), 'WeasyPrint runtime or Pandoc is not installed.');
  test.skip(!hasPdfTools(), 'poppler-utils is required to audit the PDF.');

  test.beforeEach(async () => {
    context = createDokuE2EContext();
    await prepareDokuProfile(context, { workspaceViewMode: 'preview', theme: 'light' });
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('blocks, colours, corners and emphasis are the preview on paper', async () => {
    test.setTimeout(180_000);
    const documentPath = await createMarkdownFile(context, 'match.md', SAMPLE);
    const outputPath = join(context.rootDir, 'match.pdf');
    const run = await launchDokuApp(context, documentPath);

    try {
      const { page } = run;
      await page.getByRole('group', { name: 'Preview zoom' }).waitFor({ state: 'visible' });
      const preview = await readPreview(page);
      expect(preview.width).toBeCloseTo(794, 0);
      for (const marker of MARKERS) expect(preview.words[marker], marker).toBeTruthy();

      await stubSaveDialog(run.app, outputPath);
      await exportWebPdf(page);

      const words = readPdfWords(outputPath);
      const raster = renderPdfPage(outputPath, mkdtempSync(join(context.rootDir, 'raster-')));
      expect(raster.width).toBeCloseTo(794, -1);

      // Positions: every block where the preview puts it (relative to the title).
      const title = pdfWordBox(words, 'Aurora');
      expect(title, 'title in the PDF').toBeTruthy();
      const origin = preview.words.Aurora;
      expect(Math.abs(title.left - origin.left), 'title x').toBeLessThanOrEqual(POSITION_TOLERANCE);
      expect(Math.abs(title.top - origin.top), 'title y').toBeLessThanOrEqual(POSITION_TOLERANCE * 2);
      const drift = {};
      for (const marker of MARKERS.slice(1)) {
        const inPdf = pdfWordBox(words, marker);
        expect(inPdf, `${marker} in the PDF`).toBeTruthy();
        const inPreview = preview.words[marker];
        drift[marker] = {
          x: Math.round(inPdf.left - title.left - (inPreview.left - origin.left)),
          y: Math.round(inPdf.top - title.top - (inPreview.top - origin.top)),
        };
      }
      const outOfPlace = Object.entries(drift).filter(
        ([, { x, y }]) => Math.abs(x) > POSITION_TOLERANCE || Math.abs(y) > POSITION_TOLERANCE,
      );
      expect(outOfPlace, JSON.stringify(drift)).toEqual([]);

      // Where the PDF placed the preview's boxes: shift them by the drift of the
      // first word inside, so a colour check never misses by a few pixels.
      const offsetOf = (marker) => {
        const inPdf = pdfWordBox(words, marker);
        return { dx: inPdf.left - preview.words[marker].left, dy: inPdf.top - preview.words[marker].top };
      };
      const expectFill = (label, actual, cssColour) => {
        const expected = parseCssColour(cssColour);
        expect(colourDistance(actual, expected), `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(
          FILL_TOLERANCE,
        );
      };

      // Quote: tinted card with the accent bar.
      const quoteOffset = offsetOf('India');
      const quote = shift(preview.quote.box, quoteOffset.dx, quoteOffset.dy);
      const quoteMiddle = (quote.top + quote.bottom) / 2;
      expectFill('quote background', pixel(raster, quote.right - 6, quoteMiddle), preview.quote.style.background);
      expectFill(
        'quote bar',
        pixel(raster, quote.left + preview.quote.style.borderWidth / 2, quoteMiddle),
        preview.quote.style.border,
      );

      // Code block: shade and rounded corners.
      const codeOffset = offsetOf('Oscar');
      const code = shift(preview.code.box, codeOffset.dx, codeOffset.dy);
      expectFill('code background', pixel(raster, code.right - 8, (code.top + code.bottom) / 2), preview.code.style.background);
      expect(preview.code.style.radius).toBeGreaterThan(4);
      expectFill('code corner (rounded)', pixel(raster, code.left + 1, code.top + 1), 'rgb(255, 255, 255)');
      expectFill(
        'code edge past the radius',
        pixel(raster, code.left + preview.code.style.radius + 3, code.top + 3),
        preview.code.style.background,
      );

      // Table header row shade and inline code pill.
      const headOffset = offsetOf('Kilo');
      const head = shift(preview.tableHead.box, headOffset.dx, headOffset.dy);
      expectFill('table head', pixel(raster, head.right - 4, head.top + 3), preview.tableHead.style.background);
      const pillOffset = offsetOf('Borea');
      const pill = shift(preview.inlineCode.box, pillOffset.dx, pillOffset.dy);
      const codeWord = pdfWordBox(words, 'Codice');
      expectFill('inline code', pixel(raster, codeWord.right + 2, (codeWord.top + codeWord.bottom) / 2), preview.inlineCode.style.background);
      expect(pill.right).toBeGreaterThan(pill.left);

      // Ink: headings, body and links in the preview's colours.
      const inkOf = (marker) => inkColour(raster, pdfWordBox(words, marker));
      for (const [label, marker, css] of [
        ['heading ink', 'Aurora', preview.ink.heading],
        ['body ink', 'Borea', preview.ink.body],
        ['link ink', 'Collegamento', preview.ink.link],
      ]) {
        const expected = parseCssColour(css);
        expect(colourDistance(inkOf(marker), expected), `${label}: ${inkOf(marker)} vs ${expected}`).toBeLessThanOrEqual(
          INK_TOLERANCE,
        );
      }

      // Emphasis uses the family's true italic in both: the PDF embeds the
      // Italic face, and the word has the preview's width (a slanted roman
      // would keep the upright glyph widths).
      expect(preview.emphasis.italic).toBe(true);
      expect(preview.emphasis.face).toBe(true);
      expect(readPdfFonts(outputPath).some((name) => /Inter-Italic/.test(name))).toBe(true);
      const emphasis = pdfWordBox(words, 'Corsivo');
      expect(emphasis).toBeTruthy();
      expect(Math.abs(emphasis.right - emphasis.left - preview.emphasis.width)).toBeLessThanOrEqual(2);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
