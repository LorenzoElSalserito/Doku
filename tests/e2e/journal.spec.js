const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');
const fs = require('node:fs/promises');
const path = require('node:path');

/**
 * Daily notes in a vault: Ctrl/Cmd+Shift+D opens today's note, made from
 * templates/Journal.md under the configured name; the Journal view shows the
 * days newest first and ticks tasks in place; the Calendar pane opens a day.
 */

const pad = (value) => String(value).padStart(2, '0');
function isoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function daysFromToday(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date;
}

test.describe('journal', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test("opens today's note from the template, under the configured name, once", async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await fs.mkdir(path.join(vault.vaultDir, 'templates'), { recursive: true });
    await fs.mkdir(path.join(vault.vaultDir, '.doku'), { recursive: true });
    await vault.write('templates/Journal.md', '- Plan\n- \n');
    await vault.write('.doku/config.json', JSON.stringify({ journal: { format: 'yyyy_MM_dd' } }));
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const today = isoDate(new Date());
      const fileName = today.replace(/-/g, '_');

      await page.keyboard.press('Control+Shift+D');
      await expect(page.getByRole('tab', { name: new RegExp(fileName) })).toBeVisible();
      await expect.poll(() => vault.read(`journals/${fileName}.md`)).toBe('- Plan\n- \n');

      // The second time opens the same note: nothing is written again.
      await vault.write(`journals/${fileName}.md`, '- Written by hand\n');
      await page.getByRole('tab', { name: /Home/ }).click();
      await page.keyboard.press('Control+Shift+D');
      await expect(page.getByRole('tab', { name: new RegExp(fileName) })).toHaveAttribute('aria-selected', 'true');
      expect(await vault.read(`journals/${fileName}.md`)).toBe('- Written by hand\n');
      expect(await fs.readdir(path.join(vault.vaultDir, 'journals'))).toEqual([`${fileName}.md`]);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('shows the days newest first, ticks a task in place and opens a day', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await fs.mkdir(path.join(vault.vaultDir, 'journals'), { recursive: true });
    const yesterday = isoDate(daysFromToday(-1));
    const older = isoDate(daysFromToday(-5));
    await vault.write(`journals/${yesterday}.md`, '- Met the [[Progetto]] team\n- TODO Send the minutes\n');
    await vault.write(`journals/${older}.md`, '- A quiet day\n');
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const sidebar = page.getByRole('complementary', { name: 'Left panel' });
      const opener = sidebar.locator('.journal-links').getByRole('button', { name: 'Journal' });
      await opener.click();

      const view = page.getByTestId('journal');
      await expect(view.getByRole('heading', { level: 2, name: 'Journal' })).toBeFocused();
      await expect(view.getByText('2 daily notes')).toBeVisible();
      // Today has no note yet: a placeholder offers to write it.
      await expect(view.getByRole('button', { name: "Write today's note" })).toBeVisible();
      const days = view.locator('article[data-date]');
      await expect(days).toHaveCount(2);
      await expect(days.nth(0)).toHaveAttribute('data-date', yesterday);
      await expect(days.nth(1)).toHaveAttribute('data-date', older);
      await expect(days.nth(0).getByText('yesterday')).toBeVisible();
      await expect(days.nth(0).getByRole('link', { name: 'Progetto' })).toBeVisible();

      // A tick writes the file of that day.
      await days.nth(0).getByRole('checkbox', { name: 'Mark as done: Send the minutes' }).click();
      await expect.poll(() => vault.read(`journals/${yesterday}.md`)).toBe('- Met the [[Progetto]] team\n- DONE Send the minutes\n');
      await expect(days.nth(0).getByRole('checkbox', { name: 'Mark as not done: Send the minutes' })).toBeChecked();

      // Escape goes back to the editor, focus where it was.
      await page.keyboard.press('Escape');
      await expect(view).toHaveCount(0);
      await expect(opener).toBeFocused();

      // The Calendar pane opens a day's note.
      const inspector = page.getByRole('complementary', { name: 'Right panel' });
      await inspector.getByRole('tab', { name: 'Calendar' }).click();
      const pane = inspector.getByTestId('calendar-pane');
      const day = pane.getByRole('button', { name: new RegExp(`${daysFromToday(-1).getDate()}, ${daysFromToday(-1).getFullYear()}, daily note`) });
      if ((await day.count()) === 0) {
        // Yesterday was in the previous month.
        await pane.getByRole('button', { name: 'Previous month' }).click();
      }
      await day.click();
      await expect(page.getByRole('tab', { name: new RegExp(yesterday) })).toHaveAttribute('aria-selected', 'true');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
