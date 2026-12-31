const { dirname, join } = require('node:path');
const fs = require('node:fs/promises');
const { expect, test } = require('@playwright/test');
const {
  chooseMoreMenuItem,
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  launchDokuApp,
  launchDokuAppWithEnv,
  openMarkdownFileInRunningApp,
  prepareDokuProfile,
  readSettings,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * The autosave waits for a pause in the typing. Text typed just before its
 * note leaves the screen, or before the window closes, reaches the disk all
 * the same; when it cannot, the window stays open and says so.
 */

const SETTINGS = { workspaceViewMode: 'write', defaultMarkdownAppPrompt: { dismissed: true, shown: true } };
const tab = (page, name) => page.getByRole('tab', { name, exact: true });
const editor = (page) => page.locator('.workspace__editor-pane--write .monaco-editor .view-lines');

async function typeAtTheEnd(page, text) {
  await editor(page).click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(text);
}

/** Closes the window as its own button does. */
const closeWindow = (app) => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());

async function closeWindowAndWait(app) {
  const closed = app.waitForEvent('close', { timeout: 8_000 });
  await closeWindow(app);
  await closed;
}

test.describe('text typed just before leaving it', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('is saved when another tab comes to the front, and when the window closes', async () => {
    await prepareDokuProfile(context, SETTINGS);
    const first = await createMarkdownFile(context, 'chapter-1.md', '# Chapter 1\n\nBody');
    const second = await createMarkdownFile(context, 'chapter-2.md', '# Chapter 2\n\nBody');
    const { app, page } = await launchDokuApp(context, first);
    await openMarkdownFileInRunningApp(context, second);
    await expect(tab(page, 'Chapter 2')).toHaveAttribute('aria-selected', 'true');

    await typeAtTheEnd(page, ' MARK_LEFT');
    await page.keyboard.press('Control+Shift+Tab');
    await expect(tab(page, 'Chapter 1')).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => fs.readFile(second, 'utf-8')).toBe('# Chapter 2\n\nBody MARK_LEFT');

    await typeAtTheEnd(page, ' MARK_LAST');
    await closeWindowAndWait(app);
    expect(await fs.readFile(first, 'utf-8')).toBe('# Chapter 1\n\nBody MARK_LAST');
    expect(await fs.readFile(second, 'utf-8')).toBe('# Chapter 2\n\nBody MARK_LEFT');
  });

  test('is undone only in its own note, also when the next one has the same text', async () => {
    await prepareDokuProfile(context, SETTINGS);
    const first = await createMarkdownFile(context, 'one.md', 'Same text');
    const second = await createMarkdownFile(context, 'two.md', 'Same text');
    const { app, page } = await launchDokuApp(context, first);
    await openMarkdownFileInRunningApp(context, second);
    await tab(page, 'one').click();
    await typeAtTheEnd(page, ' MARK_ONE');
    await expect.poll(() => fs.readFile(first, 'utf-8')).toBe('Same text MARK_ONE');
    for (let typed = ' MARK_ONE'.length; typed > 0; typed -= 1) await page.keyboard.press('Backspace');
    await expect.poll(() => fs.readFile(first, 'utf-8')).toBe('Same text');

    await tab(page, 'two').click();
    await expect(tab(page, 'two')).toHaveAttribute('aria-selected', 'true');
    await typeAtTheEnd(page, ' MARK_TWO');
    for (let undo = 0; undo < 5; undo += 1) await page.keyboard.press('Control+Z');
    await expect(editor(page)).toHaveText('Same text');
    await closeWindowAndWait(app);
    expect(await fs.readFile(second, 'utf-8')).toBe('Same text');
  });

  test('comes back with its new document when the app opens again', async () => {
    await prepareDokuProfile(context, SETTINGS);
    let run = await launchDokuApp(context, await createMarkdownFile(context, 'chapter-1.md', '# Chapter 1\n'));
    await editor(run.page).click();
    await run.page.keyboard.press('Control+N');
    // Beside the empty one Doku starts with.
    await expect(tab(run.page, 'Untitled document')).toHaveCount(2);
    await expect(tab(run.page, 'Untitled document').last()).toHaveAttribute('aria-selected', 'true');
    await typeAtTheEnd(run.page, 'MARK_DRAFT');
    await closeWindowAndWait(run.app);

    run = await launchDokuApp(context);
    try {
      await expect(editor(run.page)).toHaveText('MARK_DRAFT');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('goes from a property and from a canvas card to their own files', async () => {
    const vault = await prepareLinksVault(context, SETTINGS);
    const write = async (path, content) => {
      const file = join(vault.vaultDir, path);
      await fs.mkdir(dirname(file), { recursive: true });
      await fs.writeFile(file, content, 'utf-8');
      return file;
    };
    // The same property, on the same line, in two notes.
    const first = await write('One.md', '---\nstatus: open\n---\n# One\n');
    const second = await write('Two.md', '---\nstatus: open\n---\n# Two\n');
    const board = await write('Board.canvas', JSON.stringify({ nodes: [{ id: 't1', type: 'text', text: 'Card', x: 0, y: 0, width: 260, height: 140 }], edges: [] }));
    const { app, page } = await launchDokuApp(context, first);
    await waitForIndex(page);
    await openMarkdownFileInRunningApp(context, second);
    await expect(tab(page, 'Two')).toHaveAttribute('aria-selected', 'true');
    const right = page.getByRole('complementary', { name: 'Right panel' });
    await right.getByRole('tab', { name: 'Properties' }).click();
    const status = right.getByRole('region', { name: 'Note', exact: true }).getByLabel('status', { exact: true });

    await status.fill('MARK_TWO');
    await page.keyboard.press('Control+Tab');
    await expect(tab(page, 'Two')).toHaveAttribute('aria-selected', 'false');
    await expect.poll(() => fs.readFile(second, 'utf-8')).toBe('---\nstatus: MARK_TWO\n---\n# Two\n');
    await tab(page, 'One').click();
    await expect(status).toHaveValue('open');

    await page.getByRole('complementary', { name: 'Left panel' }).getByRole('treeitem', { name: /^Board\.canvas/ }).click();
    const card = page.locator('.canvas-node').filter({ hasText: 'Card' });
    await card.dblclick();
    await page.keyboard.press('Control+A');
    await page.keyboard.type('MARK_CARD');
    await closeWindowAndWait(app);
    expect(JSON.parse(await fs.readFile(board, 'utf-8')).nodes[0].text).toBe('MARK_CARD');
    expect(await fs.readFile(first, 'utf-8')).toBe('---\nstatus: open\n---\n# One\n');
  });

  test('of a snippet is saved before the window closes', async () => {
    await prepareDokuProfile(context, { ...SETTINGS, snippets: [{ id: 'sig', name: 'Sign-off', shortcut: null, body: 'Thanks' }] });
    const { app, page } = await launchDokuApp(context, await createMarkdownFile(context, 'chapter-1.md', '# Chapter 1\n'));
    await chooseMoreMenuItem(page, 'Preferences');
    const card = page.locator('.snippet-card');
    await card.getByLabel('Text', { exact: true }).fill('MARK_SNIPPET');
    await closeWindowAndWait(app);
    expect((await readSettings(context)).snippets[0].body).toBe('MARK_SNIPPET');
  });

  test('is saved before the data of Doku is deleted, and nothing of that data comes back', async () => {
    // Only a portable copy keeps all of its data in the folder of the test.
    const appUserDir = join(context.rootDir, 'AppUser');
    await prepareDokuProfile({ ...context, dataDir: appUserDir }, SETTINGS);
    const file = await createMarkdownFile(context, 'chapter-1.md', '# Chapter 1\n\nBody');
    const env = {
      ...process.env,
      PORTABLE_EXECUTABLE_DIR: context.rootDir,
      PORTABLE_EXECUTABLE_FILE: join(context.rootDir, 'Doku.exe'),
      XDG_CONFIG_HOME: join(context.rootDir, 'config'),
    };
    delete env.DOKU_DATA_DIR;
    const { app, page } = await launchDokuAppWithEnv(context, env, file);
    const paths = await page.evaluate(() => window.doku.system.diagnostics());
    expect([paths.appDataDir, paths.electronUserDataDir]).toEqual([appUserDir, join(appUserDir, 'Electron')]);

    await typeAtTheEnd(page, ' MARK_BEFORE');
    await chooseMoreMenuItem(page, 'Preferences');
    await page.getByRole('button', { name: 'Uninstall Preparation' }).click();
    const closed = app.waitForEvent('close');
    await page.getByRole('dialog', { name: 'Delete all Doku data?' }).getByRole('button', { name: 'Delete and close' }).click();
    await closed;
    expect(await fs.readFile(file, 'utf-8')).toBe('# Chapter 1\n\nBody MARK_BEFORE');
    const left = await fs.readdir(appUserDir).catch(() => []);
    expect(left.filter((name) => name !== 'Electron')).toEqual([]);
  });

  test('is not saved while Doku asks whether to close its tab without saving', async () => {
    await prepareDokuProfile(context, SETTINGS);
    const file = await createMarkdownFile(context, 'refused/chapter-1.md', '# Chapter 1\n\nBody');
    const { app, page } = await launchDokuApp(context, file);
    const question = page.getByRole('dialog', { name: 'Close without saving?' });
    const ask = async (text, onDisk) => {
      await typeAtTheEnd(page, text);
      await page.keyboard.press('ControlOrMeta+w');
      await expect(question).toBeVisible();
      // Longer than the pause the autosave waits for.
      await page.waitForTimeout(1_500);
      expect(await fs.readFile(file, 'utf-8')).toBe(onDisk);
    };
    await ask(' MARK_KEPT', '# Chapter 1\n\nBody');
    await question.getByRole('button', { name: 'Keep editing' }).click();
    await expect.poll(() => fs.readFile(file, 'utf-8')).toBe('# Chapter 1\n\nBody MARK_KEPT');
    await ask(' MARK_REFUSED', '# Chapter 1\n\nBody MARK_KEPT');
    await question.getByRole('button', { name: 'Close without saving' }).click();
    await expect(tab(page, 'Chapter 1')).toHaveCount(0);
    await closeDokuApp(app);
    expect(await fs.readFile(file, 'utf-8')).toBe('# Chapter 1\n\nBody MARK_KEPT');
  });

  test('keeps the window open when it cannot be saved, until the person leaves without it', async () => {
    test.skip(process.platform === 'win32', 'a read-only folder does not stop a write on Windows');
    await prepareDokuProfile(context, SETTINGS);
    const file = await createMarkdownFile(context, 'locked/chapter-1.md', '# Chapter 1\n\nBody');
    const { app, page } = await launchDokuApp(context, file);
    await fs.chmod(file, 0o444);
    await fs.chmod(dirname(file), 0o555);
    try {
      await typeAtTheEnd(page, ' MARK_KEPT');
      await closeWindow(app);
      const question = page.getByRole('dialog', { name: 'Close without saving?' });
      await question.getByRole('button', { name: 'Keep Doku open' }).click();
      await expect(question).toBeHidden();
      await expect(editor(page)).toContainText('MARK_KEPT');
      // The question leaves the page a moment before the answer reaches the main process, which until then asks nothing new.
      await expect(async () => {
        await closeWindow(app);
        await expect(question).toBeVisible({ timeout: 2_000 });
      }).toPass({ timeout: 15_000 });
      const closed = app.waitForEvent('close');
      await question.getByRole('button', { name: 'Close without saving' }).click();
      await closed;
      expect(await fs.readFile(file, 'utf-8')).toBe('# Chapter 1\n\nBody');
    } finally {
      await fs.chmod(dirname(file), 0o755);
    }
  });
});
