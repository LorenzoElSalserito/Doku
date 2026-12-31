const fs = require('node:fs/promises');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  hasWeasyExportRuntime,
  launchDokuApp,
  prepareDokuProfile,
} = require('./helpers/dokuApp.cjs');

/** A save dialog the person closes is a choice, not an error, and the text stays unsaved. */
test.describe('canceled save dialogs', () => {
  let context;
  test.beforeEach(() => {
    context = createDokuE2EContext();
  });
  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  const cancelDialogs = (app) =>
    app.evaluate(({ dialog }) => {
      dialog.showSaveDialog = async () => ({ canceled: true, filePath: '' });
    });

  test('Save As leaves the note as it was', async () => {
    await prepareDokuProfile(context, { workspaceViewMode: 'write' });
    const path = await createMarkdownFile(context, 'nota.md', '# Nota\n\nTesto\n');
    const { app, page } = await launchDokuApp(context, path);
    try {
      await cancelDialogs(app);
      await page.locator('.monaco-editor .view-lines').click();
      await page.keyboard.press('Control+End');
      await page.keyboard.type('scritto ora');
      await page.keyboard.press('Control+Shift+S');
      await expect(page.getByText('Save error')).toHaveCount(0);
      await expect(page.getByText('operation canceled')).toHaveCount(0);
      // Still unsaved, so the autosave writes it to its own file.
      await expect.poll(() => fs.readFile(path, 'utf-8')).toBe('# Nota\n\nTesto\nscritto ora');
    } finally {
      await closeDokuApp(app);
    }
  });

  test('a PDF export goes back to the choices', async () => {
    test.skip(!hasWeasyExportRuntime(), 'The export runtime is not installed.');
    await prepareDokuProfile(context, { workspaceViewMode: 'preview' });
    const { app, page } = await launchDokuApp(context, await createMarkdownFile(context, 'nota.md', '# Nota\n\nTesto\n'));
    try {
      await cancelDialogs(app);
      await page.getByRole('button', { name: 'Export', exact: true }).click();
      const start = page.getByRole('button', { name: 'Export PDF', exact: true });
      await start.click();
      await expect(start).toBeEnabled();
      await page.waitForTimeout(500);
      await expect(page.getByText('Export failed')).toHaveCount(0);
    } finally {
      await closeDokuApp(app);
    }
  });
});
