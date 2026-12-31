const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');

/** The first-run setup in the smallest window: nothing off its side, and no empty page under the card. */
test('the first-run setup fits the smallest window', async () => {
  const context = createDokuE2EContext();
  try {
    const run = await launchDokuApp(context, undefined, { skipReady: true });
    try {
      const { page } = run;
      await expect(page.locator('.wizard')).toBeVisible();
      const window = await run.app.browserWindow(page);
      await window.evaluate((win) => {
        win.unmaximize();
        win.setContentSize(...win.getMinimumSize());
      });
      await expect.poll(() => page.evaluate(() => innerWidth)).toBeLessThan(730);
      for (let step = 1; step <= 4; step += 1) {
        const room = await page.evaluate(() => {
          const root = document.scrollingElement;
          const card = document.querySelector('.wizard__card').getBoundingClientRect();
          return { sideways: root.scrollWidth - innerWidth, below: root.scrollHeight - Math.max(innerHeight, card.bottom + scrollY) };
        });
        expect(room.sideways, `step ${step}: off the side`).toBeLessThanOrEqual(0);
        expect(room.below, `step ${step}: empty page under the card`).toBeLessThan(60);
        if (step < 4) await page.locator('.wizard .doku-button--primary').click();
      }
    } finally {
      await closeDokuApp(run.app);
    }
  } finally {
    await cleanupDokuE2EContext(context);
  }
});
