const { promises: fs } = require('node:fs');
const { dirname, join } = require('node:path');
const { prepareDokuProfile } = require('./dokuApp.cjs');

/**
 * A small vault for the K2 link tests, written into the test context, and a
 * profile that reopens it at startup with the `links` flag on (it is not
 * released yet, so it is switched on by hand).
 */
const LINKS_VAULT = {
  'Home.md': '# Home\n\nVedi [[Progetto]] e [[Nuova idea]].\n\nPoi [il diario](Diario.md#Oggi).\n',
  'Progetto.md': '# Progetto\n\nIl progetto Doku.\n\n- Obiettivo principale ^goal\n',
  'Diario.md':
    '# Diario\n\n## Oggi\n\nLavoro sul [[Progetto]].\n\nRivisto il [[progetto|piano]] e ((goal)).\n\nUn appunto sul progetto senza link.\n',
  'Archivio/Vecchio.md': '# Vecchio\n\nNiente di nuovo.\n',
};

async function prepareLinksVault(context, extraSettings = {}) {
  const vaultDir = join(context.rootDir, 'vaults', 'k2');
  for (const [path, content] of Object.entries(LINKS_VAULT)) {
    const file = join(vaultDir, ...path.split('/'));
    await fs.mkdir(dirname(file), { recursive: true });
    await fs.writeFile(file, content, 'utf-8');
  }
  await prepareDokuProfile(context, {
    features: { vault: true, links: true },
    featureReleasesApplied: ['vault', 'links'],
    vault: {
      recent: [{ rootPath: vaultDir, name: 'k2', lastOpenedAt: new Date().toISOString() }],
      lastOpenedPath: vaultDir,
      reopenLastOnStartup: true,
    },
    workspace: { leftPanelWidth: 300, rightPanelWidth: 360, leftPanelCollapsed: false, rightPanelCollapsed: false },
    workspaceViewMode: 'split',
    ...extraSettings,
  });
  return {
    vaultDir,
    notePath: (relativePath) => join(vaultDir, ...relativePath.split('/')),
    read: (relativePath) => fs.readFile(join(vaultDir, ...relativePath.split('/')), 'utf-8'),
    write: (relativePath, content) => fs.writeFile(join(vaultDir, ...relativePath.split('/')), content, 'utf-8'),
  };
}

/** Waits until the vault card says the index is ready. */
async function waitForIndex(page) {
  await page
    .getByRole('complementary', { name: 'Left panel' })
    .getByTestId('vault-index-status')
    .filter({ hasText: 'Index up to date' })
    .waitFor();
}

module.exports = { LINKS_VAULT, prepareLinksVault, waitForIndex };
