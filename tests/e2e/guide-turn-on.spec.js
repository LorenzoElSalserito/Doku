const { expect, test } = require('@playwright/test');
const {
  chooseMoreMenuItem,
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  launchDokuApp,
  prepareDokuProfile,
} = require('./helpers/dokuApp.cjs');

const RELEASED = ['vault', 'links', 'search', 'properties', 'outline', 'journal', 'queries', 'templates', 'graph', 'cards', 'canvas', 'pdf', 'history', 'scripts', 'import'];

/**
 * A user who turned the new features off finds them in the Guide's Quick
 * start, turns one on from there, and lands on its step-by-step tutorial.
 */
test.describe('guide, features to turn on', () => {
  let context;

  test.beforeEach(() => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('turns a feature on from the Quick start and shows its tutorial', async () => {
    await prepareDokuProfile(context, { features: {}, featureReleasesApplied: RELEASED });
    const filePath = await createMarkdownFile(context, 'note.md', '# Note\n');
    const run = await launchDokuApp(context, filePath);
    try {
      const { page } = run;
      await chooseMoreMenuItem(page, 'Guide');
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { level: 3, name: 'Quick start' })).toBeVisible();

      const panel = dialog.getByRole('region', { name: 'Features you can turn on' });
      await expect(panel.getByRole('listitem')).toHaveCount(14);
      await panel.getByRole('button', { name: 'Turn on Graph' }).click();

      // Its section opens and its title takes the focus, where the button was.
      await expect(dialog.getByRole('heading', { level: 3, name: 'Graph' })).toBeFocused();
      const steps = dialog.getByRole('region', { name: 'Step by step' });
      await expect(steps.getByRole('listitem')).toHaveCount(5);

      // Saved like Preferences would: the graph, the vault and its links are on.
      await expect
        .poll(async () => {
          const settings = await page.evaluate(() => window.doku.settings.get());
          return { graph: settings.features.graph, vault: settings.features.vault, links: settings.features.links };
        })
        .toEqual({ graph: true, vault: true, links: true });

      // Back to the Quick start: the graph and the vault are no longer offered.
      await dialog.getByRole('button', { name: /Quick start/ }).click();
      await expect(panel.getByRole('button', { name: 'Turn on Graph' })).toHaveCount(0);
      await expect(panel.getByRole('button', { name: 'Turn on Vault, links and references' })).toHaveCount(0);
      await expect(panel.getByRole('listitem')).toHaveCount(12);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
