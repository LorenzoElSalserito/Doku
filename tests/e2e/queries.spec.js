const fs = require('node:fs/promises');
const { join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  hasWeasyExportRuntime,
  launchDokuApp,
  stubSaveDialog,
} = require('./helpers/dokuApp.cjs');
const { hasPdfTools, readPdfText } = require('./helpers/pdfAudit.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Queries and views: a doku-query block draws its results in the preview as
 * a table whose cells write the property in each note, a kanban whose cards
 * change the grouped property, a calendar whose items change their date; a
 * Logseq `{{query}}` lists its blocks; errors point at the line; "Open as
 * note" makes a saved view listed in the sidebar; the PDF prints the result.
 */

const fence = (lines) => ['```doku-query', ...lines, '```'].join('\n');
const BOOKS = {
  'Books/Dune.md': '---\ntype: book\nstatus: reading\nrating: 5\n---\n# Dune\n',
  'Books/Emma.md': '---\ntype: book\nstatus: todo\nrating: 3\n---\n# Emma\n',
};
const TABLE = fence(['from: notes', 'where:', '  - type = book', 'sort: [title asc]', 'view: table', 'columns: [title, status, rating]', 'title: Books']);
const BOARD = fence(['from: notes', 'where:', '  - type = book', 'view: kanban', 'group: status', 'title: Board']);

async function prepareQueriesVault(context, notes) {
  const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
  for (const [path, content] of Object.entries({ ...BOOKS, ...notes })) {
    await fs.mkdir(join(vault.vaultDir, ...path.split('/').slice(0, -1)), { recursive: true });
    await vault.write(path, content);
  }
  return vault;
}

const preview = (page) => page.locator('.markdown-preview').first();

test.describe('queries', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('a table sorts, and editing a cell writes the property in its note', async () => {
    const vault = await prepareQueriesVault(context, { 'Reading.md': `# Reading\n\n${TABLE}\n` });
    const run = await launchDokuApp(context, vault.notePath('Reading.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const block = preview(page).locator('.query-block');
      await expect(block.getByRole('heading', { name: 'Books' })).toBeVisible();
      await expect(block.getByText('2 results')).toBeVisible();
      const grid = block.getByRole('grid');
      await expect(grid.getByRole('gridcell')).toHaveText(['Dune', 'reading', '5', 'Emma', 'todo', '3']);

      await grid.getByRole('button', { name: 'rating' }).click();
      await expect(grid.getByRole('columnheader', { name: /rating/ })).toHaveAttribute('aria-sort', 'ascending');
      await expect(grid.getByRole('gridcell').first()).toHaveText('Emma');

      // Emma's status: double click, type, Enter.
      await grid.getByRole('gridcell').nth(1).dblclick();
      const input = grid.getByRole('textbox', { name: 'status of Emma' });
      await input.fill('reading');
      await input.press('Enter');
      await expect.poll(() => vault.read('Books/Emma.md')).toBe('---\ntype: book\nstatus: reading\nrating: 3\n---\n# Emma\n');
      await expect(grid.getByRole('gridcell').nth(1)).toHaveText('reading');

      // The keyboard alone: arrows to the rating, Enter, a new number.
      await grid.getByRole('gridcell').nth(1).click();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Control+A');
      await page.keyboard.type('4');
      await page.keyboard.press('Enter');
      await expect.poll(() => vault.read('Books/Emma.md')).toContain('rating: 4\n');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a kanban card and a calendar item move with Alt and the arrows, and the files follow', async () => {
    const vault = await prepareQueriesVault(context, {
      'Board.md': `# Board\n\n${BOARD}\n`,
      'Tasks.md': '# Tasks\n\n- TODO Ship the release\n  SCHEDULED: <2027-03-10 Wed>\n',
      'Plan.md': `# Plan\n\n${fence(['from: tasks', 'view: calendar', 'title: Plan'])}\n\nOpen work:\n{{query (task TODO)}}\n`,
    });
    const run = await launchDokuApp(context, vault.notePath('Board.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const board = preview(page).locator('.query-kanban');
      await expect(board.getByRole('region')).toHaveText([/^reading\s*1/, /^todo\s*1/]);
      await board.getByRole('button', { name: 'Emma' }).focus();
      await page.keyboard.press('Alt+ArrowLeft');
      await expect.poll(() => vault.read('Books/Emma.md')).toContain('status: reading\n');
      await expect(board.getByRole('region', { name: 'status: reading' }).getByRole('button')).toHaveText(['Dune', 'Emma']);
      await expect(board.getByRole('region', { name: 'status: todo' })).toBeVisible();

      await page.getByRole('complementary', { name: 'Left panel' }).getByText('Plan.md').click();
      const calendar = preview(page).locator('.query-calendar');
      await expect(calendar.getByRole('heading', { name: 'March 2027' })).toBeVisible();
      await calendar.getByRole('button', { name: 'Ship the release' }).focus();
      await page.keyboard.press('Alt+ArrowRight');
      await expect.poll(() => vault.read('Tasks.md')).toMatch(/SCHEDULED: <2027-03-11 /);

      // The Logseq macro after a line of text: that text stays, the tasks follow as a list.
      await expect(preview(page).getByText('Open work:')).toBeVisible();
      const list = preview(page).locator('.query-list');
      await expect(list.getByRole('button', { name: 'Ship the release' })).toBeVisible();
      await expect(list.getByRole('heading', { name: /Tasks/ })).toBeVisible();
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('an error names the line, and "Open as note" makes a saved view', async () => {
    const vault = await prepareQueriesVault(context, {
      'Reading.md': `# Reading\n\n${TABLE}\n\n${fence(['from: notes', 'colour: red'])}\n`,
    });
    const run = await launchDokuApp(context, vault.notePath('Reading.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const error = preview(page).locator('.query-block__error');
      await expect(error).toContainText('This query has an error');
      await expect(error).toContainText('Unknown key: colour.');
      await expect(error).toContainText('Line 15, column 1');

      const rail = page.getByRole('complementary', { name: 'Left panel' });
      await expect(rail.getByText('Notes made of one query appear here.')).toBeVisible();
      await preview(page).locator('.query-block').first().getByRole('button', { name: 'Open as note' }).click();
      await expect(page.getByRole('tab', { name: /Books/ })).toHaveAttribute('aria-selected', 'true');
      await expect.poll(() => vault.read('Views/Books.md')).toBe(`# Books\n\n${TABLE}\n`);
      await expect(page.getByText('Saved as Books in the Views folder.')).toBeVisible();
      await expect(rail.locator('.query-views').getByRole('button', { name: 'Books' })).toBeVisible();
      // A saved view does not offer to save itself again.
      await expect(preview(page).locator('.query-block').getByRole('button', { name: 'Open as note' })).toHaveCount(0);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('the PDF prints the result of the query, not its source', async () => {
    test.skip(!hasWeasyExportRuntime(), 'WeasyPrint runtime or Pandoc is not installed.');
    test.skip(!hasPdfTools(), 'poppler-utils (pdftotext/pdfinfo) is required to audit the PDF.');
    test.setTimeout(180_000);
    const vault = await prepareQueriesVault(context, { 'Reading.md': `# Reading\n\n${TABLE}\n` });
    const outputPath = join(context.rootDir, 'reading.pdf');
    const run = await launchDokuApp(context, vault.notePath('Reading.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await expect(preview(page).locator('.query-block').getByText('2 results')).toBeVisible();
      await stubSaveDialog(run.app, outputPath);
      await page.getByRole('button', { name: 'Export' }).click();
      const profiles = page.getByRole('radiogroup', { name: 'PDF profile' });
      await profiles.waitFor({ state: 'visible' });
      await profiles.getByRole('radio', { name: 'Web/print' }).click();
      await page.getByRole('button', { name: 'Export PDF', exact: true }).click();
      await expect(page.getByText('Export completed')).toBeVisible({ timeout: 120_000 });

      const text = readPdfText(outputPath).replace(/\s+/g, ' ');
      expect(text).toContain('Books · 2 results');
      for (const word of ['Title', 'status', 'rating', 'Dune', 'reading', 'Emma', 'todo']) expect(text).toContain(word);
      expect(text).not.toContain('doku-query');
      expect(text).not.toContain('where:');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
