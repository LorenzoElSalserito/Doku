const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * The caret stays where the user writes: through autosaves while typing, when
 * coming back to a tab, and when the editor is drawn again (another view mode).
 * Before, each of these could put it back on the first line of the note.
 */
test.describe('editor caret', () => {
  test.setTimeout(180_000);
  let context;

  test.beforeEach(() => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('stays on the line being written', async () => {
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    const long = Array.from({ length: 80 }, (_, i) => `Riga ${i + 1} con [[Progetto]] e #tag.`).join('\n\n');
    await vault.write('Lunga.md', `---\nstatus: draft\n---\n# Lunga\n\n${long}\n`);
    const run = await launchDokuApp(context, vault.notePath('Lunga.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      // With nothing selected, copy takes the whole line of the caret.
      const caretLine = async () => {
        await page.keyboard.press('Control+C');
        return (await run.app.evaluate(({ clipboard }) => clipboard.readText())).replace(/\r?\n$/, '');
      };
      // Back in the editor without a click, which would move the caret itself.
      // Monaco takes keys in an EditContext element, or a textarea without one.
      const focusEditor = async () => {
        await page.locator('.workspace__editor-pane--write .monaco-editor').locator('.native-edit-context, textarea.inputarea').first().focus();
        await expect(page.locator('.workspace__editor-pane--write .monaco-editor.focused')).toBeVisible();
      };
      await page.locator('.workspace__editor-pane--write .monaco-editor .view-lines').click();
      await page.keyboard.press('Control+End');

      // Typing across several autosaves, with accents and a link.
      for (let round = 0; round < 8; round += 1) {
        await page.keyboard.press('Enter');
        const words = `parola${round} però è città`;
        await page.keyboard.type(words, { delay: 25 });
        expect(await caretLine()).toBe(words);
        await page.waitForTimeout([150, 1100, 1600][round % 3]);
        expect(await caretLine()).toBe(words);
      }
      await expect.poll(() => vault.read('Lunga.md')).toContain('parola7 però è città');

      // Another tab, then back: the caret is still at the end of the note.
      await page.keyboard.press('Control+O');
      const palette = page.getByRole('dialog', { name: 'Command palette' });
      await palette.getByRole('combobox').fill('Progetto');
      await expect(palette.getByRole('option', { selected: true })).toContainText('Progetto');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('tab', { name: /Progetto/, selected: true })).toBeVisible();
      await page.getByRole('tab', { name: /Lunga/ }).click();
      await expect(page.getByRole('tab', { name: /Lunga/, selected: true })).toBeVisible();
      await focusEditor();
      await page.keyboard.type(' ancora');
      expect(await caretLine()).toBe('parola7 però è città ancora');

      // The editor drawn again (preview only, then back to split).
      await page.getByRole('radio', { name: 'Preview' }).click();
      await page.getByRole('radio', { name: 'Split' }).click();
      await focusEditor();
      await page.keyboard.type(' fine');
      expect(await caretLine()).toBe('parola7 però è città ancora fine');
      await expect.poll(() => vault.read('Lunga.md')).toMatch(/parola7 però è città ancora fine\s*$/);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
