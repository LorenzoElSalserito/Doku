const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault } = require('./helpers/linksVault.cjs');

const leftPanel = (page) => page.getByRole('complementary', { name: 'Left panel' });

const BOARD = { nodes: [{ id: 'a', type: 'text', text: 'An idea', x: 0, y: 0, width: 240, height: 120 }], edges: [] };

/** The journal and the other pages open over the document: nothing of a canvas shows through them. */
test('the bars of a canvas stay under the journal opened over it', async () => {
  const context = createDokuE2EContext();
  try {
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    await vault.write('Board.canvas', JSON.stringify(BOARD));
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await leftPanel(page).getByRole('treeitem', { name: /^Board\.canvas/ }).click();
      const bar = page.locator('.canvas-toolbar');
      await expect(bar).toBeVisible();
      const shown = () =>
        bar.evaluate((element) => {
          const box = element.getBoundingClientRect();
          return element.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        });
      expect(await shown()).toBe(true);
      await leftPanel(page).getByRole('button', { name: 'Journal', exact: true }).last().click();
      await expect(page.getByTestId('journal')).toBeVisible();
      await expect.poll(shown).toBe(false);
    } finally {
      await closeDokuApp(run.app);
    }
  } finally {
    await cleanupDokuE2EContext(context);
  }
});
