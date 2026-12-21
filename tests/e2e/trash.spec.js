const { expect, test } = require('@playwright/test');
const {
  chooseMoreMenuItem,
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
} = require('./helpers/dokuApp.cjs');
const { LINKS_VAULT, prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');
const fs = require('node:fs/promises');
const path = require('node:path');

/**
 * Trash: Delete on a file or folder of the vault tree, or "Move to trash" in
 * the header menu, moves it to the trash in the vault panel, from where it is
 * restored in place or deleted for good after asking.
 */

const exists = (file) =>
  fs.access(file).then(
    () => true,
    () => false,
  );

test.describe('trash', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('moves files and folders to the trash, restores them and deletes for good', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const panel = page.getByRole('complementary', { name: 'Left panel' });
      const tree = panel.getByRole('tree');
      const trash = panel.locator('.vault-trash-section');
      await expect(trash.getByText(/^The trash is empty/)).toBeVisible();

      // Delete on a file of the tree.
      await tree.getByRole('treeitem', { name: /Diario\.md/ }).focus();
      await page.keyboard.press('Delete');
      await expect.poll(() => exists(vault.notePath('Diario.md'))).toBe(false);
      await expect(tree.getByRole('treeitem', { name: /Diario\.md/ })).toHaveCount(0);
      await expect(trash.getByText('Diario.md')).toBeVisible();
      await expect(trash.getByText(/from the top of the vault$/)).toBeVisible();

      await trash.getByRole('button', { name: 'Restore Diario.md' }).click();
      await expect.poll(() => exists(vault.notePath('Diario.md'))).toBe(true);
      expect(await vault.read('Diario.md')).toBe(LINKS_VAULT['Diario.md']);
      await expect(tree.getByRole('treeitem', { name: /Diario\.md/ })).toBeVisible();

      // A folder goes with what it holds.
      await tree.getByRole('treeitem', { name: /Archivio/ }).first().focus();
      await page.keyboard.press('Delete');
      await expect.poll(() => exists(path.join(vault.vaultDir, 'Archivio'))).toBe(false);
      await expect(trash.getByText('Archivio')).toBeVisible();

      // Delete for good asks first.
      await trash.getByRole('button', { name: 'Delete Archivio for good' }).click();
      const confirm = page.getByRole('dialog', { name: 'Delete Archivio for good?' });
      await confirm.getByRole('button', { name: 'Delete' }).click();
      await expect(trash.getByText(/^The trash is empty/)).toBeVisible();
      expect(await fs.readdir(path.join(vault.vaultDir, '.doku', 'trash'))).toEqual([]);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('trashing a folder closes every open tab of its notes, and the files stay gone', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await vault.write('Archivio/Altro.md', '# Altro\n\nAncora.\n');
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const tree = page.getByRole('complementary', { name: 'Left panel' }).getByRole('tree');
      await tree.getByRole('treeitem', { name: /Vecchio\.md/ }).click();
      await expect(page.getByRole('tab', { name: /Vecchio/ })).toBeVisible();
      await tree.getByRole('treeitem', { name: /Altro\.md/ }).click();
      await expect(page.getByRole('tab', { name: /Altro/ })).toBeVisible();

      await tree.getByRole('treeitem', { name: /Archivio/ }).first().focus();
      await page.keyboard.press('Delete');
      await expect.poll(() => exists(path.join(vault.vaultDir, 'Archivio'))).toBe(false);
      await expect(page.getByRole('tab', { name: /Vecchio/ })).toHaveCount(0);
      await expect(page.getByRole('tab', { name: /Altro/ })).toHaveCount(0);
      // The keyboard stays in the tree.
      await expect(tree.locator('[role="treeitem"]:focus')).toHaveCount(1);
      await page.waitForTimeout(1500);
      expect(await exists(path.join(vault.vaultDir, 'Archivio'))).toBe(false);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('moves the open note to the trash from the header menu and closes its tab', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    const run = await launchDokuApp(context, vault.notePath('Progetto.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await expect(page.getByRole('tab', { name: /Progetto/ })).toBeVisible();
      await chooseMoreMenuItem(page, 'Move to trash');
      await expect.poll(() => exists(vault.notePath('Progetto.md'))).toBe(false);
      await expect(page.getByRole('tab', { name: /Progetto/ })).toHaveCount(0);
      const trash = page.getByRole('complementary', { name: 'Left panel' }).locator('.vault-trash-section');
      await expect(trash.getByText('Progetto.md')).toBeVisible();

      // Empty the trash: asks first, then nothing is left.
      await trash.getByRole('button', { name: 'Empty the trash' }).click();
      await page.getByRole('dialog', { name: 'Empty the trash?' }).getByRole('button', { name: 'Delete' }).click();
      await expect(trash.getByText(/^The trash is empty/)).toBeVisible();
      // The file stays gone: the closed tab does not write it back.
      await page.waitForTimeout(1500);
      expect(await exists(vault.notePath('Progetto.md'))).toBe(false);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
