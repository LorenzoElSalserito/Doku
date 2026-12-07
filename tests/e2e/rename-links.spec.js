const { expect, test } = require('@playwright/test');
const { promises: fs } = require('node:fs');
const { join } = require('node:path');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Sprint K2.5: rename and move rewrite every link after a confirmation that
 * lists the notes to update; a copy of each file is kept first. Dragging a
 * note onto a folder in the explorer opens the same flow.
 */

test.describe('rename and move with link rewriting (K2)', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('renames a note from the File menu and updates every link', async () => {
    const vault = await prepareLinksVault(context);
    const run = await launchDokuApp(context, vault.notePath('Progetto.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await page.getByRole('button', { name: 'File', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Rename or move…' }).click();

      const dialog = page.getByRole('dialog', { name: 'Rename or move note' });
      const name = dialog.getByRole('textbox', { name: 'Name' });
      await expect(name).toBeFocused();
      await name.fill('Progetto Alfa');
      await expect(dialog.getByRole('heading', { name: 'Notes to update' })).toBeVisible();
      await expect(dialog.getByRole('listitem').filter({ hasText: 'Diario' })).toContainText('2 links');
      await expect(dialog.getByRole('listitem').filter({ hasText: 'Home' })).toContainText('1 links');
      await dialog.getByRole('button', { name: 'Rename and update' }).click();
      await expect(dialog).toHaveCount(0);

      // The open tab follows the file (its title stays the note's H1).
      await expect(page.getByRole('tree').getByRole('treeitem', { name: /Progetto Alfa\.md/ })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(await vault.read('Home.md')).toContain('Vedi [[Progetto Alfa]] e [[Nuova idea]].');
      const diario = await vault.read('Diario.md');
      expect(diario).toContain('Lavoro sul [[Progetto Alfa]].');
      expect(diario).toContain('Rivisto il [[Progetto Alfa|piano]] e ((goal)).');
      await expect(fs.stat(vault.notePath('Progetto.md'))).rejects.toThrow();
      expect(await vault.read('Progetto Alfa.md')).toContain('Il progetto Doku.');

      // A copy of every touched file was kept before writing.
      const history = await fs.readdir(join(vault.vaultDir, '.doku', 'history'));
      expect(history).toHaveLength(1);
      const snapshot = join(vault.vaultDir, '.doku', 'history', history[0]);
      expect(await fs.readFile(join(snapshot, 'Home.md'), 'utf-8')).toContain('Vedi [[Progetto]]');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('moves a note dragged onto a folder after confirmation', async () => {
    const vault = await prepareLinksVault(context);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const tree = page.getByRole('tree');
      await tree.getByRole('treeitem', { name: /Diario\.md/ }).dragTo(tree.getByRole('treeitem', { name: /Archivio/ }));

      const dialog = page.getByRole('dialog', { name: 'Rename or move note' });
      await expect(dialog.getByRole('combobox', { name: 'Folder' })).toHaveValue('Archivio');
      // Home links with a relative Markdown path: it must follow the move.
      await expect(dialog.getByRole('listitem').filter({ hasText: 'Home' })).toContainText('1 links');
      await dialog.getByRole('button', { name: 'Rename and update' }).click();
      await expect(dialog).toHaveCount(0);

      await expect.poll(() => vault.read('Home.md')).toContain('[il diario](Archivio/Diario.md#Oggi)');
      expect(await vault.read('Archivio/Diario.md')).toContain('Lavoro sul [[Progetto]].');
      await expect(fs.stat(vault.notePath('Diario.md'))).rejects.toThrow();
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
