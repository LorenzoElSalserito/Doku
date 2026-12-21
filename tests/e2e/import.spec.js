const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');
const { buildZip } = require('./helpers/zipFixture.cjs');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const { join, relative } = require('node:path');

/**
 * Import from other apps: a Logseq graph and a Notion archive go through the
 * three steps (source, report, destination), land in a new folder that opens
 * as the vault, and the source is left exactly as it was.
 */

const H = '0123456789abcdef0123456789abcdef';
const R = '11111111111111111111111111111111';

async function writeTree(root, files) {
  for (const [path, content] of Object.entries(files)) {
    const file = join(root, ...path.split('/'));
    await fs.mkdir(join(file, '..'), { recursive: true });
    await fs.writeFile(file, content);
  }
}

async function snapshot(root) {
  const out = {};
  const walk = async (folder) => {
    for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) await walk(path);
      else out[relative(root, path)] = createHash('sha256').update(await fs.readFile(path)).digest('hex');
    }
  };
  await walk(root);
  return out;
}

async function stubPicker(app, path) {
  await app.evaluate(async ({ dialog }, target) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [target] });
  }, path);
}

async function openImport(page) {
  await page.keyboard.press('Control+K');
  const palette = page.getByRole('dialog', { name: 'Command palette' });
  await palette.getByRole('combobox').fill('import notes');
  await expect(palette.getByRole('option', { selected: true })).toContainText('Import notes…');
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Import notes' });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function openNote(page, query, title) {
  await page.keyboard.press('Control+O');
  const palette = page.getByRole('dialog', { name: 'Command palette' });
  await page.keyboard.type(query);
  const option = palette.getByRole('option').first();
  await expect(option).toContainText(title);
  await option.click();
  await expect(page.getByRole('tab', { name: new RegExp(title), selected: true })).toBeVisible();
}

