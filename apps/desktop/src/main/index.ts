import { app, BrowserWindow, crashReporter } from 'electron';
import { existsSync, mkdirSync, promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, resolve } from 'node:path';
import {
  IPC_CHANNELS,
  LatexPdfExportService,
  registerDocumentsChannel,
  registerExportChannel,
  WeasyPdfExportService,
  SettingsRepository,
  registerSettingsChannel,
  registerSystemChannel,
  registerVaultChannel,
  SessionLogger,
  serializeErrorForLog,
  registerScriptsChannel,
  registerImportChannel,
  registerVaultExportChannel,
  registerAssistantsChannel,
  ownAppImage,
  keepNoteVersion,
  consoleKind,
} from '@doku/infrastructure';
import { PRODUCT_NAME, RELEASED_FEATURE_FLAGS } from '@doku/application';
import { createVaultHost } from './utilityVaultHost.js';
import {
  findMissingExportRuntimeEntries,
  glibcProblem,
  resolveExportRuntimePaths,
  systemGlibcVersion,
} from './exportRuntime.js';
import { createMainWindow, showMainWindow } from './window.js';
import { saveTextBeforeClose } from './closeGuard.js';
import { createSplashWindow } from './splash.js';
import { CrashStateManager } from './crashState.js';
import { resolvePortableDataPaths } from './portableData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ORIGINAL_USER_DATA_DIR = app.getPath('userData');
const PORTABLE_DATA_PATHS = configurePortableDataPaths();
const ELECTRON_USER_DATA_DIR = app.getPath('userData');
const DOCUMENTS_DATA_DIR = resolveDocumentsDataDir(ELECTRON_USER_DATA_DIR);
const bootstrapStartedAtMs = Date.now();
const logger = new SessionLogger({
  logsDir: join(DOCUMENTS_DATA_DIR, 'logs'),
  processName: 'main',
  appVersion: app.getVersion(),
  ownFolders: [
    { name: 'app', dir: app.getAppPath() },
    // The portable copy for Windows is a folder of the person: beside the program there may be notes.
    { name: 'app', dir: dirname(process.execPath), only: /^(?:locales|resources)\/|^doku(?:\.exe)?$|^[^/]+\.(?:bin|dat|dll|pak|so[.\d]*)$/i },
    { name: 'app', dir: process.resourcesPath },
    { name: 'user-data', dir: ELECTRON_USER_DATA_DIR },
    { name: 'user-data', dir: ORIGINAL_USER_DATA_DIR },
    // A person may keep notes in this folder too.
    { name: 'data', dir: DOCUMENTS_DATA_DIR, only: /^settings\.json/ },
  ],
});
const crashState = new CrashStateManager(DOCUMENTS_DATA_DIR);
const LOG_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const pendingOpenFilePaths = new Set<string>();
let mainWindow: BrowserWindow | null = null;
/** Shown while the main window loads hidden; closed when it appears. */
let splashWindow: BrowserWindow | null = null;
/** Every splash ever made, so no lookup takes one for the app's window, even while it closes. */
const splashWindows = new WeakSet<BrowserWindow>();
/** Reveals the main window if nothing else did: the splash never stays on screen for good. */
let splashTimeoutTimer: NodeJS.Timeout | null = null;
const SPLASH_MAX_MS = 30_000;
let healthyBootstrapTimer: NodeJS.Timeout | null = null;
let mainWindowShowTimer: NodeJS.Timeout | null = null;
let bootstrapMarkedHealthy = false;
let latestRendererEvent: { event: string; context: Record<string, unknown>; at: string } | null =
  null;

if (process.platform === 'linux') {
  app.disableHardwareAcceleration();
  app.commandLine.appendSwitch('disable-gpu');
  app.commandLine.appendSwitch('disable-gpu-compositing');
}

// Opt-in verbose Chromium logging — surfaces GPU/renderer errors that would
// otherwise vanish when launched from a desktop menu (no controlling tty).
// Enable via `DOKU_LOG_VERBOSE=1` before launching.
const VERBOSE_LOGGING = process.env.DOKU_LOG_VERBOSE === '1';
if (VERBOSE_LOGGING) {
  app.commandLine.appendSwitch('enable-logging');
  app.commandLine.appendSwitch('v', '1');
}

app.setName(PRODUCT_NAME);

crashReporter.start({
  submitURL: '',
  uploadToServer: false,
  compress: true,
  productName: PRODUCT_NAME,
});

