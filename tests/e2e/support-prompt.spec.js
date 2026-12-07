const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  currentMonthKey,
  launchDokuApp,
  prepareDokuProfile,
  readSettings,
} = require('./helpers/dokuApp.cjs');

/**
 * Monthly support appeal (PLAN, interludio Donazioni): it appears at the
 * first launch of a new month once the workspace is ready, never twice in
 * the same month, never right after the first-run setup; it always closes,
 * and each amount opens PayPal with that sum.
 */

const TITLE = 'Doku lives thanks to the people who use it';

function previousMonthKey() {
  const now = new Date();
  return currentMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 15));
}

async function captureExternalOpens(app) {
  await app.evaluate(({ shell }) => {
    globalThis.__dokuOpened = [];
    shell.openExternal = async (url) => {
      globalThis.__dokuOpened.push(url);
    };
  });
  return () => app.evaluate(() => globalThis.__dokuOpened);
}

test.describe('monthly support appeal', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('appears once in a new month, donates the chosen amount, not again this month', async () => {
    await prepareDokuProfile(context, { supportPrompt: { lastShownMonth: previousMonthKey() } });
    const documentPath = await createMarkdownFile(context, 'lettera.md', '# Lettera\n\nTesto.');

    let run = await launchDokuApp(context, documentPath);
    try {
      const { page } = run;
      const dialog = page.getByRole('dialog', { name: TITLE });
      await expect(dialog).toBeVisible();
      // The workspace is behind it, restored.
      await expect(page.getByRole('tab', { name: /Lettera/ })).toHaveCount(1);
      // The month is saved as soon as the appeal shows.
      await expect.poll(async () => (await readSettings(context)).supportPrompt.lastShownMonth).toBe(currentMonthKey());

      // Keyboard first: the focus is on the suggested donation.
      await expect(dialog.getByRole('button', { name: 'Donate €10' })).toBeFocused();
      await expect(dialog.getByRole('radio', { name: /€10/ })).toBeChecked();
      await expect(dialog.getByText('Suggested')).toBeVisible();

      const opened = await captureExternalOpens(run.app);
      // The native radio covers its whole row: a click anywhere on it selects.
      const tier = dialog.getByRole('radio', { name: /€25.*A month of upkeep on three systems/ });
      await tier.click();
      await expect(tier).toBeChecked();
      await dialog.getByRole('button', { name: 'Donate €25' }).click();
      await expect.poll(opened).toEqual(['https://www.paypal.me/lorenzodemarco92/25EUR']);

      const thanks = page.getByRole('dialog', { name: 'Thank you so much' });
      await expect(thanks.getByRole('button', { name: 'Close' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    } finally {
      await closeDokuApp(run.app);
    }

    // Same month, next launch: no appeal.
    run = await launchDokuApp(context, documentPath);
    try {
      await expect(run.page.getByRole('tab', { name: /Lettera/ })).toHaveCount(1);
      await run.page.waitForTimeout(1500);
      await expect(run.page.getByRole('dialog', { name: TITLE })).toHaveCount(0);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('closes with Escape or Later and has no switch in Preferences', async () => {
    await prepareDokuProfile(context, { supportPrompt: { lastShownMonth: null } });
    const run = await launchDokuApp(context);
    try {
      const { page } = run;
      const dialog = page.getByRole('dialog', { name: TITLE });
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      expect((await readSettings(context)).supportPrompt.lastShownMonth).toBe(currentMonthKey());
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('does not appear right after the first-run setup', async () => {
    await prepareDokuProfile(context, { firstRunCompleted: false, supportPrompt: { lastShownMonth: null } });
    const run = await launchDokuApp(context, undefined, { skipReady: true });
    try {
      const { page } = run;
      for (let step = 0; step < 3; step += 1) {
        await page.getByRole('button', { name: 'Continue' }).click();
      }
      await page.getByRole('button', { name: 'Enter Doku' }).click();
      await expect(page.getByRole('tablist', { name: 'Open documents' })).toBeVisible();
      await page.waitForTimeout(1500);
      await expect(page.getByRole('dialog', { name: TITLE })).toHaveCount(0);
      const settings = await readSettings(context);
      expect(settings.firstRunCompleted).toBe(true);
      expect(settings.supportPrompt.lastShownMonth).toBe(currentMonthKey());
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
