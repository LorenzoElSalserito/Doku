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
const { hasPdfTools, readPdfImages, readPdfText } = require('./helpers/pdfAudit.cjs');
const { png } = require('./helpers/pngFixture.cjs');

/**
 * A picture the PDF cannot print never stops the export: a missing file and
 * an SVG (which the typographic profile cannot place) leave their words in
 * the PDF, and the pictures that can be printed still are, in both profiles.
 */

const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="#2a6"/></svg>\n';

const PROFILES = [
  { tab: 'Web/print', file: 'odd-web.pdf' },
  { tab: 'Typographic', file: 'odd-latex.pdf' },
];

test.describe('PDF of a note with pictures it cannot print', () => {
  let context;

  test.skip(!hasPdfTools(), 'poppler-utils is required to audit the PDF.');
  test.skip(
    !hasLatexExportRuntime() || !hasWeasyExportRuntime(),
    'The PDF runtimes are not installed.',
  );

  test.beforeEach(() => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('exports anyway, in both profiles', async () => {
    test.setTimeout(600_000);
    const vault = await prepareLinksVault(context, {
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await fs.mkdir(join(vault.vaultDir, 'Atlas', 'img'), { recursive: true });
    await fs.mkdir(join(vault.vaultDir, 'Logos'), { recursive: true });
    await fs.writeFile(join(vault.vaultDir, 'Atlas', 'img', 'map.png'), png(40, 30, [200, 40, 40]));
    await fs.writeFile(join(vault.vaultDir, 'Logos', 'logo.svg'), SVG);
    await vault.write(
      'Atlas/Plan.md',
      '# Plan\n\nMARK_START\n\n![The old map](img/old.png)\n\n![[logo.svg|Our logo]]\n\n![The map](img/map.png)\n\nMARK_END\n',
    );
    const run = await launchDokuApp(context, vault.notePath('Atlas/Plan.md'));
    try {
      const { app, page } = run;
      await waitForIndex(page);
      for (const profile of PROFILES) {
        const outputPath = join(context.rootDir, profile.file);
        await stubSaveDialog(app, outputPath);
        await page.getByRole('button', { name: 'Export' }).click();
        const profiles = page.getByRole('radiogroup', { name: 'PDF profile' });
        await profiles.getByRole('radio', { name: profile.tab }).click();
        await page.getByRole('button', { name: 'Export PDF', exact: true }).click();
        await expect(page.getByText('Export completed')).toBeVisible({ timeout: 300_000 });
        await page.keyboard.press('Escape');

        const sizes = readPdfImages(outputPath).map((image) => `${image.width}x${image.height}`);
        expect(sizes, profile.tab).toContain('40x30');
        const text = readPdfText(outputPath);
        expect(text, profile.tab).toContain('MARK_START');
        expect(text, profile.tab).toContain('MARK_END');
        // The typographic profile cannot draw them: it prints their words instead.
        if (profile.tab === 'Typographic') {
          expect(text).toContain('The old map');
          expect(text).toContain('Our logo');
        }
      }
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