registerProcessDiagnostics();
registerFileOpenHandlers();

async function bootstrap(): Promise<void> {
  logStartup('process-created', {
    platform: process.platform,
    version: app.getVersion(),
    appDataDir: DOCUMENTS_DATA_DIR,
    electronUserDataDir: ELECTRON_USER_DATA_DIR,
    // A file given on the command line may be named without its folder.
    switches: process.argv.filter((argument) => argument.startsWith('-')),
    isPackaged: app.isPackaged,
    verboseLogging: VERBOSE_LOGGING,
  });
  logStartup('crash-reporter-started', { crashDumpDir: app.getPath('crashDumps') });
  void logCrashpadPendingDumps();
  void archiveStaleCrashpadDumps();
  void logger.pruneOlderThan(LOG_RETENTION_MS);

  logStartup('crash-state-mark-starting');
  await crashState.markBootstrapStarted();
  const safeMode = crashState.isInSafeMode();
  logStartup('crash-state-loaded', { safeMode, ...crashState.snapshot });

  logStartup('electron-when-ready-waiting');
  await app.whenReady();
  logStartup('electron-ready', {
    electronUserDataDir: app.getPath('userData'),
    locale: app.getLocale(),
  });

  const electronUserDataDir = app.getPath('userData');
  logStartup('legacy-user-data-migration-started', {
    sourceDir: ORIGINAL_USER_DATA_DIR,
    targetDir: DOCUMENTS_DATA_DIR,
  });
  if (!PORTABLE_DATA_PATHS) await migrateLegacyUserData(ORIGINAL_USER_DATA_DIR, DOCUMENTS_DATA_DIR);
  logStartup('legacy-user-data-migration-finished');
  const repo = new SettingsRepository({
    userDataDir: DOCUMENTS_DATA_DIR,
    legacyFilePaths: PORTABLE_DATA_PATHS ? [] : [join(ORIGINAL_USER_DATA_DIR, 'settings.json')],
    logger,
    featureReleases: RELEASED_FEATURE_FLAGS,
  });
  // Ensure defaults exist on disk (idempotent).
  logStartup('settings-read-started');
  const startupSettings = await repo.read();
  logStartup('settings-read-finished');

  logStartup('ipc-registration-started');
  const disposeSettings = registerSettingsChannel(repo, logger);
  const disposeSystem = registerSystemChannel({
    appDataDir: DOCUMENTS_DATA_DIR,
    electronUserDataDir,
    cleanupDirs: [DOCUMENTS_DATA_DIR, electronUserDataDir],
    protectedDirs: async () => (await repo.read()).vault.recent.map((vault) => vault.rootPath),
    logger,
    onRendererEvent: (event, context) => {
      latestRendererEvent = { event, context, at: new Date().toISOString() };
      if (event === 'first-frame-ready') {
        logger.info('window:first-frame-ready-ignored-until-bootstrap');
      }
      // The splash window stays until the app can be used; a startup error
      // shows at once, so it is not hidden behind the splash.
      if (event === 'app-ready') {
        revealMainWindow('renderer-app-ready');
      }
      if (
        event === 'renderer-settings-timeout' ||
        event === 'renderer-settings-rejected' ||
        event === 'renderer-app-render-failed' ||
        event === 'renderer-app-error'
      ) {
        revealMainWindow(event);
      }
    },
  });
  const vaultHost = createVaultHost(join(__dirname, 'indexWorker.js'), logger);
  const disposeDocuments = registerDocumentsChannel(repo, {
    userDataDir: DOCUMENTS_DATA_DIR,
    logger,
    keepVersion: (filePath) => keepNoteVersion(vaultHost, filePath),
  });
  const disposeVault = registerVaultChannel(repo, vaultHost, logger);
  const disposeScripts = registerScriptsChannel(vaultHost, join(__dirname, 'scriptWorker.js'), logger);
  const disposeAssistants = registerAssistantsChannel(
    repo,
    {
      source: join(__dirname, 'mcp', 'doku-mcp.cjs'),
      userDataDir: electronUserDataDir,
      dataDir: DOCUMENTS_DATA_DIR,
      execPath: process.execPath,
      appImage: ownAppImage(process),
    },
    logger,
  );
  const disposeImport = registerImportChannel({ tempDir: join(app.getPath('userData'), 'import-scratch'), logger });
  logStartup('ipc-registration-finished');
  logStartup('export-runtime-resolve-started');
  const exportRuntime = resolveExportRuntimePaths(__dirname);
  const missingExportRuntimeEntries = findMissingExportRuntimeEntries(exportRuntime);
  if (app.isPackaged && missingExportRuntimeEntries.length > 0) {
    throw new Error(
      `Bundled export runtime incomplete: ${missingExportRuntimeEntries.join(', ')}`,
    );
  }
  logStartup('export-runtime-resolved', {
    hasPandoc: Boolean(exportRuntime.pandocPath),
    hasLuaLatex: Boolean(exportRuntime.lualatexPath),
    hasWeasyPython: Boolean(exportRuntime.weasyPythonPath),
  });
  const disposeExport = registerExportChannel(
    {
      lualatex: new LatexPdfExportService({
        pandocPath: exportRuntime.pandocPath,
        lualatexPath: exportRuntime.lualatexPath,
        latexRuntimeRoot: exportRuntime.latexRuntimeRoot,
        nativeLibraryDir: exportRuntime.nativeLibraryDir,
        preamblePath: exportRuntime.latexPreamblePath,
        tableFilterPath: exportRuntime.tableFilterPath,
      }),
      weasy: new WeasyPdfExportService({
        printStylesheetPath: exportRuntime.printStylesheetPath,
        weasyScriptPath: exportRuntime.weasyScriptPath,
        pythonExecutablePath: exportRuntime.weasyPythonPath,
        pandocPath: exportRuntime.pandocPath,
        nativeLibraryDir: exportRuntime.nativeLibraryDir,
        pythonHome: exportRuntime.pythonHome,
        pythonPath: exportRuntime.pythonPath,
        tableFilterPath: exportRuntime.tableFilterPath,
      }),
    },
    logger,
    // Asked at the first export, not at startup: the system report takes a moment.
    { runtimeProblem: () => glibcProblem(exportRuntime.requiredGlibc, systemGlibcVersion()) },
  );
  const disposeVaultExport = registerVaultExportChannel(
    vaultHost,
    {
      pandocPath: exportRuntime.pandocPath,
      tableFilterPath: exportRuntime.tableFilterPath,
      fontsDir: join(dirname(exportRuntime.tableFilterPath), 'fonts'),
    },
    logger,
  );

  const preloadPath = join(__dirname, '../preload/index.js');
  const rendererDevUrl = process.env.ELECTRON_RENDERER_URL;
  const rendererFile = join(__dirname, '../renderer/index.html');

  logStartup('main-window-create-started', {
    preloadPath,
    rendererMode: rendererDevUrl ? 'dev-url' : 'file',
  });
  mainWindow = createMainWindow({ preloadPath, rendererDevUrl, rendererFile, safeMode });
  attachWindowDiagnostics(mainWindow);
  saveTextBeforeClose(mainWindow);
  armMainWindowRevealFallback(mainWindow);
  dispatchPendingOpenFiles(mainWindow);
  scheduleHealthyBootstrap();
  logStartup('main-window-create-finished', { safeMode });
  // After the main window, which stays the app's first window.
  splashWindow = createSplashWindow(startupSettings.language);
  splashWindows.add(splashWindow);
  bindSplashToMainWindow(mainWindow);
  splashTimeoutTimer = setTimeout(() => {
    logger.warn('splash:timeout', { elapsedSinceProcessStartMs: Date.now() - bootstrapStartedAtMs });
    revealMainWindow('splash-timeout');
    closeSplash('splash-timeout');
  }, SPLASH_MAX_MS);
  logStartup('splash-window-created', { id: splashWindow.id, bounds: splashWindow.getBounds() });

  app.on('activate', () => {
    logger.info('app:activate', { windowCount: BrowserWindow.getAllWindows().length });
    if (BrowserWindow.getAllWindows().length === 0) {
      logStartup('main-window-recreate-started');
      mainWindow = createMainWindow({ preloadPath, rendererDevUrl, rendererFile, safeMode });
      attachWindowDiagnostics(mainWindow);
      saveTextBeforeClose(mainWindow);
      armMainWindowRevealFallback(mainWindow);
      dispatchPendingOpenFiles(mainWindow);
      logStartup('main-window-recreate-finished');
    }
  });

  app.on('window-all-closed', () => {
    logger.info('app:window-all-closed');
    if (healthyBootstrapTimer) {
      clearTimeout(healthyBootstrapTimer);
      healthyBootstrapTimer = null;
    }
    if (mainWindowShowTimer) {
      clearTimeout(mainWindowShowTimer);
      mainWindowShowTimer = null;
    }
    disposeSettings();
    disposeSystem();
    disposeDocuments();
    disposeExport();
    disposeVault();
    void disposeScripts();
    disposeAssistants();
    disposeImport();
    disposeVaultExport();
    void vaultHost.dispose();
    if (process.platform !== 'darwin') app.quit();
  });

  logStartup('bootstrap-completed');
}

