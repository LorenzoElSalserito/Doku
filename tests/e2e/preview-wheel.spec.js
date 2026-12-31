const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/** The wheel over the preview in Split moves the editor, which moves the preview: once, and without a warning in the log. */
test('the wheel over the preview scrolls Split once', async () => {
  const context = createDokuE2EContext();
  try {
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    await vault.write('Lunga.md', `# Lunga\n\n${Array.from({ length: 200 }, (_, i) => `Riga ${i + 1}.`).join('\n\n')}\n`);
    const run = await launchDokuApp(context, vault.notePath('Lunga.md'));
    try {
      const { page } = run;
      const warnings = [];
      page.on('console', (message) => {
        if (/passive event listener/.test(message.text())) warnings.push(message.text());
      });
      await waitForIndex(page);
      const pane = page.locator('.workspace__editor-pane--preview');
      const position = () =>
        page.evaluate(() => {
          const node = document.querySelector('.workspace__preview-scroll');
          return { top: node.scrollTop, share: node.scrollTop / (node.scrollHeight - node.clientHeight) };
        });
      const editorShare = () =>
        page.evaluate(() => {
          const slider = document.querySelector('.monaco-editor .scrollbar.vertical .slider');
          const bar = slider.parentElement;
          return Number.parseFloat(slider.style.top || '0') / (bar.clientHeight - slider.clientHeight);
        });
      await pane.hover();
      for (let i = 0; i < 5; i += 1) {
        await page.mouse.wheel(0, 240);
        await page.waitForTimeout(60);
      }
      await expect.poll(async () => (await position()).top).toBeGreaterThan(100);
      await page.waitForTimeout(400);
      // The two halves are at the same point of the note.
      expect(Math.abs((await position()).share - (await editorShare()))).toBeLessThan(0.03);
      expect(warnings).toEqual([]);
    } finally {
      await closeDokuApp(run.app);
    }
  } finally {
    await cleanupDokuE2EContext(context);
  }
});
