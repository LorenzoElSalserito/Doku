const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * The editor's insert menus in a vault note: `/` at the start of a line or
 * after a space lists tasks, dates, links, embeds and the formatting bar's
 * blocks, filtered as you type; `<` at the start of a line lists quotes,
 * code and callouts. Nothing opens inside code. They work in document mode.
 */

function editorText(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.monaco-editor .view-line')]
      .sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top))
      .map((line) => line.textContent.replace(/ /g, ' '))
      .join('\n')
      .replace(/\s+$/, ''),
  );
}

function isoDate(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

test.describe('insert menus', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('inserts tasks, dates, embeds and callouts from / and <', async () => {
    const vault = await prepareLinksVault(context, {
      workspaceViewMode: 'write',
      features: { vault: true, links: true, search: true, properties: true, outline: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await vault.write('Menu.md', '- Spesa\n\n```js\nconst a = 1;\n```\n');
    const run = await launchDokuApp(context, vault.notePath('Menu.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const suggestions = page.locator('.suggest-widget .monaco-list-row');
      // A document note: the menus work without outline mode.
      await expect(page.getByRole('button', { name: 'Outline mode' })).toHaveAttribute('aria-pressed', 'false');

      // /todo puts the marker at the start of the block, wherever / was typed.
      await page.locator('.monaco-editor .view-line', { hasText: 'Spesa' }).click();
      await page.keyboard.press('End');
      await page.keyboard.type(' /tod');
      await expect(suggestions.first()).toContainText('Task to do');
      await page.keyboard.press('Enter');
      await expect.poll(() => editorText(page)).toMatch(/^- TODO Spesa\s*\n/);

      // /today writes a link to today's date.
      await page.keyboard.type('/today');
      await expect(suggestions.first()).toContainText("Today's date");
      await page.keyboard.press('Enter');
      await expect.poll(() => editorText(page)).toContain(`- TODO Spesa [[${isoDate(new Date())}]]`);

      // /blockembed, then the block id: the menu reopens on (( for the block.
      await page.keyboard.press('Enter');
      await page.keyboard.type('/blockemb');
      await expect(suggestions.first()).toContainText('Embed a block');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Escape');
      await page.keyboard.type('goal');
      await page.keyboard.press('Escape');
      await expect.poll(() => editorText(page)).toContain('\n{{embed ((goal))}}');

      // < at the start of a line: quotes, code and callouts.
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      await page.keyboard.type('<warn');
      await expect(suggestions.first()).toContainText('Warning callout');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Attenzione');
      await expect.poll(() => editorText(page)).toContain('\n> [!WARNING]\n> Attenzione');

      // Inside code the menu stays closed.
      await page.locator('.monaco-editor .view-line', { hasText: 'const a' }).click();
      await page.keyboard.press('End');
      await page.keyboard.type(' /');
      await page.waitForTimeout(400);
      await expect(page.locator('.suggest-widget.visible')).toHaveCount(0);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
