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
 * The Agenda lists every open task of the vault in date buckets, grouped on
 * request; ticking a task writes its note (or, when that note has unsaved
 * edits, opens it instead). Today's journal ends with the tasks due from
 * other notes, drawn under the preview and never written in the file.
 */

const pad = (value) => String(value).padStart(2, '0');
function day(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date;
}
function iso(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function stamp(date) {
  return `<${iso(date)} ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()]}>`;
}

const RELEASE = () =>
  `# Release\n\n- TODO Ship the beta [#B] #release\n  DEADLINE: ${stamp(day(-1))}\n- TODO Prepare the demo #release\n  SCHEDULED: ${stamp(day(2))}\n- TODO Write the FAQ [#A]\n- DONE Old work\n`;

async function openAgenda(page) {
  await page
    .getByRole('complementary', { name: 'Left panel' })
    .locator('.journal-links')
    .getByRole('button', { name: 'Agenda' })
    .click();
  const agenda = page.getByTestId('agenda');
  await expect(agenda.getByRole('heading', { level: 2, name: 'Agenda' })).toBeFocused();
  return agenda;
}

test.describe('agenda', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('lists open tasks by date, groups them, and completes one in its file', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await vault.write('Release.md', RELEASE());
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const agenda = await openAgenda(page);
      await expect(agenda.getByText('3 open tasks')).toBeVisible();
      await expect(agenda.getByRole('heading', { level: 3 })).toHaveText([/^Overdue/, /^Next 7 days/, /^No date/]);
      const overdue = agenda.getByRole('region', { name: /Overdue/ });
      await expect(overdue.getByRole('button', { name: 'Ship the beta #release' })).toBeVisible();
      await expect(overdue.locator('.task-chip--late')).toContainText('yesterday');

      await agenda.getByRole('radio', { name: 'Priority' }).click();
      await expect(agenda.getByRole('heading', { level: 4 })).toHaveText(['B', 'No priority', 'A']);
      await agenda.getByRole('radio', { name: 'Date' }).click();

      // Ticking writes the note on disk, and the task leaves the list.
      await agenda.getByRole('checkbox', { name: 'Mark as done: Write the FAQ' }).click();
      await expect.poll(() => vault.read('Release.md')).toContain('- DONE Write the FAQ [#A]\n');
      await expect(agenda.getByText('2 open tasks')).toBeVisible();
      await expect(agenda.getByRole('checkbox', { name: 'Mark as done: Write the FAQ' })).toHaveCount(0);

      // A click on the text opens the note at the task.
      await agenda.getByRole('button', { name: 'Prepare the demo #release' }).click();
      await expect(agenda).toHaveCount(0);
      await expect(page.getByRole('tab', { name: /Release/ })).toHaveAttribute('aria-selected', 'true');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('never writes over unsaved edits: the note opens instead', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await vault.write('Release.md', RELEASE());
    await vault.write('Other.md', '- TODO Elsewhere\n');
    const run = await launchDokuApp(context, vault.notePath('Release.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      // The open note is edited in the editor itself: one undoable change.
      let agenda = await openAgenda(page);
      await agenda.getByRole('checkbox', { name: 'Mark as done: Write the FAQ' }).click();
      await expect.poll(() => vault.read('Release.md')).toContain('- DONE Write the FAQ [#A]\n');
      await page.keyboard.press('Escape');

      // Another note with unsaved edits is not written.
      await expect(page.getByTestId('agenda')).toHaveCount(0);
      await page.getByRole('complementary', { name: 'Left panel' }).getByText('Other.md').click();
      await expect(page.getByRole('tab', { name: /Other/ })).toHaveAttribute('aria-selected', 'true');
      await page.locator('.monaco-editor .view-line', { hasText: 'Elsewhere' }).click();
      await page.keyboard.press('End');
      // A tab is saved when it is left; a save that fails keeps the edit unsaved.
      await run.app.evaluate(({ ipcMain }) => {
        const handlers = ipcMain._invokeHandlers;
        const save = handlers.get('documents:save');
        handlers.set('documents:save', () => {
          handlers.set('documents:save', save);
          throw new Error('disk full');
        });
      });
      await page.keyboard.type(' now');
      await page.getByRole('tab', { name: /Release/ }).click();
      expect(await vault.read('Other.md')).toBe('- TODO Elsewhere\n');
      agenda = await openAgenda(page);
      await agenda.getByRole('checkbox', { name: 'Mark as done: Elsewhere' }).click();
      await expect(page.getByText('Other has unsaved changes: complete the task in the open note.')).toBeVisible();
      await expect(page.getByRole('tab', { name: /Other/ })).toHaveAttribute('aria-selected', 'true');
      expect(await vault.read('Other.md')).not.toContain('DONE');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test("ends today's journal with what is due elsewhere, never in the file", async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'preview',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await vault.write('Release.md', RELEASE());
    await fs.mkdir(path.join(vault.vaultDir, 'journals'), { recursive: true });
    const todayPath = `journals/${iso(day(0))}.md`;
    await vault.write(todayPath, `- TODO Call Anna\n  SCHEDULED: ${stamp(day(0))}\n`);
    const run = await launchDokuApp(context, vault.notePath(todayPath));
    try {
      const { page } = run;
      await waitForIndex(page);
      const due = page.getByTestId('preview-scroll').getByTestId('due-tasks');
      await expect(due.getByRole('heading', { name: 'Deadlines and scheduled' })).toBeVisible();
      // Overdue from another note; today's own task is already on the page.
      await expect(due.getByRole('checkbox')).toHaveCount(1);
      await expect(due.getByRole('checkbox', { name: 'Mark as done: Ship the beta #release' })).toBeVisible();
      expect(await vault.read(todayPath)).not.toContain('Ship the beta');
      await due.getByRole('checkbox', { name: 'Mark as done: Ship the beta #release' }).click();
      await expect.poll(() => vault.read('Release.md')).toContain('- DONE Ship the beta [#B] #release\n');
      await expect(due).toHaveCount(0);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
