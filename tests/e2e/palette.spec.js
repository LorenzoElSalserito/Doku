const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * The command palette, quick switcher and vault search: three tabs in one
 * window, all from the keyboard; search with operators that opens a note at
 * the matching line; a missing note created from the switcher; replace with a
 * per-note preview, a confirmation and a snapshot.
 */

async function openPalette(page, shortcut) {
  await page.keyboard.press(shortcut);
  const palette = page.getByRole('dialog', { name: 'Command palette' });
  await expect(palette).toBeVisible();
  return palette;
}

test.describe('command palette and search', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('runs a command, switches tabs and opens a note by alias or name', async () => {
    const vault = await prepareLinksVault(context);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);

      // Commands: fuzzy, with shortcut; Enter runs the command.
      let palette = await openPalette(page, 'Control+K');
      const input = palette.getByRole('combobox');
      await expect(input).toBeFocused();
      await expect(palette.getByRole('tab', { name: /Commands/ })).toHaveAttribute('aria-selected', 'true');
      await input.fill('preview');
      await expect(palette.getByRole('option').first()).toContainText('Preview view');
      await page.keyboard.press('Enter');
      await expect(palette).toHaveCount(0);
      await expect(page.getByRole('radio', { name: 'Preview' })).toBeChecked();

      // The last command used comes first next time.
      palette = await openPalette(page, 'Control+K');
      await expect(palette.getByText('Recent')).toBeVisible();
      await expect(palette.getByRole('option').first()).toContainText('Preview');

      // Tab moves to Notes; Ctrl+O inside the palette does the same.
      await page.keyboard.press('Tab');
      await expect(palette.getByRole('tab', { name: /Notes/ })).toHaveAttribute('aria-selected', 'true');
      await expect(palette.getByRole('combobox')).toBeFocused();
      await page.keyboard.type('vecc');
      await expect(palette.getByRole('option').first()).toContainText('Vecchio');
      await expect(palette.getByRole('option').first()).toContainText('Archivio');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('tab', { name: /Vecchio/, selected: true })).toBeVisible();

      // Escape closes and gives the focus back.
      palette = await openPalette(page, 'Control+O');
      await expect(palette.getByRole('tab', { name: /Notes/ })).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Escape');
      await expect(palette).toHaveCount(0);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('creates a missing note from the switcher', async () => {
    const vault = await prepareLinksVault(context);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const palette = await openPalette(page, 'Control+O');
      await page.keyboard.type('Idea nuova');
      const create = palette.getByRole('option', { name: /Create note “Idea nuova”/ });
      await expect(create).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Enter');
      const confirm = page.getByRole('dialog', { name: 'Create this note?' });
      await confirm.getByRole('button', { name: 'Create' }).click();
      await expect(page.getByRole('tab', { name: /Idea nuova/, selected: true })).toBeVisible();
      await expect(vault.read('Idea nuova.md')).resolves.toBeDefined();
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('searches with operators and opens the note at the matching line', async () => {
    const vault = await prepareLinksVault(context, { workspaceViewMode: 'write' });
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const palette = await openPalette(page, 'Control+Shift+F');
      await expect(palette.getByRole('heading', { name: 'Search operators' })).toBeVisible();
      const input = palette.getByRole('combobox');

      await input.fill('progetto');
      const list = palette.getByRole('listbox');
      await expect(list.getByRole('option', { name: /Diario/ }).first()).toBeVisible();
      await expect(list.getByRole('option', { name: /^Progetto/ })).toBeVisible();
      await expect(palette.getByRole('status')).toContainText('Notes:');

      // An exact phrase and a path filter narrow it to one note.
      await input.fill('"appunto sul progetto" path:Diario');
      await expect(list.getByRole('option')).toHaveCount(2);
      const line = list.getByRole('option', { name: 'Line 9: Un appunto sul progetto senza link.' });
      await expect(line.locator('mark').first()).toContainText('appunto');
      await page.keyboard.press('ArrowDown');
      await expect(line).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Enter');

      await expect(page.getByRole('tab', { name: /Diario/, selected: true })).toBeVisible();
      // The caret sits on the matching line: Monaco marks its line number.
      const editor = page.locator('.monaco-editor').first();
      await expect(editor.locator('.view-line', { hasText: 'Un appunto sul progetto' })).toBeVisible();
      await expect(editor.locator('.line-numbers.active-line-number')).toHaveText('9');

      // Exclusion and a tag filter that matches nothing.
      await openPalette(page, 'Control+Shift+F');
      await palette.getByRole('combobox').fill('progetto -diario -home');
      await expect(list.getByRole('option', { name: /^Progetto/ })).toBeVisible();
      await expect(list.getByRole('option', { name: /Diario/ })).toHaveCount(0);
      await palette.getByRole('combobox').fill('progetto tag:assente');
      await expect(palette.getByText('Nothing matches.')).toBeVisible();
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('replaces across the vault after a preview and a confirmation', async () => {
    const vault = await prepareLinksVault(context);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const palette = await openPalette(page, 'Control+Shift+H');
      await expect(palette.getByRole('button', { name: 'Replace', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await palette.getByRole('combobox').fill('appunto');
      await palette.getByRole('textbox', { name: 'Replace with' }).fill('promemoria');

      const include = palette.getByRole('checkbox', { name: 'Include Diario' });
      await expect(include).toBeChecked();
      await expect(palette.locator('ins')).toContainText('Un promemoria sul progetto senza link.');
      await palette.getByRole('button', { name: 'Replace all (1)' }).click();

      const confirm = page.getByRole('dialog', { name: 'Replace in the vault?' });
      await confirm.getByRole('button', { name: 'Replace', exact: true }).click();
      await expect(palette.getByRole('status')).toHaveText('Done. Occurrences replaced: 1 · notes updated: 1.');
      await expect.poll(() => vault.read('Diario.md')).toContain('Un promemoria sul progetto senza link.');
      // Untouched notes stay as they were.
      await expect(vault.read('Progetto.md')).resolves.toContain('Il progetto Doku.');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