function armMainWindowRevealFallback(window: BrowserWindow): void {
  if (mainWindowShowTimer) {
    clearTimeout(mainWindowShowTimer);
    mainWindowShowTimer = null;
  }

  window.once('ready-to-show', () => {
    mainWindowShowTimer = setTimeout(() => {
      logger.warn('window:main-window-ready-without-app-ready', {
        id: window.id,
        elapsedSinceProcessStartMs: Date.now() - bootstrapStartedAtMs,
      });
      revealMainWindow('main-window-ready-fallback');
    }, 7_500);
  });
}

function revealMainWindow(reason: string): void {
  const window = resolveMainWindow();
  if (!window || window.isDestroyed() || window.isVisible()) {
    closeSplash(reason);
    return;
  }

  if (mainWindowShowTimer) {
    clearTimeout(mainWindowShowTimer);
    mainWindowShowTimer = null;
  }
  logger.info('window:show-requested', {
    id: window.id,
    reason,
    elapsedSinceProcessStartMs: Date.now() - bootstrapStartedAtMs,
  });
  // Sync markers around the native call: if Electron segfaults inside
  // setBounds/maximize/show on Linux/X11, the async writeQueue would lose the
  // last events. writeSync guarantees the markers hit disk.
  logger.writeSync('info', 'window:reveal-begin', { id: window.id, reason });
  showMainWindow(window);
  logger.writeSync('info', 'window:reveal-end', { id: window.id, reason });
  closeSplash(reason);
}

