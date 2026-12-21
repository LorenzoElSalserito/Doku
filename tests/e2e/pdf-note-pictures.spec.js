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
 * A note exported on its own prints the pictures its preview shows: one
 * written relative to the note's folder and one embedded by name with
 * `![[…]]`, found in another folder of the vault, in both PDF profiles.
 */

const PROFILES = [
  { tab: 'Web/print', file: 'note-web.pdf' },
  { tab: 'Typographic', file: 'note-latex.pdf' },
];

test.describe('PDF of a note with pictures', () => {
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

  test('prints relative pictures and picture embeds, in both profiles', async () => {
    test.setTimeout(600_000);
    const vault = await prepareLinksVault(context, {
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await fs.mkdir(join(vault.vaultDir, 'Atlas', 'img'), { recursive: true });
    await fs.mkdir(join(vault.vaultDir, 'Photos'), { recursive: true });
    await fs.writeFile(join(vault.vaultDir, 'Atlas', 'img', 'map.png'), png(40, 30, [200, 40, 40]));
    await fs.writeFile(join(vault.vaultDir, 'Photos', 'coast.png'), png(24, 36, [40, 90, 200]));
    await vault.write(
      'Atlas/Plan.md',
      '# Plan\n\nMARK_START\n\n![The map](img/map.png)\n\n![[coast.png]]\n\nMARK_END\n',
    );
    const run = await launchDokuApp(context, vault.notePath('Atlas/Plan.md'));
    try {
      const { app, page } = run;
      await waitForIndex(page);
      // The preview shows both pictures: the PDF must too.
      await expect(page.locator('.markdown-preview img.markdown-preview__image')).toHaveCount(2);
      for (const profile of PROFILES) {
        const outputPath = join(context.rootDir, profile.file);
        await stubSaveDialog(app, outputPath);
        await page.getByRole('button', { name: 'Export' }).click();
        const profiles = page.getByRole('radiogroup', { name: 'PDF profile' });
        await profiles.getByRole('radio', { name: profile.tab }).click();
        await page.getByRole('button', { name: 'Export PDF', exact: true }).click();
        await expect(page.getByText('Export completed')).toBeVisible({ timeout: 300_000 });
        await page.keyboard.press('Escape');

        const sizes = readPdfImages(outputPath)
          .map((image) => `${image.width}x${image.height}`)
          .sort();
        expect(sizes, profile.tab).toEqual(['24x36', '40x30']);
        const text = readPdfText(outputPath);
        expect(text).toContain('MARK_START');
        expect(text).toContain('MARK_END');
        for (const written of ['img/map.png', 'coast.png', '![['])
          expect(text, profile.tab).not.toContain(written);
      }
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
