const fs = require('node:fs/promises');
const { join } = require('node:path');
const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Templates and snippets: `/template` puts a template where the caret is
 * (its properties join the note's front matter, the caret lands on
 * `{{cursor}}`); "New note from template" creates a filled-in note; the
 * daily note takes its template with variables; a snippet runs from its
 * shortcut and from the palette.
 */

const pad = (value) => String(value).padStart(2, '0');
const isoDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const TEMPLATES = {
  'templates/Meeting.md': '---\ntype: meeting\n---\n## {{title}} on {{date}}\n\n- With: {{cursor}}\n- Notes: {{selection}}\n',
  'templates/Journal.md': '# {{date:YYYY}} / {{date:MM}} / {{date:DD}}\n\n- <% today %>\n',
};

async function prepareTemplatesVault(context, settings = {}) {
  const vault = await prepareLinksVault(context, {
    workspaceViewMode: 'write',
    defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    ...settings,
  });
  await fs.mkdir(join(vault.vaultDir, 'templates'), { recursive: true });
  for (const [path, content] of Object.entries(TEMPLATES)) await vault.write(path, content);
  await vault.write('Standup.md', '# Standup\n\nAgenda\n');
  return vault;
}

const line = (page, text) => page.locator('.monaco-editor .view-line', { hasText: text }).first();

test.describe('templates and snippets', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('/template inserts a template at the caret, with its properties and its cursor', async () => {
    const vault = await prepareTemplatesVault(context);
    const run = await launchDokuApp(context, vault.notePath('Standup.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await line(page, 'Agenda').click();
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      await page.keyboard.type('/templ');
      await expect(page.locator('.suggest-widget .monaco-list-row').first()).toContainText('Template');
      await page.keyboard.press('Enter');

      const dialog = page.getByRole('dialog', { name: 'Insert template' });
      await expect(dialog.getByRole('option')).toHaveText([/^Journal/, /^Meeting/]);
      await dialog.getByRole('combobox', { name: 'Find a template' }).fill('meet');
      await expect(dialog.getByRole('heading', { name: `Standup on ${isoDate(new Date())}` })).toBeVisible();
      await page.keyboard.press('Enter');
      await expect(dialog).toBeHidden();

      await page.keyboard.type('Ana');
      await expect
        .poll(() => vault.read('Standup.md'))
        .toBe(`---\ntype: meeting\n---\n# Standup\n\nAgenda\n## Standup on ${isoDate(new Date())}\n\n- With: Ana\n- Notes: \n\n`);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('"New note from template" creates the note filled in and opens it', async () => {
    const vault = await prepareTemplatesVault(context);
    const run = await launchDokuApp(context, vault.notePath('Standup.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await page.keyboard.press('Control+K');
      const palette = page.getByRole('dialog', { name: 'Command palette' });
      await palette.getByRole('combobox').fill('new note from template');
      await expect(palette.getByRole('option', { selected: true })).toContainText('New note from template');
      await page.keyboard.press('Enter');

      const dialog = page.getByRole('dialog', { name: 'New note from template' });
      await expect(dialog.getByText('In the vault root')).toBeVisible();
      await dialog.getByRole('textbox', { name: 'Name of the note' }).fill('Kickoff');
      await dialog.getByRole('option', { name: /Meeting/ }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole('tab', { name: /Kickoff/ })).toBeVisible();
      expect(await vault.read('Kickoff.md')).toBe(`---\ntype: meeting\n---\n## Kickoff on ${isoDate(new Date())}\n\n- With: \n- Notes: \n`);

      // The same name again is refused, in the dialog.
      await page.keyboard.press('Control+K');
      await palette.getByRole('combobox').fill('new note from template');
      await expect(palette.getByRole('option', { selected: true })).toContainText('New note from template');
      await page.keyboard.press('Enter');
      await dialog.getByRole('textbox', { name: 'Name of the note' }).fill('Kickoff');
      await page.keyboard.press('Enter');
      await expect(dialog.getByRole('status')).toHaveText('A note with this name already exists here.');
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('the daily note fills its template, and a snippet runs from its shortcut and the palette', async () => {
    const vault = await prepareTemplatesVault(context, {
      snippets: [{ id: 'sig', name: 'Sign-off', shortcut: 'Mod+Alt+J', body: 'Thanks, {{cursor}}— {{vault}}' }],
    });
    const run = await launchDokuApp(context, vault.notePath('Standup.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const today = new Date();
      await page.keyboard.press('Control+Shift+D');
      const daily = `journals/${isoDate(today)}.md`;
      await expect
        .poll(() => vault.read(daily).catch(() => ''))
        .toBe(`# ${today.getFullYear()} / ${pad(today.getMonth() + 1)} / ${pad(today.getDate())}\n\n- [[${isoDate(today)}]]\n`);

      await page.getByRole('complementary', { name: 'Left panel' }).getByText('Standup.md').click();
      await line(page, 'Agenda').click();
      await page.keyboard.press('End');
      await page.keyboard.press('Control+Alt+J');
      await page.keyboard.type('Ana ');
      await expect.poll(() => vault.read('Standup.md')).toBe('# Standup\n\nAgendaThanks, Ana — k2\n');

      await page.keyboard.press('End');
      await page.keyboard.press('Control+K');
      const palette = page.getByRole('dialog', { name: 'Command palette' });
      await palette.getByRole('combobox').fill('sign-off');
      await expect(palette.getByRole('option').first()).toContainText('Sign-off');
      await page.keyboard.press('Enter');
      await expect.poll(() => vault.read('Standup.md')).toBe('# Standup\n\nAgendaThanks, Ana — k2Thanks, — k2\n');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