/**
 * The splash goes as soon as the main window shows, whoever shows it, or
 * closes; if the main page dies or fails to load, the window is revealed
 * rather than left hidden behind a splash nobody can close.
 */
function bindSplashToMainWindow(window: BrowserWindow): void {
  // On the next turn: when `revealMainWindow` shows it, it closes the splash itself, with its reason.
  window.once('show', () => setImmediate(() => closeSplash('main-window-shown')));
  window.once('closed', () => closeSplash('main-window-closed'));
  // Only while the splash is up: later, a crash must not bring back a minimized window.
  window.webContents.once('render-process-gone', () => {
    if (splashWindow) revealMainWindow('renderer-gone');
  });
  window.webContents.on('did-fail-load', (_event, _code, _description, _url, isMainFrame) => {
    if (isMainFrame && splashWindow) revealMainWindow('main-frame-load-failed');
  });
}

function closeSplash(reason: string): void {
  if (splashTimeoutTimer) {
    clearTimeout(splashTimeoutTimer);
    splashTimeoutTimer = null;
  }
  const splash = splashWindow;
  splashWindow = null;
  if (!splash || splash.isDestroyed()) return;
  logger.info('splash:closed', { id: splash.id, reason, elapsedSinceProcessStartMs: Date.now() - bootstrapStartedAtMs });
  splash.close();
}

function scheduleHealthyBootstrap(): void {
  if (healthyBootstrapTimer) {
    clearTimeout(healthyBootstrapTimer);
  }
  healthyBootstrapTimer = setTimeout(() => {
    markBootstrapHealthy('timer');
  }, crashState.healthyBootstrapDelayMs);
}

function markBootstrapHealthy(reason: string): void {
  if (bootstrapMarkedHealthy) {
    return;
  }
  bootstrapMarkedHealthy = true;
  if (healthyBootstrapTimer) {
    clearTimeout(healthyBootstrapTimer);
    healthyBootstrapTimer = null;
  }
  try {
    crashState.markBootstrapHealthy();
    logStartup('healthy', { reason, ...crashState.snapshot });
  } catch (err) {
    logger.warn('app:bootstrap-healthy-failed', { reason, error: serializeErrorForLog(err) });
  }
}

