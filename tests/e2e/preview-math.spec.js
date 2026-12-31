const { join } = require('node:path');
const fs = require('node:fs/promises');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  launchDokuApp,
  prepareDokuProfile,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Formulas: `$…$` in a line and `$$ … $$` on its own are drawn by KaTeX
 * with the fonts bundled in the app. A price stays text, a formula KaTeX
 * cannot read stays as written, a wide one scrolls inside its own box, and
 * all of them keep the full ink of the headings, also when the page is
 * inverted. On a flashcard the front draws its formulas and keeps the hard
 * line breaks of a question with its possible answers.
 */

const WIDE = Array.from({ length: 40 }, (_, index) => `x_{${index}}`).join(' + ');

const SAMPLE = [
  '# Formule',
  '',
  'Energia $E = mc^2$, prezzo $5 e $6.',
  '',
  '$$',
  '\\int_0^1 x^2 \\, dx = \\frac{1}{3}',
  '$$',
  '',
  `$$${WIDE}$$`,
  '',
  'Sbagliata: $\\frac{a$.',
  '',
].join('\n');

/** Parses "rgb(r, g, b)" / "rgba(r, g, b, a)" into a relative luminance. */
function luminance(color) {
  const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color);
  if (!match) {
    throw new Error(`Unexpected color value: ${color}`);
  }
  const [red, green, blue] = match.slice(1).map(Number);
  return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
}

async function readFormulaColors(page) {
  return page.evaluate(() => {
    const color = (selector) => window.getComputedStyle(document.querySelector(selector)).color;
    return {
      heading: color('.markdown-preview__heading--1'),
      inline: color('.markdown-preview__math--inline .katex'),
      block: color('.markdown-preview__math-block .katex'),
    };
  });
}

test.describe('formulas', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('the preview draws formulas with the bundled fonts and keeps prices and mistakes readable', async () => {
    await prepareDokuProfile(context, { workspaceViewMode: 'preview' });
    const documentPath = await createMarkdownFile(context, 'formule.md', SAMPLE);
    const run = await launchDokuApp(context, documentPath);

    try {
      const { page } = run;
      const preview = page.locator('.markdown-preview');
      await expect(preview).toBeVisible();

      const inline = preview.locator('.markdown-preview__math--inline .katex');
      await expect(inline).toHaveCount(1);
      // The source stays in the MathML that a screen reader gets.
      await expect(inline.locator('.katex-mathml annotation')).toHaveText('E = mc^2');
      await expect(preview.locator('.markdown-preview__math-block .katex-display')).toHaveCount(2);
      await expect(preview).toContainText('prezzo $5 e $6.');

      // A formula KaTeX cannot read: as written, no parser message.
      await expect(preview.locator('code.markdown-preview__math-source')).toHaveText('$\\frac{a$');
      await expect(preview.locator('.katex-error')).toHaveCount(0);

      // Fonts come with the app: loaded, and nothing asked to the network.
      const fonts = await page.evaluate(async () => {
        await document.fonts.ready;
        return {
          main: document.fonts.check('16px KaTeX_Main'),
          math: document.fonts.check('italic 16px KaTeX_Math'),
          remote: performance
            .getEntriesByType('resource')
            .map((entry) => entry.name)
            .filter((name) => /^https?:/.test(name)),
        };
      });
      expect(fonts.main).toBe(true);
      expect(fonts.math).toBe(true);
      expect(fonts.remote).toEqual([]);

      // The wide formula scrolls inside its own box; the page does not.
      const widths = await page.evaluate(() => {
        const blocks = [...document.querySelectorAll('.markdown-preview__math-block')];
        const wide = blocks[blocks.length - 1];
        const sheet = document.querySelector('.markdown-preview');
        return {
          formulaOverflow: wide.scrollWidth - wide.clientWidth,
          sheetOverflow: sheet.scrollWidth - sheet.clientWidth,
        };
      });
      expect(widths.formulaOverflow).toBeGreaterThan(0);
      expect(widths.sheetOverflow).toBeLessThanOrEqual(1);

      // Formulas are drawn in full ink, inverted page included.
      const normal = await readFormulaColors(page);
      expect(normal.inline).toBe(normal.heading);
      expect(normal.block).toBe(normal.heading);
      expect(luminance(normal.block)).toBeLessThan(0.5);

      const zoomBar = page.getByRole('group', { name: 'Preview zoom' });
      await zoomBar.getByRole('button', { name: 'Invert preview colours' }).click();
      const inverted = await readFormulaColors(page);
      expect(inverted.inline).toBe(inverted.heading);
      expect(inverted.block).toBe(inverted.heading);
      expect(luminance(inverted.block)).toBeGreaterThan(0.5);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a flashcard draws the formulas of its front and keeps the answers one under the other', async () => {
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    await fs.mkdir(join(vault.vaultDir, 'Quiz'), { recursive: true });
    await vault.write(
      'Quiz/Derivate.md',
      '- Quanto vale la derivata di $x^2$? #card\\\n  A. $x$\\\n  B. $2x$\n  - **B.** $2x$\n',
    );
    const run = await launchDokuApp(context, vault.notePath('Home.md'));

    try {
      const { page } = run;
      await waitForIndex(page);
      const section = page.getByRole('complementary', { name: 'Left panel' }).getByRole('region', { name: 'Cards' });
      await section.getByRole('button', { name: 'Review', exact: true }).click();
      const review = page.getByRole('dialog', { name: 'Flashcards' }).getByTestId('card-review');
      const front = review.locator('.card-review__front');

      await expect(front).toContainText('Quanto vale la derivata di');
      await expect(front.locator('.markdown-preview__math--inline .katex')).toHaveCount(3);
      await expect(front.locator('br')).toHaveCount(2);
      await expect(front).not.toContainText('#card');

      // The answer is hidden until asked for, then draws its formula too.
      await expect(review.locator('.katex')).toHaveCount(3);
      await page.keyboard.press('Space');
      await expect(review.locator('.katex')).toHaveCount(4);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
