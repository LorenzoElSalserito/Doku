const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');
const { focusWithoutIndicator, lowContrastText, unnamedControls } = require('./helpers/a11yAudit.cjs');

/**
 * Shift+click on a link reads the note in the right panel while the open one
 * stays where it is; the number after a block says how many times other notes
 * point to it and lists them.
 */
test.describe('a note beside the open one, and references to a block', () => {
  let context;

  test.beforeEach(() => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  async function start(file, settings = {}) {
    const vault = await prepareLinksVault(context, {
      features: { vault: true, links: true, search: true, properties: true, outline: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
      ...settings,
    });
    await vault.write('Progetto.md', '# Progetto\n\nIl progetto Doku, vedi [[Diario]].\n\n- Obiettivo principale ^goal\n- Data ^data\n');
    await vault.write('Lettera.md', '# Lettera\n\n{{embed ((goal))}}\n');
    const run = await launchDokuApp(context, vault.notePath(file));
    await waitForIndex(run.page);
    const panel = run.page.getByRole('complementary', { name: 'Right panel' });
    return { vault, run, page: run.page, panel, preview: run.page.locator('.markdown-preview').first() };
  }

  test('reads a linked note in the right panel', async () => {
    const { vault, run, page, panel, preview } = await start('Home.md', {
      workspace: { leftPanelWidth: 300, rightPanelWidth: 360, leftPanelCollapsed: false, rightPanelCollapsed: true },
    });
    try {
      await expect(preview.getByRole('link', { name: 'Progetto' })).toHaveAttribute('data-link-status', 'resolved');
      await expect(panel).toHaveCount(0);
      await preview.getByRole('link', { name: 'Progetto' }).click({ modifiers: ['Shift'] });
      await expect(panel.getByRole('heading', { name: 'Progetto' }).first()).toBeVisible();
      await expect(panel).toContainText('Il progetto Doku');
      await expect(page.getByRole('tab', { name: /Home/, selected: true })).toBeVisible();
      await expect(page.getByRole('tab', { name: /Progetto/ })).toHaveCount(0);

      // It follows the file, and its links lead on.
      await vault.write('Progetto.md', '# Progetto\n\nTesto cambiato, vedi [[Diario]].\n');
      await expect(panel).toContainText('Testo cambiato');
      await panel.getByRole('link', { name: 'Diario' }).click({ modifiers: ['Shift'] });
      await expect(panel).toContainText('Un appunto sul progetto senza link.');
      await page.screenshot({ path: test.info().outputPath('side-note.png') });

      await panel.getByRole('button', { name: 'Open in a tab' }).click();
      await expect(page.getByRole('tab', { name: /Diario/, selected: true })).toBeVisible();
      await panel.getByRole('button', { name: 'Close', exact: true }).click();
      await expect(panel.getByRole('tab', { name: 'Side note' })).toHaveCount(0);
      await expect(panel.getByRole('tab', { selected: true })).toBeFocused();
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('opens the section of a link from the editor with Ctrl+Shift+click', async () => {
    const { run, page, panel } = await start('Archivio/Vecchio.md', { workspaceViewMode: 'write' });
    try {
      const editor = page.locator('.monaco-editor').first();
      await editor.click();
      await page.keyboard.press('Control+End');
      await page.keyboard.type('\nVedi [[Diario#Oggi]] ');
      const link = editor.locator('.doku-editor-link--resolved', { hasText: 'Diario' }).first();
      await expect(link).toBeVisible();
      await link.click({ modifiers: ['Control', 'Shift'] });
      await expect(panel.getByRole('heading', { name: 'Diario › Oggi' })).toBeVisible();
      await expect(panel).toContainText('Lavoro sul Progetto.');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  for (const theme of ['light', 'dark']) {
    test(`counts the references to a block and lists them (${theme})`, async () => {
      const { run, page, panel, preview } = await start('Progetto.md', { theme });
      try {
        // Diario quotes the block, Lettera embeds it; nobody points to the other one.
        const count = preview.getByRole('button', { name: '2 references to this block' });
        await expect(count).toHaveText('2');
        await expect(preview.locator('.markdown-preview__block-refs')).toHaveCount(1);
        await count.click();
        await expect(panel.getByText('Only the references to one block')).toBeVisible();
        await expect(panel.getByRole('button', { name: /Diario/ })).toBeVisible();
        await expect(panel.getByRole('button', { name: /Lettera/ })).toBeVisible();
        await expect(panel.getByRole('button', { name: /Home/ })).toHaveCount(0);
        await page.screenshot({ path: test.info().outputPath(`block-references-${theme}.png`) });
        expect(await unnamedControls(page)).toEqual([]);
        expect(await lowContrastText(page)).toEqual([]);

        await panel.getByRole('button', { name: 'Show all' }).click();
        await expect(panel.getByRole('button', { name: /Home/ })).toBeVisible();

        await preview.getByRole('link', { name: 'Diario' }).click({ modifiers: ['Shift'] });
        await expect(panel).toContainText('Lavoro sul Progetto.');
        await page.screenshot({ path: test.info().outputPath(`side-note-${theme}.png`) });
        expect(await unnamedControls(page)).toEqual([]);
        expect(await lowContrastText(page)).toEqual([]);
        expect(await focusWithoutIndicator(page)).toEqual([]);
      } finally {
        await closeDokuApp(run.app);
      }
    });
  }
});
