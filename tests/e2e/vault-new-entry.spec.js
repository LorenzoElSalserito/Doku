const { promises: fs } = require('node:fs');
const { join } = require('node:path');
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

const RELEASED = ['vault', 'links', 'search', 'properties', 'outline', 'journal', 'queries', 'templates', 'graph', 'cards', 'canvas', 'pdf', 'history', 'scripts', 'import'];

/**
 * New file and New folder, in the vault panel and in the folder of a document
 * opened without a vault, ask the name in a dialog (the app has no browser
 * prompt): the folder and the note are written, and the new note opens.
 */
test.describe('new file and folder', () => {
  let context;

  test.beforeEach(() => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('asks the name, creates the entry and opens the new note', async () => {
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const panel = page.getByRole('complementary', { name: 'Left panel' });

      await panel.getByRole('button', { name: 'New folder' }).click();
      let dialog = page.getByRole('dialog', { name: 'New folder' });
      await expect(dialog.getByLabel('New folder name')).toBeFocused();
      await expect(dialog.getByRole('button', { name: 'Create' })).toBeDisabled();
      await dialog.getByLabel('New folder name').fill('Riunioni');
      await dialog.getByRole('button', { name: 'Create' }).click();
      await expect(dialog).toBeHidden();
      await expect.poll(() => fs.stat(vault.notePath('Riunioni')).then((s) => s.isDirectory())).toBe(true);
      await expect(panel.getByRole('tree').getByRole('treeitem', { name: /Riunioni/ })).toBeVisible();

      await panel.getByRole('button', { name: 'New file' }).click();
      dialog = page.getByRole('dialog', { name: 'New file' });
      await dialog.getByLabel('New Markdown file name').fill('Idee');
      await page.keyboard.press('Enter');
      await expect(dialog).toBeHidden();
      await expect.poll(() => fs.stat(vault.notePath('Idee.md')).then((s) => s.isFile())).toBe(true);
      await expect(page.getByRole('tab', { name: /Idee/ })).toHaveAttribute('aria-selected', 'true');

      // A name the vault refuses keeps the dialog open and says so.
      await panel.getByRole('button', { name: 'New file' }).click();
      dialog = page.getByRole('dialog', { name: 'New file' });
      await dialog.getByLabel('New Markdown file name').fill('Idee');
      await dialog.getByRole('button', { name: 'Create' }).click();
      await expect(dialog.getByRole('alert')).toHaveText('The file could not be created. Check the name and try again.');
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('the folder of a document without a vault asks the name too', async () => {
    await prepareDokuProfile(context, {
      features: {},
      featureReleasesApplied: RELEASED,
      workspace: { leftPanelWidth: 300, rightPanelWidth: 360, leftPanelCollapsed: false, rightPanelCollapsed: true },
    });
    const filePath = await createMarkdownFile(context, 'Capitolo 1.md', '# Capitolo 1\n');
    const run = await launchDokuApp(context, filePath);
    try {
      const { page } = run;
      const panel = page.getByRole('complementary', { name: 'Left panel' });

      await panel.getByRole('button', { name: 'New folder' }).click();
      let dialog = page.getByRole('dialog', { name: 'New folder' });
      await dialog.getByLabel('New folder name').fill('Immagini');
      await dialog.getByRole('button', { name: 'Create' }).click();
      await expect(dialog).toBeHidden();
      await expect.poll(() => fs.stat(join(context.documentsDir, 'Immagini')).then((s) => s.isDirectory())).toBe(true);

      await panel.getByRole('button', { name: 'New file' }).click();
      dialog = page.getByRole('dialog', { name: 'New file' });
      await dialog.getByLabel('New Markdown file name').fill('Capitolo 2');
      await page.keyboard.press('Enter');
      await expect(dialog).toBeHidden();
      await expect.poll(() => fs.stat(join(context.documentsDir, 'Capitolo 2.md')).then((s) => s.isFile())).toBe(true);
      await expect(page.getByRole('tab', { name: /Capitolo 2/ })).toHaveAttribute('aria-selected', 'true');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
