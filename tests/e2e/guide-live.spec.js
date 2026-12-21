const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * The guide's query examples run on the open vault: the table of open tasks
 * lists the vault's own tasks, and the Logseq form lists them too.
 */
test.describe('guide, live examples', () => {
  let context;

  test.beforeEach(() => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('the queries section runs its examples on the vault', async () => {
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    await vault.write('Tasks.md', '# Tasks\n\n- TODO Call the printer LIVE_TASK\n- DONE Book the room\n');
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await page.keyboard.press('Control+K');
      const palette = page.getByRole('dialog', { name: 'Command palette' });
      await palette.getByRole('combobox').fill('guide');
      await expect(palette.getByRole('option', { selected: true })).toContainText('Guide');
      await page.keyboard.press('Enter');
      const guide = page.getByRole('dialog', { name: /Guide/ });
      await guide.getByRole('navigation').getByRole('button', { name: /Queries and views/ }).click();
      const preview = guide.locator('.guide-center__preview-frame');
      await expect(preview.locator('.query-block')).toHaveCount(2);
      await expect(preview.getByRole('grid', { name: 'Open tasks' })).toContainText('LIVE_TASK');
      await expect(preview.locator('.query-block').nth(1)).toContainText('LIVE_TASK');
      await expect(preview).not.toContainText('Book the room');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
