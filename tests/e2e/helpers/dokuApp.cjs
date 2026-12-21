const { _electron: electron, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const { promises: fs, mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join, resolve } = require('node:path');

const electronExecutable = require('electron');
const mainEntry = resolve(process.cwd(), 'apps/desktop/out/main/index.js');

function createDokuE2EContext() {
  const rootDir = mkdtempSync(join(tmpdir(), 'doku-e2e-'));
  return {
    rootDir,
    dataDir: join(rootDir, 'data'),
    documentsDir: join(rootDir, 'documents'),
  };
}

/** Local calendar month as `YYYY-MM`, like the app's monthKey(). */
function currentMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

async function prepareDokuProfile(context, settingsPatch = {}) {
  await fs.mkdir(context.dataDir, { recursive: true });
  await fs.mkdir(context.documentsDir, { recursive: true });
  const settings = {
    ...createDefaultSettings(),
    firstRunCompleted: true,
    theme: 'light',
    ...settingsPatch,
  };
  await fs.writeFile(join(context.dataDir, 'settings.json'), JSON.stringify(settings, null, 2), 'utf-8');
}

async function createMarkdownFile(context, fileName, content) {
  const filePath = join(context.documentsDir, fileName);
  await fs.mkdir(dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, 'utf-8');
  return filePath;
}

async function launchDokuApp(context, filePath, options = {}) {
  return launchDokuAppWithEnv(context, buildDokuEnv(context), filePath, options);
}

/**
 * `options.readyLabel` is the accessible name of the document tab list in the
 * profile's language (default: English "Open documents"). `options.skipReady`
 * returns as soon as the window exists (first-run setup has no tab list).
 */
async function launchDokuAppWithEnv(context, env, filePath, options = {}) {
  const app = await electron.launch({
    executablePath: electronExecutable,
    args: [mainEntry, ...(filePath ? [filePath] : [])],
    env: {
      ...env,
      ELECTRON_DISABLE_SECURITY_WARNINGS: 'true',
    },
  });
  const page = await appWindow(app);
  if (!options.skipReady) {
    await waitForWorkspaceReady(page, options.readyLabel);
    await waitForRevealed(app, page);
  }
  return { app, page };
}

/**
 * The app's own window. The splash is a second, small window that cannot take
 * the focus and closes once the app is ready; it may reach Playwright first.
 */
async function appWindow(app, timeoutMs = 30_000) {
  await app.firstWindow();
  const deadline = Date.now() + timeoutMs;
  const running = () => app.process().exitCode === null && app.process().signalCode === null;
  while (Date.now() < deadline && running()) {
    for (const page of app.windows()) {
      if (page.isClosed()) continue;
      const focusable = await app
        .browserWindow(page)
        .then((window) => window.evaluate((win) => win.isFocusable()))
        .catch(() => false);
      if (focusable) return page;
    }
    await app.waitForEvent('window', { timeout: 1000 }).catch(() => undefined);
  }
  await app.close().catch(() => undefined);
  throw new Error('Doku opened no app window (only the splash, or it quit).');
}

/** The window is shown (the splash gave way): until then its page does not animate. */
async function waitForRevealed(app, page) {
  const window = await app.browserWindow(page);
  await expect.poll(() => window.evaluate((win) => win.isVisible())).toBe(true);
}

async function openMarkdownFileInRunningApp(context, filePath) {
  await new Promise((resolvePromise, reject) => {
    const child = spawn(electronExecutable, [mainEntry, filePath], {
      env: buildDokuEnv(context),
      stdio: 'ignore',
    });
    child.once('error', reject);
    child.once('exit', () => resolvePromise());
  });
}

async function closeDokuApp(app) {
  await app.close();
}

/**
 * Replaces the native save dialog in the main process so an export can run
 * unattended and land on a known path.
 */
async function stubSaveDialog(app, filePath) {
  await app.evaluate(async ({ dialog }, target) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: target });
  }, filePath);
}

/** True when the bundled WeasyPrint runtime and Pandoc are both available. */
function hasWeasyExportRuntime() {
  const { spawnSync } = require('node:child_process');
  const { existsSync } = require('node:fs');
  const pythonBin = resolve(
    process.cwd(),
    process.platform === 'win32'
      ? 'build/export-runtime/weasy-python/python.exe'
      : 'build/export-runtime/weasy-python/bin/python',
  );

  if (!existsSync(pythonBin)) {
    return false;
  }

  const runtime = resolve(process.cwd(), 'build/export-runtime');
  const suffix = process.platform === 'win32' ? '.exe' : '';
  if (!existsSync(join(runtime, `latex/bin/pandoc${suffix}`))) {
    return false;
  }

  return spawnSync(pythonBin, ['-c', 'import weasyprint'], {
    env: {
      ...process.env,
      LD_LIBRARY_PATH: join(runtime, 'lib'),
      DYLD_LIBRARY_PATH: join(runtime, 'lib'),
      WEASYPRINT_DLL_DIRECTORIES: join(runtime, 'lib'),
    },
  }).status === 0;
}

