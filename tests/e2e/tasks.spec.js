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
 * Tasks in a vault note: Ctrl/Cmd+Enter cycles the marker of the block (and
 * can be undone), the preview's checkbox edits the open note, `/scheduled`
 * picks a date from a calendar, and the "now" workflow starts at LATER. In
 * split view long lines wrap, so the saved file is checked there.
 */

function editorText(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.monaco-editor .view-line')]
      .sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top))
      .map((line) => line.textContent.replace(/\u00a0/g, ' '))
      .join('\n')
      .replace(/\s+$/, ''),
  );
}

const pad = (value) => String(value).padStart(2, '0');
function stampOf(date) {
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
  return `<${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${day}>`;
}

test.describe('tasks', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('Ctrl+Enter cycles the marker, the preview box ticks it, /scheduled picks a date', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'split',
      // A narrow left panel and no right one: the editor is wide enough for whole lines.
      workspace: { leftPanelWidth: 220, rightPanelWidth: 360, leftPanelCollapsed: false, rightPanelCollapsed: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await vault.write('Tasks.md', '- Call Anna\n  - about the budget\n- [ ] Buy coffee\n\n```\nTODO in code\n```\n');
    const run = await launchDokuApp(context, vault.notePath('Tasks.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const line = (text) => page.locator('.monaco-editor .view-line', { hasText: text }).first();

      // From a child line, the block's own first line changes.
      await line('about the').click();
      await page.keyboard.press('Control+Enter');
      await expect.poll(() => vault.read('Tasks.md')).toMatch(/^- Call Anna\n {2}- TODO about the budget/);
      await line('Call Anna').click();
      await page.keyboard.press('Control+Enter');
      await expect.poll(() => vault.read('Tasks.md')).toMatch(/^- TODO Call Anna\n/);
      await page.keyboard.press('Control+Enter');
      await expect.poll(() => vault.read('Tasks.md')).toMatch(/^- DOING Call Anna\n/);
      await page.keyboard.press('Control+Enter');
      await expect.poll(() => vault.read('Tasks.md')).toMatch(/^- DONE Call Anna\n/);
      await page.keyboard.press('Control+Enter');
      await expect.poll(() => vault.read('Tasks.md')).toMatch(/^- Call Anna\n/);
      await page.keyboard.press('Control+z');
      await expect.poll(() => vault.read('Tasks.md')).toMatch(/^- DONE Call Anna\n/);
      // A GitHub box toggles; code is left alone.
      await line('Buy').click();
      await page.keyboard.press('Control+Enter');
      await expect.poll(() => vault.read('Tasks.md')).toContain('- [x] Buy coffee');
      await line('TODO in').click();
      await page.keyboard.press('Control+Enter');
      await expect.poll(() => vault.read('Tasks.md')).toContain('\nTODO in code\n');

      // The preview's box edits the open note, as an editor change.
      const preview = page.getByTestId('preview-scroll');
      await preview.getByRole('checkbox', { name: 'Mark as not done: Call Anna' }).click();
      await expect.poll(() => vault.read('Tasks.md')).toMatch(/^- TODO Call Anna\n/);
      await preview.getByRole('checkbox', { name: 'Mark as not done: Buy coffee' }).click();
      await expect.poll(() => vault.read('Tasks.md')).toContain('- [ ] Buy coffee');

      // /scheduled opens a calendar on today; the arrow and Enter write tomorrow.
      await line('Call Anna').click();
      await page.keyboard.press('End');
      await page.keyboard.type(' /sched');
      await expect(page.locator('.suggest-widget .monaco-list-row').first()).toContainText('Scheduled');
      await page.keyboard.press('Enter');
      const picker = page.getByRole('dialog', { name: 'Scheduled' });
      await expect(picker).toBeVisible();
      const today = new Date();
      await expect(picker.locator('[aria-current="date"]')).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await expect(picker).toHaveCount(0);
      const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
      await expect
        .poll(() => editorText(page))
        .toMatch(new RegExp(`^- TODO Call Anna\\s*\\n {2}SCHEDULED: ${stampOf(tomorrow).replace(/[<>]/g, '.')}\\n {2}- TODO about`));
      await expect(preview.locator('.task-chip--scheduled time')).toHaveAttribute(
        'datetime',
        `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}`,
      );
      // The caret is back in the editor; Escape on a new picker closes it without writing.
      await page.keyboard.type(' /dead');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog', { name: 'Deadline' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Deadline' })).toHaveCount(0);
      await expect.poll(() => vault.read('Tasks.md')).not.toContain('DEADLINE');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('the "now" workflow starts tasks at LATER', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await fs.mkdir(path.join(vault.vaultDir, '.doku'), { recursive: true });
    await vault.write('.doku/config.json', JSON.stringify({ tasks: { workflow: 'now' } }));
    await vault.write('Later.md', '- Read the report\n');
    const run = await launchDokuApp(context, vault.notePath('Later.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await page.locator('.monaco-editor .view-line', { hasText: 'Read the report' }).click();
      await page.keyboard.press('Control+Enter');
      await expect.poll(() => editorText(page)).toBe('- LATER Read the report');
      await page.keyboard.press('Control+Enter');
      await expect.poll(() => editorText(page)).toBe('- NOW Read the report');
      await page.keyboard.press('Control+Enter');
      await expect.poll(() => editorText(page)).toBe('- DONE Read the report');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