test.describe('import', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('imports a Logseq graph into a new folder, opens it as the vault, and leaves the graph as it was', async () => {
    const vault = await prepareLinksVault(context, {
      features: { vault: true, links: true, import: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    const graph = join(context.rootDir, 'sources', 'graph');
    await writeTree(graph, {
      'logseq/config.edn': '{:journal/page-title-format "MMM do, yyyy" :journal/file-name-format "yyyy_MM_dd" :file/name-format :triple-lowbar}',
      'pages/Projects___Atlas.md': 'status:: active\n\n- The plan for [[Reading list]]\n',
      'pages/Reading.md': 'title:: Reading list\n\n- Books for [[Projects/Atlas]]\n',
      'journals/2026_12_19.md': '- Talked about [[Projects/Atlas]] on [[Dec 18th, 2026]]\n',
      'pages/Old.org': '* An Org page\n',
    });
    const before = await snapshot(graph);
    const destination = join(context.rootDir, 'imported', 'Graph vault');
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { app, page } = run;
      await waitForIndex(page);
      const dialog = await openImport(page);
      await expect(dialog.getByText('Step 1 of 3: Source')).toBeVisible();
      await dialog.getByText('Logseq', { exact: true }).click();
      await expect(dialog.getByRole('radio', { name: /Logseq/ })).toBeChecked();
      await stubPicker(app, graph);
      await dialog.getByRole('button', { name: 'Choose folder…' }).click();
      await expect(dialog.getByText(graph)).toBeVisible();
      await dialog.getByRole('button', { name: 'Next' }).click();

      await expect(dialog.getByText('Step 2 of 3: Report')).toBeVisible();
      await expect(dialog.getByText('Notes', { exact: true }).locator('xpath=following-sibling::dd')).toHaveText('3');
      await expect(dialog.getByText('Daily notes', { exact: true }).locator('xpath=following-sibling::dd')).toHaveText('1');
      const skipped = dialog.getByRole('region', { name: 'Not imported' });
      await expect(skipped.getByText('Org-mode pages, which Doku does not convert: 1')).toBeVisible();
      await dialog.getByRole('button', { name: 'Next' }).click();

      await expect(dialog.getByText('Step 3 of 3: Destination')).toBeVisible();
      await stubPicker(app, destination);
      await dialog.getByRole('button', { name: 'Choose folder…' }).click();
      await dialog.getByRole('button', { name: 'Import' }).click();
      await expect(dialog.getByRole('status')).toHaveText('Imported 3 notes and 0 other files.');
      await dialog.getByRole('button', { name: 'Open the vault' }).click();
      await expect(dialog).toBeHidden();

      await waitForIndex(page);
      await openNote(page, 'Atlas', 'Atlas');
      expect(await fs.readFile(join(destination, 'journals', '2026_12_19.md'), 'utf8')).toBe(
        '- Talked about [[Projects/Atlas]] on [[2026_12_18|Dec 18th, 2026]]\n',
      );
      expect(JSON.parse(await fs.readFile(join(destination, '.doku', 'config.json'), 'utf8'))).toEqual({ journal: { format: 'yyyy_MM_dd' } });
      await expect(fs.stat(join(destination, 'Old.org'))).rejects.toThrow();
      expect(await snapshot(graph)).toEqual(before);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('imports a Notion archive: a full folder is refused, a database becomes notes and a table', async () => {
    const vault = await prepareLinksVault(context, {
      features: { vault: true, links: true, import: true, queries: true, properties: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
      workspaceViewMode: 'preview',
    });
    const archive = join(context.rootDir, 'sources', 'Export.zip');
    await fs.mkdir(join(archive, '..'), { recursive: true });
    await fs.writeFile(
      archive,
      buildZip({
        [`Home ${H}.md`]: `# Home\n\nThe [tasks](Home%20${H}/Tasks%20${R}.csv).\n`,
        [`Home ${H}/Tasks ${R}.csv`]: 'Name,Status\nWrite,Done\n',
        [`Home ${H}/Tasks ${R}_all.csv`]: 'Name,Status,Done\nWrite,Done,Yes\nReview,Doing,No\n',
        [`Home ${H}/Tasks ${R}/Write ${H}.md`]: '# Write\n\nStatus: Done\nDone: Yes\n\nThe draft.\n',
      }),
    );
    const full = join(context.rootDir, 'full');
    await writeTree(full, { 'mine.md': 'mine' });
    const destination = join(context.rootDir, 'empty');
    await fs.mkdir(destination, { recursive: true });
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { app, page } = run;
      await waitForIndex(page);
      const dialog = await openImport(page);
      await dialog.getByText('Notion', { exact: true }).click();
      await stubPicker(app, archive);
      await dialog.getByRole('button', { name: 'Choose archive…' }).click();
      await dialog.getByRole('button', { name: 'Next' }).click();
      await expect(dialog.getByText('Databases', { exact: true }).locator('xpath=following-sibling::dd')).toHaveText('1');
      await expect(dialog.getByText('Database rows without a page, made into notes: 1')).toBeVisible();
      await dialog.getByRole('button', { name: 'Next' }).click();

      await stubPicker(app, full);
      await dialog.getByRole('button', { name: 'Choose folder…' }).click();
      await dialog.getByRole('button', { name: 'Import' }).click();
      await expect(dialog.getByRole('alert')).toContainText('This folder is not empty.');
      expect(await fs.readdir(full)).toEqual(['mine.md']);

      await stubPicker(app, destination);
      await dialog.getByRole('button', { name: 'Choose folder…' }).click();
      await dialog.getByRole('button', { name: 'Import' }).click();
      await expect(dialog.getByRole('status')).toHaveText('Imported 4 notes and 0 other files.');
      await dialog.getByRole('button', { name: 'Open the vault' }).click();

      await waitForIndex(page);
      await openNote(page, 'Tasks', 'Tasks');
      const grid = page.locator('.markdown-preview').first().locator('.query-block').getByRole('grid');
      // Rows sorted by title; the done column is a yes/no property (a check box, no text).
      await expect(grid.getByRole('gridcell')).toHaveText(['Review', 'Doing', '', 'Write', 'Done', '']);
      expect(await fs.readFile(join(destination, 'Home.md'), 'utf8')).toBe('# Home\n\nThe [tasks](Home/Tasks.md).\n');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
