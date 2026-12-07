const { expect, test } = require('@playwright/test');
const { promises: fs } = require('node:fs');
const { join } = require('node:path');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
  openVault,
  prepareDokuProfile,
  readSettings,
} = require('./helpers/dokuApp.cjs');

/**
 * Sprint K1.4: open a folder as vault from the File menu, see the indexing
 * end with the right counts, watch an external change land in the index,
 * and get the vault back at the next start. With the flag off the app is v1.
 */

const PANELS_OPEN = {
  leftPanelWidth: 320,
  rightPanelWidth: 340,
  leftPanelCollapsed: false,
  rightPanelCollapsed: true,
};

async function stubFolderPicker(app, folder) {
  await app.evaluate(async ({ dialog }, target) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [target] });
  }, folder);
}

async function openVaultFromMenu(page) {
  await page.getByRole('button', { name: 'File', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Open vault…' }).click();
}

test.describe('vault open (K1)', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
    // No `features` and no `featureReleasesApplied`: a 0.3.0 profile. The
    // released `vault` flag must switch itself on at the first start.
    await prepareDokuProfile(context, { workspace: PANELS_OPEN });
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('opens vault-small, indexes it, follows the disk and reopens at startup', async () => {
    const { vaultDir } = await openVault(context, 'vault-small');
    let run = await launchDokuApp(context);
    try {
      const { app, page } = run;
      const left = page.getByRole('complementary', { name: 'Left panel' });
      await expect(left.getByTestId('vault-empty')).toBeVisible();
      expect((await readSettings(context)).features.vault).toBe(true);

      await stubFolderPicker(app, vaultDir);
      await openVaultFromMenu(page);

      const card = left.getByTestId('vault-card');
      await expect(card).toBeVisible();
      await expect(card.getByRole('heading', { name: 'vault-small' })).toBeVisible();
      await expect(card.getByTestId('vault-index-status')).toHaveText('Index up to date');
      // 30 fixture notes + README.
      await expect(card.getByTestId('vault-count-notes')).toHaveText('31');
      expect(Number(await card.getByTestId('vault-count-tags').textContent())).toBeGreaterThan(0);
      expect(Number(await card.getByTestId('vault-count-tasks').textContent())).toBeGreaterThan(0);
      await expect(card.getByText('Orphan.md')).toBeVisible();

      // The Files section collapses and expands.
      const filesToggle = card.getByRole('button', { name: 'Files' });
      await filesToggle.click();
      await expect(filesToggle).toHaveAttribute('aria-expanded', 'false');
      await expect(card.getByText('Orphan.md')).toBeHidden();
      await filesToggle.click();
      await expect(card.getByText('Orphan.md')).toBeVisible();

      // A note written by another program lands in the index within a second.
      await fs.writeFile(join(vaultDir, 'From outside.md'), '# From outside\n\n- TODO new task\n');
      await expect(card.getByTestId('vault-count-notes')).toHaveText('32', { timeout: 1500 });
      await expect(card.getByText('From outside.md')).toBeVisible();

      // The shard cache is written next to the notes, never inside them.
      await expect
        .poll(() => fs.access(join(vaultDir, '.doku', 'index', 'manifest.json')).then(() => true, () => false))
        .toBe(true);

      const settings = await readSettings(context);
      expect(settings.vault.lastOpenedPath).toBeTruthy();
      expect(settings.vault.recent[0].name).toBe('vault-small');
    } finally {
      await closeDokuApp(run.app);
    }

    run = await launchDokuApp(context);
    try {
      const card = run.page.getByRole('complementary', { name: 'Left panel' }).getByTestId('vault-card');
      await expect(card.getByRole('heading', { name: 'vault-small' })).toBeVisible();
      await expect(card.getByTestId('vault-count-notes')).toHaveText('32');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('closing the vault returns to the v1 explorer and is not reopened', async () => {
    const { vaultDir } = await openVault(context, 'vault-obsidian');
    let run = await launchDokuApp(context);
    try {
      await stubFolderPicker(run.app, vaultDir);
      await openVaultFromMenu(run.page);
      const left = run.page.getByRole('complementary', { name: 'Left panel' });
      await expect(left.getByTestId('vault-card')).toBeVisible();

      await run.page.getByRole('button', { name: 'File', exact: true }).click();
      await run.page.getByRole('menuitem', { name: 'Close vault' }).click();
      await expect(left.getByTestId('vault-empty')).toBeVisible();
      // The closed vault is offered again among the recent vaults.
      await expect(left.getByRole('button', { name: 'vault-obsidian' })).toBeVisible();
    } finally {
      await closeDokuApp(run.app);
    }

    run = await launchDokuApp(context);
    try {
      const left = run.page.getByRole('complementary', { name: 'Left panel' });
      await expect(left.getByTestId('vault-empty')).toBeVisible();
      await expect(left.getByTestId('vault-card')).toHaveCount(0);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a vault that disappeared shows a readable error and can be removed', async () => {
    const { vaultDir } = await openVault(context, 'vault-logseq');
    await prepareDokuProfile(context, {
      workspace: PANELS_OPEN,
      vault: {
        recent: [{ rootPath: vaultDir, name: 'vault-logseq', lastOpenedAt: '2026-12-01T10:00:00.000Z' }],
        lastOpenedPath: vaultDir,
        reopenLastOnStartup: true,
      },
    });
    await fs.rm(vaultDir, { recursive: true, force: true });

    const run = await launchDokuApp(context);
    try {
      const left = run.page.getByRole('complementary', { name: 'Left panel' });
      const error = left.getByTestId('vault-error');
      await expect(error).toContainText('is no longer available');
      await error.getByRole('button', { name: 'Remove from recents' }).click();
      await expect(error).toHaveCount(0);
      await expect.poll(async () => (await readSettings(context)).vault.recent.length).toBe(0);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('with the vault flag off the app is the v1 app', async () => {
    await prepareDokuProfile(context, {
      workspace: PANELS_OPEN,
      featureReleasesApplied: ['vault'],
      features: { vault: false },
    });
    const run = await launchDokuApp(context);
    try {
      const left = run.page.getByRole('complementary', { name: 'Left panel' });
      await expect(left).toBeVisible();
      await expect(left.getByTestId('vault-empty')).toHaveCount(0);
      await run.page.getByRole('button', { name: 'File', exact: true }).click();
      await expect(run.page.getByRole('menuitem', { name: 'Open vault…' })).toHaveCount(0);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
