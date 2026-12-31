const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');

/** Choosing a font in the first-run setup changes the letters, never the place of what is on screen. */
for (const [width, height, language] of [[1280, 820, 'en'], [1024, 700, 'it'], [720, 480, 'en'], [720, 480, 'de']]) {
  test(`choosing a font leaves the setup where it is, ${width} by ${height}, ${language}`, async () => {
    const context = createDokuE2EContext();
    try {
      const run = await launchDokuApp(context, undefined, { skipReady: true });
      try {
        const { page } = run;
        await expect(page.locator('.wizard')).toBeVisible();
        const window = await run.app.browserWindow(page);
        await window.evaluate((win, [w, h]) => {
          win.unmaximize();
          win.setContentSize(w, h);
        }, [width, height]);
        await expect.poll(() => page.evaluate(() => innerWidth)).toBe(width);
        await page.locator(`#wizard-lang-${language}`).click();
        for (let step = 0; step < 3 && !(await page.locator('.font-list').count()); step += 1) {
          await page.locator('.wizard .doku-button--primary').click();
        }
        const list = page.locator('.font-list');
        await expect(list).toBeVisible();
        await page.waitForTimeout(600);
        await list.evaluate((element) => element.scrollIntoView({ block: 'nearest' }));
        const place = () =>
          page.evaluate(() => {
            const top = (selector) => Math.round(document.querySelector(selector).getBoundingClientRect().top);
            return { page: Math.round(scrollY), title: top('.wizard__title'), list: top('.font-list'), footer: top('.wizard__footer') };
          });
        const before = await place();
        const moves = [];
        const check = async (what) => {
          await page.waitForTimeout(350);
          const now = await place();
          for (const part of Object.keys(before)) {
            if (Math.abs(now[part] - before[part]) > 1) moves.push(`${what}: ${part} ${before[part]} -> ${now[part]}`);
          }
        };
        const rows = list.locator('.font-row');
        const count = await rows.count();
        for (const index of [1, Math.floor(count / 3), Math.floor(count / 2), count - 1, 0]) {
          await rows.nth(index).evaluate((row, box) => {
            const parent = row.closest('.font-list');
            parent.scrollTop += row.getBoundingClientRect().top - parent.getBoundingClientRect().top - box;
          }, 60);
          await rows.nth(index).click();
          await check(`click on ${(await rows.nth(index).innerText()).split('\n')[0]}`);
        }
        for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'End', 'ArrowUp']) {
          await page.keyboard.press(key);
          await check(`key ${key}`);
        }
        expect(moves).toEqual([]);
      } finally {
        await closeDokuApp(run.app);
      }
    } finally {
      await cleanupDokuE2EContext(context);
    }
  });
}
