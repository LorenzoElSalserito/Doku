const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  launchDokuApp,
  prepareDokuProfile,
  readSettings,
} = require('./helpers/dokuApp.cjs');

/**
 * Glow-up B-02: below 1100 px the side panels are drawers above the editor.
 * The editor keeps its width, one drawer at a time, Escape / backdrop /
 * toggle close it and hand the focus back, the saved layout is untouched.
 */
const PANELS_OPEN = {
  leftPanelWidth: 280,
  rightPanelWidth: 340,
  leftPanelCollapsed: false,
  rightPanelCollapsed: false,
};

test.describe('narrow window drawers', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('side panels open over the full-width editor and close back to the toggle', async () => {
    await prepareDokuProfile(context, { workspaceViewMode: 'write', workspace: PANELS_OPEN });
    const documentPath = await createMarkdownFile(context, 'stretta.md', '# Stretta\n\nTesto.');
    const run = await launchDokuApp(context, documentPath);

    try {
      const { page } = run;
      await page.setViewportSize({ width: 960, height: 680 });

      const left = page.getByRole('complementary', { name: 'Left panel' });
      const right = page.getByRole('complementary', { name: 'Right panel' });
      // Saved "open" panels do not cover the editor in a narrow window.
      await expect(left).toHaveCount(0);
      await expect(right).toHaveCount(0);
      await expect(page.locator('.workspace__resize')).toHaveCount(0);

      const editor = page.locator('#workspace-editor');
      const editorWidth = async () => editor.evaluate((element) => element.getBoundingClientRect().width);
      const fullWidth = await editorWidth();
      expect(fullWidth).toBeGreaterThan(960 * 0.9);

      // Open the left drawer from its toggle: it floats, takes the focus.
      const leftToggle = page.getByRole('button', { name: 'Expand left panel' });
      await leftToggle.click();
      await expect(left).toBeVisible();
      await expect(left).toBeFocused();
      await expect(left).toHaveCSS('position', 'absolute');
      await expect(page.locator('.workspace__scrim')).toBeVisible();
      expect(await editorWidth()).toBeCloseTo(fullWidth, 0);

      // Escape closes it and the focus goes back to the toggle.
      await page.keyboard.press('Escape');
      await expect(left).toHaveCount(0);
      await expect(page.locator('.workspace__scrim')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Expand left panel' })).toBeFocused();

      // One drawer at a time: opening the right one replaces the left one.
      await page.getByRole('button', { name: 'Expand left panel' }).click();
      await expect(left).toBeVisible();
      await page.getByRole('button', { name: 'Expand right panel' }).click();
      await expect(left).toHaveCount(0);
      await expect(right).toBeVisible();

      // A click on the backdrop closes it too.
      await page.mouse.click(480, 400);
      await expect(right).toHaveCount(0);

      // The wide layout saved on disk did not change.
      const settings = await readSettings(context);
      expect(settings.workspace.leftPanelCollapsed).toBe(false);
      expect(settings.workspace.rightPanelCollapsed).toBe(false);

      // Back to a wide window: the saved panels are side by side again.
      await page.setViewportSize({ width: 1400, height: 820 });
      await expect(left).toBeVisible();
      await expect(right).toBeVisible();
      await expect(left).not.toHaveCSS('position', 'absolute');
      await expect(page.locator('.workspace__resize')).toHaveCount(2);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
