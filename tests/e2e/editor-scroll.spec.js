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

/** Where the editor is scrolled to: at the top of a note just opened, and at the words being written. */
const LINES = 120;
const pane = (page) => page.locator('.workspace__editor-pane--write .monaco-editor');
const line = (page, text) => pane(page).locator('.view-line').filter({ hasText: text });

test.describe('editor scroll', () => {
  let context;
  let run;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
    await prepareDokuProfile(context, { workspaceViewMode: 'write', defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    const note = (name) => createMarkdownFile(context, `${name}.md`, Array.from({ length: LINES }, (_, i) => `${name} line ${i + 1}.`).join('\n\n'));
    const first = await note('first');
    context.second = await note('second');
    run = await launchDokuApp(context, first);
    await pane(run.page).locator('.view-lines').click();
    await run.page.keyboard.press('Control+End');
    await expect(line(run.page, `first line ${LINES}.`)).toBeInViewport();
  });

  test.afterEach(async () => {
    if (run) await closeDokuApp(run.app);
    await cleanupDokuE2EContext(context);
  });

  test('starts at the top of a note opened for the first time, and comes back to where a note was left', async () => {
    const { page } = run;
    await openMarkdownFileInRunningApp(context, context.second);
    await expect(line(page, 'second line 1.')).toBeInViewport();
    await page.keyboard.press('Control+Shift+Tab');
    await expect(line(page, `first line ${LINES}.`)).toBeInViewport();
  });

  test('goes back to the caret when typing out of its sight', async () => {
    const { page } = run;
    await pane(page).hover();
    // One notch at a time: the editor counts the notches, not their length.
    await expect(async () => {
      for (let notch = 0; notch < 20; notch += 1) await page.mouse.wheel(0, -120);
      await expect(line(page, 'first line 1.')).toBeInViewport({ timeout: 500 });
    }).toPass({ timeout: 30_000 });
    await page.keyboard.type(' WRITTEN');
    await expect(line(page, 'WRITTEN')).toBeInViewport();
  });
});
