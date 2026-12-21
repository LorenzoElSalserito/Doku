const { promises: fs } = require('node:fs');
const { dirname, join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Properties: the right-panel pane edits the front matter with one editor per
 * type, writes only the changed line (undoable from the editor), checks values
 * against the optional vault schema, edits the key:: value lines of the block
 * at the caret, and shows the note's namespace. The preview draws the front
 * matter as a card and block properties as a compact row.
 */

const DOKU_NOTE = [
  '---',
  'status: open # from the kickoff',
  'priority: 2',
  'done: false',
  'tags: [lavoro/clienti]',
  'owner: "[[Progetto]]"',
  '---',
  '# Doku',
  '',
  '- Task one',
  '  due:: 2026-12-01',
  '- Task two',
  '',
].join('\n');

async function writeFiles(vaultDir, files) {
  for (const [path, content] of Object.entries(files)) {
    const file = join(vaultDir, ...path.split('/'));
    await fs.mkdir(dirname(file), { recursive: true });
    await fs.writeFile(file, content, 'utf-8');
  }
}

async function preparePropertiesVault(context, extraSettings) {
  const vault = await prepareLinksVault(context, extraSettings);
  await writeFiles(vault.vaultDir, {
    'Progetti.md': '# Progetti\n',
    'Progetti/Doku.md': DOKU_NOTE,
    'Progetti/Doku/Rilascio.md': '---\nstatus: done\n---\n# Rilascio\n',
    '.doku/config.json': JSON.stringify({ properties: { status: { type: 'text', values: ['open', 'done'] } } }),
  });
  return vault;
}

async function openPropertiesPane(page) {
  const right = page.getByRole('complementary', { name: 'Right panel' });
  await right.getByRole('tab', { name: 'Properties' }).click();
  return right;
}

test.describe('properties pane', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('edits typed front matter, keeps the rest of the text and undoes from the editor', async () => {
    // The default-app question after the first save is covered elsewhere.
    const vault = await preparePropertiesVault(context, {
      workspaceViewMode: 'write',
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    const run = await launchDokuApp(context, vault.notePath('Progetti/Doku.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const right = await openPropertiesPane(page);
      const note = right.getByRole('region', { name: 'Note', exact: true });

      await expect(note.getByRole('combobox', { name: 'status' })).toHaveValue('open');
      await expect(note.getByRole('switch', { name: 'done' })).not.toBeChecked();
      await expect(note.getByRole('button', { name: '#lavoro/clienti' })).toBeVisible();

      // A value outside the schema gets a warning with a readable reason.
      const status = note.getByRole('combobox', { name: 'status' });
      await status.fill('blocked');
      await status.press('Enter');
      await expect(note.getByRole('img', { name: 'Not an allowed value. Allowed: open, done.' })).toBeVisible();

      // The edit lands in the editor buffer: one line changes, the comment stays.
      await status.fill('done');
      await status.press('Enter');
      await note.getByRole('switch', { name: 'done' }).click();
      await page.keyboard.press('Control+S');
      await expect
        .poll(() => vault.read('Progetti/Doku.md'))
        .toBe(DOKU_NOTE.replace('status: open #', 'status: done #').replace('done: false', 'done: true'));
      await expect(note.getByRole('img', { name: /Not an allowed value/ })).toHaveCount(0);

      // A new property: the name is checked, the type comes from the vault.
      await note.getByRole('button', { name: 'Add property' }).click();
      const name = note.getByRole('combobox', { name: 'Property name' });
      await name.fill('Status');
      await name.press('Enter');
      await expect(note.getByRole('alert')).toHaveText('“Status” is already there.');
      await name.fill('reviewer');
      await name.press('Enter');
      await expect(note.getByRole('textbox', { name: 'reviewer' })).toBeFocused();

      // Removing is undoable from the editor, like any other edit.
      await note.getByRole('button', { name: 'Remove priority' }).click();
      await expect(note.getByRole('spinbutton', { name: 'priority' })).toHaveCount(0);
      await page.locator('.monaco-editor .view-line', { hasText: '# Doku' }).click();
      await page.keyboard.press('Control+Z');
      await expect(note.getByRole('spinbutton', { name: 'priority' })).toHaveValue('2');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('edits the block at the caret and shows the namespace', async () => {
    const vault = await preparePropertiesVault(context, { workspaceViewMode: 'write' });
    const run = await launchDokuApp(context, vault.notePath('Progetti/Doku.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const right = await openPropertiesPane(page);
      const block = right.getByRole('region', { name: 'Block at the caret' });
      await expect(block).toContainText('Put the caret in a block to see its properties.');

      // Put the caret on "Task one" (line 10).
      const editor = page.locator('.monaco-editor').first();
      await editor.locator('.view-line', { hasText: 'Task one' }).click();
      await expect(block).toContainText('Task one');
      const due = block.getByRole('textbox', { name: 'due', exact: true });
      await expect(due).toHaveValue('2026-12-01');
      await due.fill('2026-12-24');
      await expect(editor.locator('.view-line', { hasText: 'due:: 2026-12-24' })).toBeVisible();

      await editor.locator('.view-line', { hasText: 'Task two' }).click();
      await expect(block).toContainText('This block has no properties.');

      // Namespace: the parent note opens; the child folder is listed.
      const namespace = right.getByRole('region', { name: 'Namespace' });
      await expect(namespace.getByRole('navigation', { name: 'Where this note sits' })).toContainText('Progetti');
      await namespace.getByRole('button', { name: /Rilascio/ }).click();
      await expect(page.getByRole('tab', { name: /Rilascio/, selected: true })).toBeVisible();
      await expect(right.getByRole('region', { name: 'Note', exact: true }).getByRole('combobox', { name: 'status' })).toHaveValue(
        'done',
      );
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('the preview draws front matter and block properties', async () => {
    const vault = await preparePropertiesVault(context, { workspaceViewMode: 'preview' });
    const run = await launchDokuApp(context, vault.notePath('Progetti/Doku.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const preview = page.locator('.markdown-preview').first();
      const card = preview.locator('dl.markdown-preview__properties');
      await expect(card).toBeVisible();
      await expect(card.locator('dt', { hasText: 'status' })).toBeVisible();
      await expect(card.getByRole('img', { name: 'No' })).toBeVisible();
      await expect(card.getByRole('link', { name: '#lavoro/clienti' })).toBeVisible();
      await expect(preview).not.toContainText('---');
      await expect(preview.locator('.markdown-preview__block-props')).toHaveText(/due\s*2026-12-01/);
      await expect(preview).not.toContainText('due::');

      // A link value opens its note.
      const owner = card.getByRole('link', { name: 'Progetto' });
      await expect(owner).toHaveAttribute('data-link-status', 'resolved');
      await owner.click();
      await expect(page.getByRole('tab', { name: /Progetto/, selected: true })).toBeVisible();
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
