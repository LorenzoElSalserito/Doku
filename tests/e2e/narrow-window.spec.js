const { writeFile } = require('node:fs/promises');
const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault } = require('./helpers/linksVault.cjs');

/** The smallest window Doku opens: the open note, its name and every command stay within reach. */
test.describe('smallest window', () => {
  let context;
  let run;
  let page;
  let vault;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
    vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    run = await launchDokuApp(context, vault.notePath('Home.md'));
    page = run.page;
    const window = await run.app.browserWindow(page);
    await window.evaluate((win) => {
      win.unmaximize();
      win.setContentSize(720, 480);
    });
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(720);
  });

  test.afterEach(async () => {
    if (run) await closeDokuApp(run.app);
    await cleanupDokuE2EContext(context);
  });

  const drawer = () => page.locator('.workspace__panel--left');
  const openDrawer = async () => {
    await page.getByRole('button', { name: 'Expand left panel' }).click();
    await expect(drawer()).toBeVisible();
  };

  test('the open tab shows its name, and what left the bar is in More', async () => {
    const title = page.getByRole('tab', { selected: true }).locator('.workspace-tabs__title');
    await expect(title).toHaveText('Home');
    const whole = await title.evaluate((element) => {
      const strip = element.closest('.workspace-tabs').getBoundingClientRect();
      const box = element.getBoundingClientRect();
      return element.scrollWidth <= element.clientWidth + 1 && box.left >= strip.left && box.right <= strip.right;
    });
    expect(whole).toBe(true);

    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Show quick actions' }).click();
    await expect(page.locator('.workspace__quick-actions')).toBeVisible();
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Export', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Export PDF' })).toBeVisible();
  });

  test('a note or a page opened from the drawer takes its place', async () => {
    await openDrawer();
    await drawer().getByRole('treeitem', { name: /^Diario\.md/ }).click();
    await expect(drawer()).toHaveCount(0);
    await expect(page.getByRole('tab', { selected: true })).toContainText('Diario');

    // The note already open: it was asked for, so the drawer gives way too.
    await openDrawer();
    await drawer().getByRole('treeitem', { name: /^Diario\.md/ }).click();
    await expect(drawer()).toHaveCount(0);

    await openDrawer();
    await drawer().getByRole('button', { name: 'Journal', exact: true }).last().click();
    await expect(page.getByTestId('journal')).toBeVisible();
    await expect(drawer()).toHaveCount(0);
  });

  test('the right panel gives way to a recent note, and a note shown beside ends immersive reading', async () => {
    const panel = page.getByRole('complementary', { name: 'Right panel' });
    await openDrawer();
    await drawer().getByRole('treeitem', { name: /^Diario\.md/ }).click();
    await expect(page.getByRole('tab', { selected: true })).toContainText('Diario');
    await page.getByRole('button', { name: 'Expand right panel' }).click();
    await panel.getByRole('tab', { name: 'Document', exact: true }).click();
    await panel.locator('.workspace__recent-item').filter({ hasText: 'Home' }).click();
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole('tab', { selected: true })).toContainText('Home');

    await page.getByRole('button', { name: 'Immersive mode' }).click();
    await expect(page.locator('.workspace')).toHaveClass(/workspace--immersive/);
    const link = page.locator('.markdown-preview').first().getByRole('link', { name: 'Progetto' });
    await expect(link).toHaveAttribute('data-link-status', 'resolved');
    await link.click({ modifiers: ['Shift'] });
    await expect(page.locator('.workspace')).not.toHaveClass(/workspace--immersive/);
    await expect(panel.getByRole('heading', { name: 'Progetto' }).first()).toBeVisible();
    await panel.getByRole('button', { name: 'Open in a tab' }).click();
    await expect(panel).toHaveCount(0);
  });

  test('the split view gives half of the height to the text and half to the preview', async () => {
    await page.getByRole('radio', { name: 'Split' }).click();
    const height = (selector) => page.locator(selector).evaluate((element) => element.getBoundingClientRect().height);
    await expect.poll(() => height('.workspace__editor-pane--write')).toBeGreaterThan(150);
    await expect.poll(() => height('.workspace__editor-pane--preview')).toBeGreaterThan(150);
    await expect(page.locator('.workspace__editor-pane--write .view-line').first()).toBeInViewport();
  });

  test('a long menu scrolls inside the window, down to its last item', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'More' });
    const bottom = await menu.evaluate((element) => element.getBoundingClientRect().bottom);
    expect(bottom).toBeLessThanOrEqual(480);
    await menu.getByRole('menuitem', { name: 'About' }).click();
    await expect(page.getByRole('dialog', { name: 'Doku', exact: true })).toBeVisible();
  });

  test('a table of a query that fits does not scroll sideways', async () => {
    await writeFile(vault.notePath('Views.md'), '# Views\n\n```doku-query\nfrom: notes\nview: table\ncolumns: [title, status]\n```\n');
    await openDrawer();
    await drawer().getByRole('treeitem', { name: /^Views\.md/ }).click();
    await page.getByRole('radio', { name: 'Preview' }).click();
    const table = page.locator('.query-table');
    await expect(table.getByRole('row').nth(1)).toBeVisible();
    expect(await table.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
  });

  test('a menu that opens lower down also stays inside, with the larger interface', async () => {
    const card = (id, x) => ({ id, type: 'text', text: id, x, y: 0, width: 200, height: 80 });
    await writeFile(vault.notePath('Board.canvas'), JSON.stringify({ nodes: [card('one', 0), card('two', 260)], edges: [] }));
    await openDrawer();
    await drawer().getByRole('treeitem', { name: /^Board/ }).click();
    const canvas = page.getByRole('application', { name: 'Canvas Board: 2 cards and 0 connections.' });
    await expect(canvas).toBeVisible();
    await page.evaluate(() => { document.documentElement.style.fontSize = '150%'; });
    await canvas.focus();
    await page.keyboard.press('Control+a');
    await page.getByRole('button', { name: 'Align', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'Align' });
    const last = menu.getByRole('menuitem').last();
    await last.scrollIntoViewIfNeeded();
    const bottoms = await Promise.all([menu, last].map((item) => item.evaluate((element) => element.getBoundingClientRect().bottom)));
    const edge = await page.locator('.canvas-editor').evaluate((element) => element.getBoundingClientRect().bottom);
    expect(Math.max(...bottoms)).toBeLessThanOrEqual(Math.min(480, edge));
  });

  test('Preferences shows the whole focus outline of its first section', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Preferences' }).click();
    const dialog = page.getByRole('dialog', { name: 'Preferences' });
    await expect(dialog).toBeVisible();
    const room = await dialog.locator('.settings-nav__item').first().evaluate((element) => {
      const item = element.getBoundingClientRect();
      const boxes = [element.closest('ul'), element.closest('.doku-dialog__content')].map((box) => box.getBoundingClientRect());
      return Math.min(...boxes.flatMap((box) => [item.left - box.left, item.top - box.top]));
    });
    // The outline is 2 px wide, 2 px away from the control.
    expect(room).toBeGreaterThanOrEqual(4);
  });

  test('the guide keeps its list beside the text', async () => {
    await page.keyboard.press('F1');
    const dialog = page.getByRole('dialog', { name: 'Guide Center' });
    await expect(dialog).toBeVisible();
    const box = (selector) => dialog.locator(selector).evaluate((element) => element.getBoundingClientRect().toJSON());
    await expect.poll(async () => (await box('.guide-center__content')).height).toBeGreaterThan(200);
    const list = await box('.guide-center__sidebar');
    const text = await box('.guide-center__content');
    expect(text.left).toBeGreaterThanOrEqual(list.right);
    expect(text.width).toBeGreaterThan(list.width);
  });
});
