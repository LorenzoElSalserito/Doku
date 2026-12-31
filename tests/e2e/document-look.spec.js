const { mkdtempSync } = require('node:fs');
const fs = require('node:fs/promises');
const { join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  hasLatexExportRuntime,
  hasWeasyExportRuntime,
  launchDokuApp,
  prepareDokuProfile,
  readSettings,
  stubSaveDialog,
} = require('./helpers/dokuApp.cjs');
const { hasPdfTools, readPdfFonts, readPdfText, readPdfWords } = require('./helpers/pdfAudit.cjs');
const { colourDistance, inkColour, parseCssColour, pixel, renderPdfPage } = require('./helpers/pageRaster.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * One look for the document: Split, Preview and the web/print PDF share
 * colours, table text and formulas read at high contrast in both themes, the
 * person can pick their colours, and formulas are drawn wherever the document
 * goes (both PDF profiles and the website), never printed as TeX source.
 */

const SAMPLE = [
  '# Titolo Aurora',
  '',
  'Paragrafo Borea con `codice` e una formula $E = mc^2$.',
  '',
  '| Kilo | Lima |',
  '| --- | --- |',
  '| Mike | $P = \\frac{L}{t}$ |',
  '| November | testo |',
  '',
  '$$',
  '\\int_0^1 x^2 \\, dx = \\frac{1}{3}',
  '$$',
  '',
  '> Citazione India con $a^2$.',
  '',
  '```',
  'Oscar = 1',
  '```',
  '',
].join('\n');

/** Text colour, background and contrast of the parts of the document. */
function readLook(page) {
  return page.evaluate(() => {
    const parse = (css) => (/rgba?\(([^)]+)\)/.exec(css) ?? [])[1]?.split(',').map(Number) ?? [0, 0, 0, 0];
    const lin = (value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
    const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const background = (start) => {
      for (let node = start; node; node = node.parentElement) {
        const colour = parse(getComputedStyle(node).backgroundColor);
        if ((colour[3] ?? 1) === 1) return colour.slice(0, 3);
      }
      return [255, 255, 255];
    };
    const parts = {
      heading: '.markdown-preview__heading--1',
      paragraph: '.markdown-preview__paragraph',
      inlineFormula: '.markdown-preview__paragraph .katex',
      blockFormula: '.markdown-preview__math-block .katex',
      tableHead: '.markdown-preview__table th',
      tableCell: '.markdown-preview__table td',
      tableFormula: '.markdown-preview__table td .katex',
      quote: '.markdown-preview__quote p',
      quoteFormula: '.markdown-preview__quote .katex',
      code: '.markdown-preview__code',
      inlineCode: '.markdown-preview__inline-code',
    };
    return Object.fromEntries(
      Object.entries(parts).map(([name, selector]) => {
        const node = document.querySelector(selector);
        const ink = parse(getComputedStyle(node).color).slice(0, 3);
        const paper = background(node);
        const [high, low] = [lum(ink), lum(paper)].sort((a, b) => b - a);
        return [name, { ink: ink.join(), paper: paper.join(), contrast: (high + 0.05) / (low + 0.05) }];
      }),
    );
  });
}

/** Every text of the first quote that does not reach 4.5:1 on what is behind it. */
function readQuote(page) {
  return page.evaluate(() => {
    const parse = (css) => (/rgba?\(([^)]+)\)/.exec(css) ?? [])[1]?.split(',').map(Number) ?? [0, 0, 0, 0];
    const lin = (value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
    const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const quote = document.querySelector('.markdown-preview__quote');
    const walker = document.createTreeWalker(quote, NodeFilter.SHOW_TEXT);
    const low = [];
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      if (!text.data.trim() || text.parentElement.closest('.katex-mathml, svg')) continue;
      let paper = [255, 255, 255];
      for (let node = text.parentElement; node; node = node.parentElement) {
        const colour = parse(getComputedStyle(node).backgroundColor);
        if ((colour[3] ?? 1) !== 1) continue;
        paper = colour;
        break;
      }
      const [high, dark] = [lum(parse(getComputedStyle(text.parentElement).color)), lum(paper)].sort((a, b) => b - a);
      const contrast = (high + 0.05) / (dark + 0.05);
      if (contrast < 4.5) low.push(`${text.data.trim()}: ${contrast.toFixed(2)}`);
    }
    return low;
  });
}