function registerFileOpenHandlers(): void {
  const initialOpenFilePath = findMarkdownFilePath(process.argv);
  if (initialOpenFilePath) {
    pendingOpenFilePaths.add(initialOpenFilePath);
  }

  const hasSingleInstanceLock = app.requestSingleInstanceLock();
  if (!hasSingleInstanceLock) {
    logger.info('app:secondary-instance-exit');
    app.quit();
    return;
  }

  app.on('second-instance', (_event, argv) => {
    const filePath = findMarkdownFilePath(argv);
    logger.info('app:second-instance', { filePath });
    if (filePath) {
      pendingOpenFilePaths.add(filePath);
      dispatchPendingOpenFiles(resolveMainWindow());
    }
  });

  app.on('open-file', (event, filePath) => {
    event.preventDefault();
    const markdownPath = findMarkdownFilePath([filePath]);
    logger.info('app:open-file', { filePath: markdownPath });
    if (markdownPath) {
      pendingOpenFilePaths.add(markdownPath);
      dispatchPendingOpenFiles(resolveMainWindow());
    }
  });
}

function resolveMainWindow(): BrowserWindow | null {
  if (mainWindow && !mainWindow.isDestroyed()) {
    return mainWindow;
  }

  const [firstWindow] = BrowserWindow.getAllWindows().filter((window) => !splashWindows.has(window));
  mainWindow = firstWindow ?? null;
  return mainWindow;
}

function dispatchPendingOpenFiles(window: BrowserWindow | null): void {
  if (!window || pendingOpenFilePaths.size === 0) {
    return;
  }

  logger.info('app:file-open-dispatch-started', { count: pendingOpenFilePaths.size });
  if (window.isMinimized()) {
    window.restore();
  }
  // A hidden window is still behind the splash: focusing it could show it early.
  if (window.isVisible()) window.focus();

  const sendOpenRequests = () => {
    for (const filePath of pendingOpenFilePaths) {
      window.webContents.send(IPC_CHANNELS.documentsOpenFileRequest, { filePath });
      logger.info('app:file-open-request-dispatched', { filePath });
    }
    pendingOpenFilePaths.clear();
  };

  if (window.webContents.isLoadingMainFrame()) {
    window.webContents.once('did-finish-load', sendOpenRequests);
    return;
  }

  sendOpenRequests();
}

function findMarkdownFilePath(argv: readonly string[]): string | null {
  for (const arg of argv) {
    const normalized = normalizeFileArgument(arg);
    if (!normalized) {
      continue;
    }

    const extension = extname(normalized).toLowerCase();
    if (extension === '.md' || extension === '.markdown' || extension === '.mdown') {
      return normalized;
    }
  }

  return null;
}

function normalizeFileArgument(arg: string): string | null {
  if (!arg || arg.startsWith('-')) {
    return null;
  }

  try {
    if (arg.startsWith('file://')) {
      return fileURLToPath(arg);
    }
  } catch {
    return null;
  }

  return resolve(arg);
}

function resolveDocumentsDataDir(fallbackDir: string): string {
  if (process.env.DOKU_DATA_DIR) {
    return resolve(process.env.DOKU_DATA_DIR);
  }

  if (PORTABLE_DATA_PATHS) {
    return PORTABLE_DATA_PATHS.rootDir;
  }

  try {
    return join(app.getPath('documents'), PRODUCT_NAME);
  } catch {
    return fallbackDir;
  }
}

function configurePortableDataPaths(): ReturnType<typeof resolvePortableDataPaths> {
  const paths = resolvePortableDataPaths(process.env, {
    platform: process.platform,
    isPackaged: app.isPackaged,
    execPath: process.execPath,
    exists: existsSync,
  });
  if (!paths) {
    return null;
  }

  try {
    for (const path of [
      paths.rootDir,
      paths.electronUserDataDir,
      paths.sessionDataDir,
      paths.crashDumpsDir,
    ]) {
      mkdirSync(path, { recursive: true });
    }
  } catch (error: unknown) {
    // The executable sits in a read-only location (e.g. a mounted ISO or a
    // locked-down folder): fall back to the installed layout instead of
    // refusing to start.
    console.warn(
      `[${PRODUCT_NAME}] portable data folder is not writable, using the user profile instead`,
      error,
    );
    return null;
  }

  app.setPath('userData', paths.electronUserDataDir);
  app.setPath('sessionData', paths.sessionDataDir);
  app.setPath('crashDumps', paths.crashDumpsDir);
  return paths;
}

