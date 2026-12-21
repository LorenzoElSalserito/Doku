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

/**
 * Note history: the text a note has when it opens is kept, every saved change
 * adds a version, the history view compares a version with the note now in
 * two columns, restores it after asking, and saves it as a new note.
 */

test.describe('note history', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('compares, restores and saves a version as a new note', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);

      const editor = page.locator('.monaco-editor').first();
      await editor.click();
      await page.keyboard.press('Control+End');
      await page.keyboard.type('Una riga nuova.');
      await page.keyboard.press('Control+S');
      await expect.poll(() => vault.read('Home.md')).toContain('Una riga nuova.');

      await chooseMoreMenuItem(page, 'History');
      const view = page.getByTestId('history-view');
      await expect(view.getByRole('heading', { name: 'History of Home' })).toBeFocused();
      const versions = view.getByRole('navigation', { name: 'Versions' }).getByRole('button', { name: /^Version of / });
      await expect.poll(() => versions.count()).toBeGreaterThanOrEqual(2);
      // The newest version is the note now: an older one is shown first.
      await expect(view.locator('.history-view__version[aria-pressed="true"]')).toHaveCount(1);
      await expect(versions.first()).toHaveAttribute('aria-pressed', 'false');
      // The oldest is the note as it was opened.
      await versions.last().click();
      await expect(versions.last()).toHaveAttribute('aria-pressed', 'true');
      const diff = view.getByRole('table');
      await expect(diff.getByRole('columnheader', { name: 'This version' })).toBeVisible();
      await expect(diff.locator('.history-diff__row--changed mark, .history-diff__row--added mark').first()).toBeVisible();
      await expect(diff).toContainText('Una riga nuova.');
      await expect(view.getByRole('status').first()).toContainText(/^Changed lines: /);

      // Restore asks first; the note on disk and in the tab go back.
      await view.getByRole('button', { name: 'Restore this version' }).click();
      const confirm = page.getByRole('dialog', { name: /^Restore the version of / });
      await confirm.getByRole('button', { name: 'Restore' }).click();
      await expect.poll(() => vault.read('Home.md')).toBe(LINKS_VAULT['Home.md']);
      await page.keyboard.press('Escape');
      await expect(view).toBeHidden();
      await expect(editor.locator('.view-lines')).not.toContainText('Una riga nuova.');

      // The edited text is still in the history: save it as a new note beside Home.
      await chooseMoreMenuItem(page, 'History');
      // Newest first: the restored text, then the edited one it replaced.
      await expect(versions.nth(1)).toBeVisible();
      await versions.nth(1).click();
      await expect(diff).toContainText('Una riga nuova.');
      await view.getByRole('button', { name: 'Open as a new note' }).click();
      await expect(view).toBeHidden();
      // The copy opens (its tab carries the heading, Home): the tree marks its file.
      await expect(page.locator('[role="treeitem"][aria-current="page"]')).toHaveText(/^Home \(version /);
      await expect(editor.locator('.view-lines')).toContainText('Una riga nuova.');
      const names = await fs.readdir(vault.vaultDir);
      const copy = names.find((name) => /^Home \(version \d{4}-\d\d-\d\d \d\d\.\d\d\)\.md$/.test(name));
      expect(copy).toBeTruthy();
      expect(await vault.read(copy)).toContain('Una riga nuova.');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('opens from the palette, says when there is nothing yet, and closes with Escape', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    const run = await launchDokuApp(context, vault.notePath('Progetto.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await page.keyboard.press('Control+K');
      const palette = page.getByRole('dialog', { name: 'Command palette' });
      await palette.getByRole('combobox').fill('note history');
      await expect(palette.getByRole('option', { selected: true })).toContainText('Note history');
      await page.keyboard.press('Enter');
      const view = page.getByTestId('history-view');
      await expect(view.getByRole('heading', { name: 'History of Progetto' })).toBeVisible();
      // Only the text it opened with: the same as now.
      await expect(view.getByRole('button', { name: /^Version of / })).toHaveCount(1);
      await expect(view.getByText('This version is the same as the note now.')).toBeVisible();
      await expect(view.getByRole('button', { name: 'Restore this version' })).toBeDisabled();
      await page.keyboard.press('Escape');
      await expect(view).toBeHidden();
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