/** True when the bundled Pandoc and LuaLaTeX runtime is available. */
function hasLatexExportRuntime() {
  const { existsSync } = require('node:fs');
  const runtime = resolve(process.cwd(), 'build/export-runtime');
  const suffix = process.platform === 'win32' ? '.exe' : '';
  return (
    existsSync(join(runtime, `latex/bin/pandoc${suffix}`)) &&
    existsSync(join(runtime, `latex/bin/lualatex${suffix}`)) &&
    existsSync(join(runtime, 'latexPreamble.tex')) &&
    existsSync(join(runtime, 'tableWidths.lua'))
  );
}

const FIXTURES_DIR = resolve(__dirname, '..', 'fixtures');

/**
 * Copies the fixture vault `tests/e2e/fixtures/<fixtureName>` into the test's
 * temporary folder, so a test can edit, rename or delete notes freely.
 * Returns the vault root and a resolver for paths inside it.
 */
async function openVault(context, fixtureName) {
  if (!/^vault-[a-z0-9-]+$/.test(fixtureName)) {
    throw new Error(`Unknown fixture vault name: ${fixtureName}`);
  }
  const source = join(FIXTURES_DIR, fixtureName);
  const vaultDir = join(context.rootDir, 'vaults', fixtureName);
  await fs.mkdir(dirname(vaultDir), { recursive: true });
  await fs.cp(source, vaultDir, { recursive: true });
  return {
    vaultDir,
    notePath: (relativePath) => join(vaultDir, ...relativePath.split('/')),
  };
}

async function cleanupDokuE2EContext(context) {
  await fs.rm(context.rootDir, { recursive: true, force: true });
}

async function readSettings(context) {
  const raw = await fs.readFile(join(context.dataDir, 'settings.json'), 'utf-8');
  return JSON.parse(raw);
}

async function readLogEntries(context) {
  const logsDir = join(context.dataDir, 'logs');
  let files = [];
  try {
    files = await fs.readdir(logsDir);
  } catch {
    return [];
  }

  const entries = [];
  for (const file of files.filter((name) => name.startsWith('session-') && name.endsWith('.log'))) {
    const raw = await fs.readFile(join(logsDir, file), 'utf-8');
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue;
      entries.push(JSON.parse(line));
    }
  }
  return entries.sort((left, right) => {
    const byTimestamp = String(left.timestamp).localeCompare(String(right.timestamp));
    if (byTimestamp !== 0) return byTimestamp;
    return Number(left.sequence ?? 0) - Number(right.sequence ?? 0);
  });
}

async function waitForWorkspaceReady(page, readyLabel = 'Open documents') {
  await page.getByRole('tablist', { name: readyLabel }).waitFor({ state: 'visible' });
}

function tabIdForPath(filePath) {
  return `file:${filePath}`;
}

function buildDokuEnv(context) {
  return {
    ...process.env,
    DOKU_DATA_DIR: context.dataDir,
    ELECTRON_DISABLE_SECURITY_WARNINGS: 'true',
  };
}

function createDefaultSettings() {
  return {
    language: 'en',
    theme: 'system',
    appZoom: 100,
    customTheme: {
      mode: 'light',
      base: '#F6F3EE',
      surface: '#FDFBF7',
      elevated: '#FFFFFF',
      accent: '#00A3EE',
      accentSoft: '#EEF8FF',
      textPrimary: '#1A1816',
      textSecondary: '#6B6560',
      border: '#E5E0D8',
      focusRing: '#66CBF5',
    },
    typography: {
      profile: 'professional',
      uiFontFamily: 'Inter',
      pdfFontFamily: 'Inter',
      monospaceFontFamily: 'Inter',
      accessibilityFontFamily: 'Inter',
      accessibilityMode: false,
    },
    writingFontFamily: null,
    workspaceQuickActionsVisible: false,
    defaultMarkdownAppPrompt: {
      dismissed: false,
      shown: false,
    },
    firstRunCompleted: false,
    launcher: {
      recentDocuments: [],
      quickResumeId: null,
    },
    // The monthly support appeal was already shown this month: only the
    // tests about it set an earlier month (support-prompt.spec.js).
    supportPrompt: { lastShownMonth: currentMonthKey() },
    workspace: {
      leftPanelWidth: 280,
      rightPanelWidth: 340,
      leftPanelCollapsed: true,
      rightPanelCollapsed: true,
    },
    workspaceViewMode: 'split',
    sessionTabs: [],
    activeSessionTabId: null,
  };
}

/**
 * Runs an entry of the header "More" menu (Save, Save as, Guide,
 * Preferences, About) as the user does: open the menu, pick the item.
 */
async function chooseMoreMenuItem(page, name, moreLabel = 'More') {
  await page.getByRole('button', { name: moreLabel, exact: true }).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
}

module.exports = {
  currentMonthKey,
  chooseMoreMenuItem,
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  hasWeasyExportRuntime,
  hasLatexExportRuntime,
  stubSaveDialog,
  launchDokuApp,
  launchDokuAppWithEnv,
  openMarkdownFileInRunningApp,
  openVault,
  prepareDokuProfile,
  readLogEntries,
  readSettings,
  tabIdForPath,
};