async function migrateLegacyUserData(sourceDir: string, targetDir: string): Promise<void> {
  if (sourceDir === targetDir) {
    return;
  }

  try {
    await fs.access(sourceDir);
  } catch {
    return;
  }

  await fs.mkdir(targetDir, { recursive: true });
  const entries = ['settings.json', 'autosave-documents'];

  for (const entry of entries) {
    try {
      await fs.cp(join(sourceDir, entry), join(targetDir, entry), {
        recursive: true,
        errorOnExist: false,
        force: false,
      });
      logger.info('app:legacy-user-data-migrated', { entry, sourceDir, targetDir });
    } catch (error: unknown) {
      if (!isNodeError(error) || error.code !== 'ENOENT') {
        logger.warn('app:legacy-user-data-migration-failed', {
          entry,
          error: serializeErrorForLog(error),
        });
      }
    }
  }
}

function attachWindowDiagnostics(window: BrowserWindow): void {
  logger.info('window:created', {
    id: window.id,
    bounds: window.getBounds(),
  });
  window.once('ready-to-show', () => {
    logger.info('window:ready-to-show', {
      id: window.id,
      elapsedSinceProcessStartMs: Date.now() - bootstrapStartedAtMs,
    });
  });
  window.on('show', () => logger.info('window:show', { id: window.id }));
  window.on('closed', () => logger.info('window:closed', { id: window.id }));
  window.webContents.on('did-start-loading', () =>
    logger.info('window:did-start-loading', { id: window.id }),
  );
  window.webContents.on('dom-ready', () => logger.info('window:dom-ready', { id: window.id }));
  window.webContents.on('did-finish-load', () =>
    logger.info('window:did-finish-load', { id: window.id }),
  );
  window.webContents.on(
    'did-fail-load',
    (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      logger.error('window:did-fail-load', {
        id: window.id,
        errorCode,
        errorDescription,
        validatedURL,
        isMainFrame,
      });
    },
  );
  window.webContents.on('preload-error', (_event, preloadPath, error) => {
    logger.error('window:preload-error', {
      id: window.id,
      preloadPath,
      error: serializeErrorForLog(error),
    });
  });
  window.webContents.on('render-process-gone', (_event, details) => {
    logger.error('window:render-process-gone', { id: window.id, ...details, latestRendererEvent });
    void logCrashpadPendingDumps();
  });
  window.webContents.on('unresponsive', () =>
    logger.warn('window:unresponsive', { id: window.id }),
  );
  window.webContents.on('responsive', () => logger.info('window:responsive', { id: window.id }));
  window.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    // Promoted from debug → info so renderer console errors land in session
    // logs without needing a debug build. Filter at consumer side if noisy.
    const consoleLevel = level >= 2 ? 'warn' : 'info';
    logger[consoleLevel]('renderer:console-message', {
      id: window.id,
      level,
      message: consoleKind(message),
      line,
      sourceId,
    });
  });
}

function registerProcessDiagnostics(): void {
  process.on('uncaughtException', (error) => {
    // writeSync first — if this exception is followed by a hard crash the
    // async queue would never drain.
    logger.writeSync('error', 'process:uncaught-exception', {
      error: serializeErrorForLog(error),
    });
    void logger.flush();
  });
  process.on('unhandledRejection', (reason) => {
    logger.writeSync('error', 'process:unhandled-rejection', {
      reason: serializeErrorForLog(reason),
    });
    void logger.flush();
  });
  for (const sig of ['SIGSEGV', 'SIGABRT', 'SIGBUS', 'SIGILL', 'SIGFPE'] as const) {
    try {
      process.on(sig, () => {
        // Native crash signals reach us only if the process hasn't already
        // been terminated by the kernel. Record what we can, then let the
        // default handler run.
        logger.writeSync('error', 'process:signal', { signal: sig });
      });
    } catch {
      // Some signals are not catchable on all platforms; ignore.
    }
  }
  app.on('child-process-gone', (_event, { name: processName, ...details }) => {
    logger.error('app:child-process-gone', { processName, ...details, latestRendererEvent });
    void logCrashpadPendingDumps();
  });
  app.on('render-process-gone', (_event, webContents, details) => {
    logger.error('app:render-process-gone', {
      webContentsId: webContents.id,
      ...details,
      latestRendererEvent,
    });
  });
  app.on('gpu-info-update', () => logger.info('app:gpu-info-update'));
  // Written at once: the app can end before the queue of entries reaches the disk.
  app.on('will-quit', () => {
    logger.writeSync('info', 'app:will-quit');
    markBootstrapHealthy('will-quit');
    void logger.flush();
  });
  app.on('before-quit', () => {
    logger.writeSync('info', 'app:before-quit');
    markBootstrapHealthy('before-quit');
    void logger.flush();
  });
}

