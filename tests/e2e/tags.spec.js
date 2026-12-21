const { promises: fs } = require('node:fs');
const { dirname, join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Tags: #tag in the text and tags: in the front matter are one tag; nested
 * tags form a tree in the vault rail with note counts; a tag opens a page with
 * its notes and tagged blocks (no file created) that goes back to the editor on
 * Escape. The vault card lists notes with front matter warnings.
 */

const FILES = {
  'Clienti/Acme.md': '---\ntags: [lavoro/clienti]\n---\n# Acme\n\nContratto firmato.\n',
  'Riunioni.md': '# Riunioni\n\n- Chiamata con Acme #lavoro/clienti\n- Spesa #casa\n- Revisione #lavoro\n',
  'Rotto.md': '---\ntitle: [non chiuso\n---\n# Rotto\n',
};

async function prepareTagsVault(context, extraSettings) {
  const vault = await prepareLinksVault(context, extraSettings);
  for (const [path, content] of Object.entries(FILES)) {
    const file = join(vault.vaultDir, ...path.split('/'));
    await fs.mkdir(dirname(file), { recursive: true });
    await fs.writeFile(file, content, 'utf-8');
  }
  return vault;
}

test.describe('tags', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('tree with counts, tag page with notes and blocks, back with Escape', async () => {
    const vault = await prepareTagsVault(context, { workspaceViewMode: 'write' });
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const left = page.getByRole('complementary', { name: 'Left panel' });
      const tree = left.getByRole('tree', { name: 'Tags of the vault' });
      const lavoro = tree.getByRole('treeitem', { name: /lavoro/ });
      // lavoro: Riunioni + Acme (through its child tag).
      await expect(lavoro.locator('.tag-tree__count')).toHaveText('2');
      await expect(tree.getByRole('treeitem', { name: /casa/ }).locator('.tag-tree__count')).toHaveText('1');

      await lavoro.focus();
      await page.keyboard.press('ArrowRight');
      const clienti = tree.getByRole('treeitem', { name: /clienti/ });
      await expect(clienti).toBeVisible();
      await clienti.click();

      const tagPage = page.getByTestId('tag-page');
      await expect(tagPage.getByRole('heading', { level: 2 })).toHaveText(/lavoro.*clienti/);
      await expect(tagPage).toContainText('Notes: 2 · tagged blocks: 1');
      await expect(tagPage.getByRole('button', { name: 'Acme', exact: true })).toBeVisible();
      await expect(tagPage.getByText('Whole note')).toBeVisible();
      await expect(tagPage.locator('mark', { hasText: '#lavoro/clienti' })).toBeVisible();

      // Parent tag from the heading; Escape closes and the editor is back.
      await tagPage.getByRole('button', { name: 'lavoro', exact: true }).click();
      await expect(tagPage).toContainText('Notes: 2 · tagged blocks: 2');
      await page.keyboard.press('Escape');
      await expect(tagPage).toHaveCount(0);
      await expect(page.locator('.monaco-editor').first()).toBeVisible();

      // A block opens its note at the line.
      await clienti.click();
      await tagPage.getByRole('button', { name: /Chiamata con Acme/ }).click();
      await expect(page.getByRole('tab', { name: /Riunioni/, selected: true })).toBeVisible();
      await expect(page.locator('.monaco-editor .line-numbers.active-line-number').first()).toHaveText('3');
      await expect(tagPage).toHaveCount(0);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('preview tag chips open the page and the vault card lists warnings', async () => {
    const vault = await prepareTagsVault(context, { workspaceViewMode: 'preview' });
    const run = await launchDokuApp(context, vault.notePath('Riunioni.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await page.locator('.markdown-preview').first().getByRole('link', { name: '#casa' }).click();
      const tagPage = page.getByTestId('tag-page');
      await expect(tagPage.getByRole('heading', { level: 2 })).toHaveText('casa');
      await tagPage.getByRole('button', { name: 'Close the tag page' }).click();
      await expect(tagPage).toHaveCount(0);

      const left = page.getByRole('complementary', { name: 'Left panel' });
      await left.getByRole('button', { name: 'Show the notes with warnings (1)' }).click();
      const dialog = page.getByRole('dialog', { name: 'Notes with warnings' });
      await expect(dialog).toContainText('Rotto');
      await dialog.getByRole('button', { name: /Rotto/ }).click();
      await expect(dialog).toHaveCount(0);
      await expect(page.getByRole('tab', { name: /Rotto/, selected: true })).toBeVisible();
      await expect(vault.read('Rotto.md')).resolves.toContain('title: [non chiuso');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
