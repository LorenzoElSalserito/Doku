const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Sprint K2.4: the References pane counts linked references from the vault,
 * links an unlinked mention after confirmation, and follows changes on disk.
 */

test.describe('references pane (K2)', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('counts, links a mention and updates live', async () => {
    const vault = await prepareLinksVault(context);
    const run = await launchDokuApp(context, vault.notePath('Progetto.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const right = page.getByRole('complementary', { name: 'Right panel' });
      await right.getByRole('tab', { name: 'References' }).click();

      const linked = right.getByRole('button', { name: /Linked references/ });
      // Home (1) + Diario (2 lines): 3 references from 2 notes.
      await expect(linked).toContainText('3');
      await expect(right.getByRole('button', { name: /Diario.*2 references/ })).toBeVisible();
      // Context lines read like the preview: the alias, not the link syntax.
      await expect(right.locator('.links-panel__context', { hasText: 'Rivisto il piano e ((goal)).' })).toBeVisible();

      const unlinked = right.getByRole('button', { name: /Unlinked references/ });
      await expect(unlinked).toContainText('1');
      await right.getByRole('button', { name: 'Link: progetto — Diario' }).click();
      const confirm = page.getByRole('dialog', { name: 'Link this mention?' });
      await expect(confirm).toContainText('the text “progetto” becomes a link to “Progetto”');
      await confirm.getByRole('button', { name: 'Link' }).click();

      await expect.poll(() => vault.read('Diario.md')).toContain('Un appunto sul [[progetto]] senza link.');
      await expect(linked).toContainText('4');
      await expect(unlinked).toContainText('0');

      // A note written outside Doku shows up through the watcher.
      await vault.write('Esterna.md', '# Esterna\n\nCita il [[Progetto]] da fuori.\n');
      await expect(right.getByRole('button', { name: /Esterna/ })).toBeVisible({ timeout: 10000 });
      await expect(linked).toContainText('5');

      // The filter narrows the list.
      await right.getByRole('searchbox', { name: 'Filter references' }).fill('fuori');
      await expect(right.getByRole('button', { name: /Diario/ })).toHaveCount(0);
      await expect(right.getByRole('button', { name: /Esterna/ })).toBeVisible();

      // Clicking a note opens it.
      await right.getByRole('button', { name: /Esterna/ }).click();
      await expect(page.getByRole('tab', { name: /Esterna/, selected: true })).toBeVisible();
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