async function logCrashpadPendingDumps(): Promise<void> {
  try {
    const pendingDir = join(app.getPath('crashDumps'), 'pending');
    const entries = await fs.readdir(pendingDir);
    const dumps = entries.filter((entry) => entry.endsWith('.dmp'));
    logger.info('app:crashpad-pending-dumps', { count: dumps.length });
  } catch (error: unknown) {
    if (!isNodeError(error) || error.code !== 'ENOENT') {
      logger.warn('app:crashpad-pending-dumps-failed', { error: serializeErrorForLog(error) });
    }
  }
}

// Crashpad keeps .dmp/.meta pairs in the `pending` directory until they are
// uploaded. We start the reporter with `uploadToServer:false`, so they never
// drain on their own. Once the queue grows large, Crashpad's housekeeping
// thread becomes a stability liability (observed: SIGSEGV in browser process
// shortly after window:show on LMDE with 40+ pending dumps). Move stale
// entries to a dated archive under <userdata>/logs/crashpad-archive/ so the
// next boot starts with an empty queue.
const CRASHPAD_ARCHIVE_THRESHOLD = 10;
async function archiveStaleCrashpadDumps(): Promise<void> {
  const pendingDir = join(app.getPath('crashDumps'), 'pending');
  let entries: string[];
  try {
    entries = await fs.readdir(pendingDir);
  } catch (error: unknown) {
    if (isNodeError(error) && error.code === 'ENOENT') return;
    logger.warn('app:crashpad-archive-list-failed', { error: serializeErrorForLog(error) });
    return;
  }

  const artefacts = entries.filter(
    (entry) => entry.endsWith('.dmp') || entry.endsWith('.meta') || entry.endsWith('.lock'),
  );
  const dumps = artefacts.filter((entry) => entry.endsWith('.dmp'));
  if (dumps.length < CRASHPAD_ARCHIVE_THRESHOLD) {
    return;
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const archiveDir = join(DOCUMENTS_DATA_DIR, 'logs', 'crashpad-archive', stamp);
  try {
    await fs.mkdir(archiveDir, { recursive: true });
  } catch (error: unknown) {
    logger.warn('app:crashpad-archive-mkdir-failed', { error: serializeErrorForLog(error) });
    return;
  }

  let archived = 0;
  for (const entry of artefacts) {
    const src = join(pendingDir, entry);
    const dst = join(archiveDir, entry);
    try {
      await fs.rename(src, dst);
      archived += 1;
    } catch (error: unknown) {
      // EXDEV → cross-device, fall back to copy+unlink. Other failures we
      // just skip; pending dump retention is a best-effort cleanup.
      if (isNodeError(error) && error.code === 'EXDEV') {
        try {
          await fs.copyFile(src, dst);
          await fs.rm(src, { force: true });
          archived += 1;
          continue;
        } catch (copyError: unknown) {
          logger.warn('app:crashpad-archive-copy-failed', {
            entry,
            error: serializeErrorForLog(copyError),
          });
        }
      } else {
        logger.warn('app:crashpad-archive-move-failed', {
          entry,
          error: serializeErrorForLog(error),
        });
      }
    }
  }

  logger.info('app:crashpad-archived', {
    archived,
    archiveDir,
    threshold: CRASHPAD_ARCHIVE_THRESHOLD,
  });
}

function isNodeError(err: unknown): err is NodeJS.ErrnoException {
  return err instanceof Error && 'code' in err;
}

if (app.hasSingleInstanceLock()) {
  bootstrap().catch((err) => {
    logger.error('app:fatal-bootstrap-error', { error: serializeErrorForLog(err) });
    console.error(`[${PRODUCT_NAME}] fatal bootstrap error`, err);
    void logger.flush().finally(() => app.exit(1));
  });
}

function logStartup(event: string, context: Record<string, unknown> = {}): void {
  logger.info(`startup:${event}`, {
    elapsedSinceProcessStartMs: Date.now() - bootstrapStartedAtMs,
    rssBytes: process.memoryUsage().rss,
    ...context,
  });
}
