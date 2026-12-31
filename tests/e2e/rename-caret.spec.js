const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/** Renaming a note that links to itself rewrites its text: the caret stays on its line. */
test('the caret stays on its line when the open note is renamed', async () => {
  const context = createDokuE2EContext();
  try {
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    const lines = Array.from({ length: 40 }, (_, i) => `Riga ${i + 1}, vedi [[Lunga]].`).join('\n\n');
    await vault.write('Lunga.md', `# Lunga\n\n${lines}\n\nUltima riga`);
    const run = await launchDokuApp(context, vault.notePath('Lunga.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await page.locator('.workspace__editor-pane--write .monaco-editor .view-lines').click();
      await page.keyboard.press('Control+End');

      await page.getByRole('button', { name: 'File', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Rename or move…' }).click();
      const dialog = page.getByRole('dialog', { name: 'Rename or move note' });
      await dialog.getByRole('textbox', { name: 'Name' }).fill('Breve');
      await dialog.getByRole('button', { name: 'Rename and update' }).click();
      await expect(dialog).toHaveCount(0);
      await expect.poll(() => vault.read('Breve.md')).toContain('Riga 1, vedi [[Breve]].');

      await page.locator('.workspace__editor-pane--write .monaco-editor').locator('.native-edit-context, textarea.inputarea').first().focus();
      await page.keyboard.type(' ancora');
      await expect.poll(() => vault.read('Breve.md')).toMatch(/Ultima riga ancora\s*$/);
    } finally {
      await closeDokuApp(run.app);
    }
  } finally {
    await cleanupDokuE2EContext(context);
  }
});