const HIGH_CONTRAST = ['inlineFormula', 'blockFormula', 'tableHead', 'tableCell', 'tableFormula', 'quoteFormula'];

function expectReadable(look, where) {
  for (const [name, part] of Object.entries(look)) {
    expect(part.contrast, `${name}, ${where}`).toBeGreaterThanOrEqual(HIGH_CONTRAST.includes(name) ? 10 : 4.5);
  }
}

async function exportPdf(page, profile) {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const profiles = page.getByRole('radiogroup', { name: 'PDF profile' });
  await profiles.waitFor();
  await profiles.getByRole('radio', { name: profile }).click();
  await page.getByRole('button', { name: 'Export PDF', exact: true }).click();
  await expect(page.getByText('Export completed')).toBeVisible({ timeout: 120_000 });
}

test.describe('document look', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  for (const theme of ['light', 'dark']) {
    test(`tables and formulas read at high contrast, the same in Split and Preview (${theme})`, async () => {
      await prepareDokuProfile(context, { workspaceViewMode: 'split', theme });
      const run = await launchDokuApp(context, await createMarkdownFile(context, 'aspetto.md', SAMPLE));
      try {
        const { page } = run;
        await page.locator('.markdown-preview__table').waitFor();
        const split = await readLook(page);
        expectReadable(split, 'Split');

        await page.getByRole('radio', { name: 'Preview' }).click();
        const zoomBar = page.getByRole('group', { name: 'Preview zoom' });
        await zoomBar.waitFor();
        const preview = await readLook(page);
        expectReadable(preview, 'Preview');
        for (const name of Object.keys(split)) expect(preview[name].ink, name).toBe(split[name].ink);
        for (const name of ['tableHead', 'quote', 'code', 'inlineCode']) {
          expect(preview[name].paper, name).toBe(split[name].paper);
        }

        await zoomBar.getByRole('button', { name: /(Invert|Restore) preview colours/ }).click();
        expectReadable(await readLook(page), 'Preview with inverted colours');
      } finally {
        await closeDokuApp(run.app);
      }
    });
  }

  test('the colours picked for tables and formulas reach the preview, the settings and the PDF', async () => {
    test.skip(!hasWeasyExportRuntime() || !hasPdfTools(), 'WeasyPrint runtime or poppler-utils is not installed.');
    test.setTimeout(120_000);
    await prepareDokuProfile(context, { workspaceViewMode: 'preview', theme: 'light', workspaceQuickActionsVisible: true });
    const outputPath = join(context.rootDir, 'colori.pdf');
    const run = await launchDokuApp(context, await createMarkdownFile(context, 'colori.md', SAMPLE));
    try {
      const { page } = run;
      await page.locator('.markdown-preview__table').waitFor();
      await page.getByRole('button', { name: 'Colors' }).click();
      const picker = page.getByRole('dialog', { name: 'Content colors' });
      await picker.getByLabel('Table header').fill('#103a5c');
      await picker.getByLabel('Table text').fill('#0b3d2e');
      await picker.getByLabel('Formulas').fill('#7a1fa2');
      await page.keyboard.press('Escape');

      await expect.poll(async () => (await readLook(page)).tableHead.paper).toBe('16,58,92');
      const look = await readLook(page);
      expect(look.tableCell.ink).toBe('11,61,46');
      expect(look.inlineFormula.ink).toBe('122,31,162');
      // The dark header picked by the person gets a light ink by itself.
      expect(look.tableHead.contrast).toBeGreaterThanOrEqual(4.5);
      await expect
        .poll(async () => (await readSettings(context)).contentColors)
        .toMatchObject({ tableHeader: '#103A5C', tableText: '#0B3D2E', math: '#7A1FA2' });

      await stubSaveDialog(run.app, outputPath);
      await exportPdf(page, 'Web/print');
      const raster = renderPdfPage(outputPath, mkdtempSync(join(context.rootDir, 'raster-')));
      const head = readPdfWords(outputPath).find((word) => word.text === 'Kilo');
      const scale = 96 / 72;
      const fill = pixel(raster, head.xMax * scale + 12, ((head.yMin + head.yMax) / 2) * scale);
      expect(colourDistance(fill, parseCssColour('rgb(16, 58, 92)')), `table header ${fill}`).toBeLessThanOrEqual(6);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('everything in a quote reads on the colour picked for it, on screen and in the PDF', async () => {
    test.skip(!hasWeasyExportRuntime() || !hasPdfTools(), 'WeasyPrint runtime or poppler-utils is not installed.');
    test.setTimeout(150_000);
    const quote = [
      '> ## Papa titolo',
      '>',
      '> Quebec testo con [Romeo](https://example.org) e $a^2$.',
      '>',
      '> - Sierra voce',
      '>   - Tango voce',
      '> - [x] Uniform fatto',
      '> - [ ] Zulu aperto #etichetta',
      '>',
      '> | Victor | [Whisky](https://example.org) |',
      '> | --- | --- |',
      '> | Xray | [Yankee](https://example.org) $b$ |',
      '',
    ].join('\n');
    const outputPath = join(context.rootDir, 'citazione.pdf');
    for (const [theme, picked, link] of [['light', '#103A5C', '#0070A4'], ['dark', '#F2D98B', '#66CFFF']]) {
      const colours = { link, heading: '#0B3D2E', tableText: '#5F1F1F', math: '#7A1FA2', quote: picked };
      await prepareDokuProfile(context, { workspaceViewMode: 'split', theme, contentColors: colours });
      const run = await launchDokuApp(context, await createMarkdownFile(context, `citazione-${theme}.md`, quote));
      try {
        const { page } = run;
        await page.locator('.markdown-preview__quote .markdown-preview__table').waitFor();
        for (const view of ['Split', 'Preview']) {
          if (view === 'Preview') await page.getByRole('radio', { name: 'Preview' }).click();
          expect(await readQuote(page), `${theme}, ${view}`).toEqual([]);
        }
        if (theme === 'dark') continue;

        await stubSaveDialog(run.app, outputPath);
        await exportPdf(page, 'Web/print');
        const raster = renderPdfPage(outputPath, mkdtempSync(join(context.rootDir, 'raster-')), 1, 192);
        const words = readPdfWords(outputPath);
        const scale = 192 / 72;
        for (const name of ['Papa', 'Quebec', 'Romeo', 'Sierra', 'Tango', 'Uniform', 'Zulu', 'Xray', 'Yankee']) {
          const word = words.find((item) => item.text === name);
          let brightest = 0;
          for (let y = Math.ceil(word.yMin * scale); y < word.yMax * scale; y += 1) {
            for (let x = Math.ceil(word.xMin * scale); x < word.xMax * scale; x += 1) brightest = Math.max(brightest, Math.min(...pixel(raster, x, y)));
          }
          // White ink on the dark blue that was picked.
          expect(brightest, name).toBeGreaterThanOrEqual(225);
        }
        // The header of the table keeps its light background, so its dark ink.
        const head = words.find((item) => item.text === 'Victor');
        const box = { left: head.xMin * scale, right: head.xMax * scale, top: head.yMin * scale, bottom: head.yMax * scale };
        expect(Math.max(...inkColour(raster, box))).toBeLessThanOrEqual(80);
      } finally {
        await closeDokuApp(run.app);
      }
    }
  });

  test('the formula commands of the quick actions bar write formulas that are drawn', async () => {
    await prepareDokuProfile(context, { workspaceViewMode: 'split', workspaceQuickActionsVisible: true });
    const run = await launchDokuApp(context, await createMarkdownFile(context, 'comandi.md', '# Comandi\n\n'));
    try {
      const { page } = run;
      const preview = page.locator('.markdown-preview');
      await page.locator('.monaco-editor .view-line').first().click();
      await page.keyboard.press('Control+End');

      await page.getByRole('button', { name: 'Inline formula' }).click();
      await expect(preview.locator('.markdown-preview__math--inline .katex')).toHaveCount(1);
      await expect(preview.locator('.katex-mathml annotation')).toHaveText('E = mc^2');

      await page.keyboard.press('Control+End');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await page.getByRole('button', { name: 'Formula block' }).click();
      await expect(preview.locator('.markdown-preview__math-block annotation')).toHaveText('\\frac{a}{b}');
      // The formula is selected: typing replaces it.
      await page.keyboard.type('x^2');
      await expect(preview.locator('.markdown-preview__math-block annotation')).toHaveText('x^2');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('the / menu of a note offers the same formula commands', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'split',
      features: { vault: true, links: true, outline: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await vault.write('Fisica.md', '# Fisica\n\n');
    const run = await launchDokuApp(context, vault.notePath('Fisica.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const suggestions = page.locator('.suggest-widget .monaco-list-row');
      const formulas = page.locator('.markdown-preview annotation');
      await page.locator('.monaco-editor .view-line').first().click();
      await page.keyboard.press('Control+End');
      await page.keyboard.type('/inline-f');
      await expect(suggestions.first()).toContainText('Inline formula');
      await page.keyboard.press('Enter');
      await page.keyboard.type('F = ma');
      await expect(formulas).toHaveText(['F = ma']);

      await page.keyboard.press('Control+End');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await page.keyboard.type('/formula-b');
      await expect(suggestions.first()).toContainText('Formula block');
      await page.keyboard.press('Enter');
      await page.keyboard.type('x^2');
      await expect(formulas).toHaveText(['F = ma', 'x^2']);
      await expect(page.locator('.markdown-preview__math-block')).toHaveCount(1);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('the web/print PDF draws the formulas where the preview has them', async () => {
    test.skip(!hasWeasyExportRuntime() || !hasPdfTools(), 'WeasyPrint runtime or poppler-utils is not installed.');
    test.setTimeout(120_000);
    await prepareDokuProfile(context, { workspaceViewMode: 'preview', theme: 'light' });
    const outputPath = join(context.rootDir, 'formule.pdf');
    const run = await launchDokuApp(context, await createMarkdownFile(context, 'formule.md', SAMPLE));
    try {
      await stubSaveDialog(run.app, outputPath);
      await run.page.locator('.markdown-preview__table').waitFor();
      const inPreview = await run.page.evaluate(() => {
        const sheet = document.querySelector('.markdown-preview').getBoundingClientRect();
        const code = document.querySelector('.markdown-preview__code').getBoundingClientRect();
        const title = document.querySelector('.markdown-preview__heading--1').getBoundingClientRect();
        return { width: sheet.width, codeAfterTitle: code.top - title.top };
      });
      await exportPdf(run.page, 'Web/print');

      const text = readPdfText(outputPath);
      expect(text).not.toMatch(/\\frac|\\int|\$/);
      expect(readPdfFonts(outputPath).join(' ')).toMatch(/KaTeX_Math/);

      // The formulas take the room they take in the preview: what follows them sits at the same height.
      const words = readPdfWords(outputPath);
      const at = (marker) => words.find((word) => word.text === marker);
      const codeAfterTitle = (at('Oscar').yMin - at('Aurora').yMin) * (96 / 72);
      expect(Math.abs(codeAfterTitle - inPreview.codeAfterTitle)).toBeLessThanOrEqual(24);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a formula LaTeX cannot read prints as written and does not stop the typographic PDF', async () => {
    test.skip(!hasLatexExportRuntime() || !hasPdfTools(), 'Pandoc/LuaLaTeX runtime or poppler-utils is not installed.');
    test.setTimeout(180_000);
    await prepareDokuProfile(context, { workspaceViewMode: 'preview' });
    const outputPath = join(context.rootDir, 'tipografico.pdf');
    const source = [
      '# Chimica',
      '',
      'Acqua $\\ce{H2O}$, insieme $x \\in \\R$ e formula $\\frac{a}{b}$.',
      '',
      '$$',
      '\\begin{align}',
      'a &= b + c \\\\',
      'd &= e',
      '\\end{align}',
      '$$',
      '',
      'Paragrafo Zefiro finale.',
      '',
    ].join('\n');
    const run = await launchDokuApp(context, await createMarkdownFile(context, 'chimica.md', source));
    try {
      await stubSaveDialog(run.app, outputPath);
      await exportPdf(run.page, 'Typographic');
      const text = readPdfText(outputPath);
      expect(text).toContain('\\ce{H2O}');
      expect(text).toContain('Zefiro');
      expect(text).not.toMatch(/\\frac|\\R|\\begin/);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a document that does not start with a title exports in both profiles', async () => {
    test.skip(!hasWeasyExportRuntime() || !hasLatexExportRuntime() || !hasPdfTools(), 'The export runtime or poppler-utils is not installed.');
    test.setTimeout(150_000);
    await prepareDokuProfile(context, { workspaceViewMode: 'preview', theme: 'light' });
    const run = await launchDokuApp(context, await createMarkdownFile(context, 'senza-titolo.md', 'Primo capoverso Alfa.\n\n## Sezione Bravo\n'));
    try {
      await run.page.locator('.markdown-preview__paragraph').waitFor();
      for (const profile of ['Web/print', 'Typographic']) {
        const outputPath = join(context.rootDir, `senza-titolo-${profile.length}.pdf`);
        await stubSaveDialog(run.app, outputPath);
        await exportPdf(run.page, profile);
        expect(readPdfText(outputPath).trim()).toMatch(/^Primo capoverso Alfa\.\s+Sezione Bravo/);
        await run.page.getByRole('dialog', { name: 'Export PDF' }).getByRole('button', { name: 'Close' }).last().click();
      }
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('the website draws the formulas with no stylesheet or font of its own to carry', async () => {
    test.skip(!hasWeasyExportRuntime(), 'Pandoc is not installed.');
    test.setTimeout(120_000);
    const vault = await prepareLinksVault(context, {
      features: { vault: true, links: true, import: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await vault.write('Formule.md', SAMPLE);
    const site = join(context.rootDir, 'sito');
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { app, page } = run;
      await waitForIndex(page);
      await page.keyboard.press('Control+K');
      const palette = page.getByRole('dialog', { name: 'Command palette' });
      await palette.getByRole('combobox').fill('export the vault');
      await expect(palette.getByRole('option', { selected: true })).toContainText('Export the vault…');
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'Export the vault' });
      await app.evaluate(async ({ dialog: native }, target) => {
        native.showOpenDialog = async () => ({ canceled: false, filePaths: [target] });
      }, site);
      await dialog.getByRole('button', { name: 'Choose folder…' }).click();
      await dialog.getByRole('button', { name: 'Export' }).click();
      await expect(dialog.getByRole('status')).toContainText('Website ready', { timeout: 60_000 });
      const html = await fs.readFile(join(site, 'Formule.html'), 'utf8');
      expect(html.match(/<math/g)).toHaveLength(4);
      expect(html).toContain('<mfrac>');
      expect(html).not.toContain('doku-math"');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
