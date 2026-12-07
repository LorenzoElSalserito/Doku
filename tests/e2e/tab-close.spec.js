const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  launchDokuApp,
  openMarkdownFileInRunningApp,
  prepareDokuProfile,
} = require('./helpers/dokuApp.cjs');

/**
 * Closing tabs selects the neighbour of the closed tab, as in a browser: the
 * one on the right, else the one on the left. Closing a background tab keeps
 * the active one, and a closed document never comes back by itself.
 */

function tab(page, name) {
  return page.getByRole('tab', { name, exact: true });
}

function closeButton(page, name) {
  return page.getByRole('button', { name: `Close document: ${name}`, exact: true });
}

async function chapterTabs(page) {
  const names = await page
    .getByRole('tablist', { name: 'Open documents' })
    .getByRole('tab')
    .evaluateAll((tabs) => tabs.map((element) => element.textContent?.trim() ?? ''));
  return names.filter((name) => name.startsWith('Chapter'));
}

async function expectActive(page, name) {
  await expect(tab(page, name)).toHaveAttribute('aria-selected', 'true');
}

test.describe('tab close', () => {
  let context;
  let run;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
    await prepareDokuProfile(context);
    const files = [];
    for (const n of [1, 2, 3, 4]) {
      files.push(await createMarkdownFile(context, `chapter-${n}.md`, `# Chapter ${n}\n\nBody ${n}`));
    }
    run = await launchDokuApp(context);
    for (const [index, file] of files.entries()) {
      await openMarkdownFileInRunningApp(context, file);
      await expectActive(run.page, `Chapter ${index + 1}`);
    }
    expect(await chapterTabs(run.page)).toEqual(['Chapter 1', 'Chapter 2', 'Chapter 3', 'Chapter 4']);
  });

  test.afterEach(async () => {
    await closeDokuApp(run.app);
    await cleanupDokuE2EContext(context);
  });

  test('closing the active tab selects its right neighbour and keeps the focus', async () => {
    const { page } = run;
    await tab(page, 'Chapter 2').click();
    await expectActive(page, 'Chapter 2');

    await closeButton(page, 'Chapter 2').click();
    await expectActive(page, 'Chapter 3');
    await expect(tab(page, 'Chapter 3')).toBeFocused();
    await expect(page.locator('.markdown-preview').getByRole('heading', { name: 'Chapter 3' })).toBeVisible();
    expect(await chapterTabs(page)).toEqual(['Chapter 1', 'Chapter 3', 'Chapter 4']);
  });

  test('closing the last tab selects its left neighbour', async () => {
    const { page } = run;
    await expectActive(page, 'Chapter 4');
    await closeButton(page, 'Chapter 4').click();
    await expectActive(page, 'Chapter 3');
    expect(await chapterTabs(page)).toEqual(['Chapter 1', 'Chapter 2', 'Chapter 3']);
  });

  test('closing a background tab keeps the active tab and does not reopen anything', async () => {
    const { page } = run;
    await tab(page, 'Chapter 1').click();
    await expectActive(page, 'Chapter 1');

    await closeButton(page, 'Chapter 4').click();
    await closeButton(page, 'Chapter 2').click();
    await expectActive(page, 'Chapter 1');

    // The last opened document (Chapter 4) must not come back on its own.
    await page.waitForTimeout(500);
    expect(await chapterTabs(page)).toEqual(['Chapter 1', 'Chapter 3']);
    await expectActive(page, 'Chapter 1');
  });

  test('middle click closes a tab and Ctrl+W closes the active one', async () => {
    const { page } = run;
    await tab(page, 'Chapter 2').click({ button: 'middle' });
    expect(await chapterTabs(page)).toEqual(['Chapter 1', 'Chapter 3', 'Chapter 4']);
    await expectActive(page, 'Chapter 4');

    await tab(page, 'Chapter 3').click();
    await page.keyboard.press('Control+w');
    await expectActive(page, 'Chapter 4');
    expect(await chapterTabs(page)).toEqual(['Chapter 1', 'Chapter 4']);
  });
});
