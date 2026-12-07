const { expect, test } = require('@playwright/test');
const { promises: fs } = require('node:fs');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Sprint K2.2–K2.3: links in the preview are drawn by status and followed,
 * a missing note is created after an inline confirmation, a hover shows the
 * linked note, and the editor completes `[[` and follows Ctrl+click.
 */

test.describe('note links (K2)', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('follows, previews and creates links from the preview', async () => {
    const vault = await prepareLinksVault(context);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const preview = page.locator('.markdown-preview').first();

      const resolved = preview.getByRole('link', { name: 'Progetto' });
      await expect(resolved).toHaveAttribute('data-link-status', 'resolved');
      const missing = preview.getByRole('link', { name: 'Nuova idea' });
      await expect(missing).toHaveAttribute('data-link-status', 'missing');
      await expect(missing).toHaveCSS('text-decoration-style', 'dashed');
      await expect(preview.getByRole('link', { name: 'il diario' })).toHaveAttribute('data-link-status', 'resolved');

      // Hover: after the delay the popover shows the linked note.
      await resolved.hover();
      const popover = page.getByRole('tooltip');
      await expect(popover).toBeVisible();
      await expect(popover).toContainText('Il progetto Doku.');
      await page.mouse.move(5, 5);
      await expect(popover).toHaveCount(0);

      // A Markdown link with a heading opens its note.
      await preview.getByRole('link', { name: 'il diario' }).click();
      await expect(page.getByRole('tab', { name: /Diario/, selected: true })).toBeVisible();

      // Back to Home, then create the missing note after confirming.
      await page.getByRole('tab', { name: /Home/ }).click();
      await page.locator('.markdown-preview').first().getByRole('link', { name: 'Nuova idea' }).click();
      const confirm = page.getByRole('dialog', { name: 'Create this note?' });
      await expect(confirm).toContainText('Doku creates “Nuova idea” in Vault root folder.');
      await confirm.getByRole('button', { name: 'Create' }).click();
      await expect(page.getByRole('tab', { name: /Nuova idea/, selected: true })).toBeVisible();
      await expect(fs.stat(vault.notePath('Nuova idea.md'))).resolves.toBeTruthy();

      // Home now sees the note it links to.
      await page.getByRole('tab', { name: /Home/ }).click();
      await expect(
        page.locator('.markdown-preview').first().getByRole('link', { name: 'Nuova idea' }),
      ).toHaveAttribute('data-link-status', 'resolved');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('completes [[ in the editor and follows Ctrl+click', async () => {
    const vault = await prepareLinksVault(context, { workspaceViewMode: 'write' });
    const run = await launchDokuApp(context, vault.notePath('Archivio/Vecchio.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const editor = page.locator('.monaco-editor').first();
      await editor.click();
      await page.keyboard.press('Control+End');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Vedi [[Prog');
      const suggestion = page.locator('.suggest-widget .monaco-list-row', { hasText: 'Progetto' }).first();
      await expect(suggestion).toBeVisible();
      await page.keyboard.press('Enter');
      await expect(editor.locator('.view-lines')).toContainText('Vedi [[Progetto]]');

      // The new link is decorated as resolved, and Ctrl+click opens it.
      const link = editor.locator('.doku-editor-link--resolved', { hasText: 'Progetto' }).first();
      await expect(link).toBeVisible();
      await link.click({ modifiers: ['Control'] });
      await expect(page.getByRole('tab', { name: /Progetto/, selected: true })).toBeVisible();
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
