const fs = require('node:fs/promises');
const { join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  createMarkdownFile,
  launchDokuApp,
  prepareDokuProfile,
  readLogEntries,
} = require('./helpers/dokuApp.cjs');

test.describe('startup logging', () => {
  let context;
  const requiredStartupEvents = [
    'startup:process-created',
    'startup:crash-reporter-started',
    'startup:crash-state-mark-starting',
    'startup:crash-state-loaded',
    'startup:electron-ready',
    'startup:settings-read-started',
    'startup:settings-read-finished',
    'startup:ipc-registration-finished',
    'startup:main-window-create-started',
    'startup:main-window-create-finished',
    'startup:splash-window-created',
    'startup:bootstrap-completed',
    'window:created',
    'window:did-finish-load',
    'renderer:splash-ready',
    'window:show-requested',
    'window:show',
    'renderer:renderer-settings-resolved',
    'renderer:monaco-editor-ready',
    'renderer:app-ready',
    'splash:closed',
    'startup:healthy',
  ];

  test.beforeEach(async () => {
    context = createDokuE2EContext();
    await prepareDokuProfile(context);
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('records the definitive boot path with ordered process metadata', async () => {
    const run = await launchDokuApp(context);

    await expect
      .poll(async () => {
        const events = (await readLogEntries(context)).map((entry) => entry.event);
        return requiredStartupEvents.filter((event) => !events.includes(event));
      })
      .toEqual([]);

    const entries = await readLogEntries(context);
    const first = entries.find((entry) => entry.event === 'startup:process-created');
    expect(first).toMatchObject({
      level: 'info',
      sessionId: expect.any(String),
      sequence: 1,
      process: {
        name: 'main',
        pid: expect.any(Number),
        platform: process.platform,
        arch: process.arch,
        electron: expect.any(String),
        appVersion: expect.any(String),
      },
      context: {
        elapsedSinceProcessStartMs: expect.any(Number),
        rssBytes: expect.any(Number),
        appDataDir: '<data>',
      },
    });

    const sessionIds = new Set(entries.map((entry) => entry.sessionId));
    expect(sessionIds.size).toBe(1);

    const sequences = entries.map((entry) => entry.sequence);
    expect(sequences).toEqual([...sequences].sort((left, right) => left - right));
    expect(new Set(sequences).size).toBe(sequences.length);

    const settingsLoaded = entries.find((entry) => entry.event === 'renderer:renderer-settings-resolved');
    expect(settingsLoaded).toMatchObject({
      context: {
        firstRunCompleted: true,
        recentDocuments: 0,
      },
    });

    const eventIndex = (event) => entries.findIndex((entry) => entry.event === event);
    // The splash window shows while the main window loads hidden, and closes
    // once the main window appears, when the app can be used.
    expect(eventIndex('startup:splash-window-created')).toBeGreaterThan(eventIndex('startup:main-window-create-finished'));
    expect(eventIndex('renderer:splash-ready')).toBeGreaterThan(-1);
    expect(eventIndex('renderer:app-ready')).toBeGreaterThan(eventIndex('renderer:splash-ready'));
    expect(eventIndex('window:show-requested')).toBeGreaterThan(eventIndex('renderer:app-ready'));
    expect(eventIndex('window:show')).toBeGreaterThan(eventIndex('window:show-requested'));
    expect(eventIndex('splash:closed')).toBeGreaterThan(eventIndex('window:show-requested'));
    expect(eventIndex('startup:healthy')).toBeGreaterThan(eventIndex('renderer:app-ready'));

    const showRequested = entries.find((entry) => entry.event === 'window:show-requested');
    expect(showRequested).toMatchObject({
      context: {
        reason: 'renderer-app-ready',
      },
    });
    expect(entries.find((entry) => entry.event === 'splash:closed')).toMatchObject({
      context: { reason: 'renderer-app-ready' },
    });

    const appReady = entries.find((entry) => entry.event === 'renderer:app-ready');
    expect(appReady).toMatchObject({
      context: {
        editor: 'monaco',
        editorGate: 'monaco-ready',
        editorReadiness: 'ready',
      },
    });

    await closeDokuApp(run.app);

    await expect
      .poll(async () => (await readLogEntries(context)).map((entry) => entry.event))
      .toEqual(expect.arrayContaining(['app:before-quit']));
  });

  // The end of the log goes into the bug report.
  test('says nothing about the documents of the person', async () => {
    const path = await createMarkdownFile(context, 'Zeta private.md', '# Omega title\n\nSigma text\n\n![Theta](attachment:Theta.png)\n\n$x\\message{Loading the Lambda}$\n\n```mermaid\nvenn-beta\nset Delta\nset Gamma\nset Theta\nunion Delta,Gamma,Theta\n```\n');
    const { app, page } = await launchDokuApp(context, path);
    await expect(page.getByRole('tab', { name: 'Omega title' })).toBeVisible();
    await expect(page.getByTestId('mermaid-renderer').locator('svg')).toBeVisible({ timeout: 20_000 });
    await page.locator('.monaco-editor .view-lines').first().click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('Kappa');
    await expect.poll(() => fs.readFile(path, 'utf-8')).toContain('Kappa');
    await closeDokuApp(app);

    // The second start restores the tab, whose id is the path of the file.
    const again = await launchDokuApp(context);
    await expect(again.page.getByRole('tab', { name: 'Omega title' })).toBeVisible();
    await expect.poll(async () => (await readLogEntries(context)).filter((entry) => entry.event === 'renderer:workspace-ready').at(-1)?.context.activeTabId)
      .toMatch(/^file:…\/[0-9a-f]{8}\.md$/);
    await closeDokuApp(again.app);

    // Written, so the save is in the log: only what it would say about the note is missing.
    expect((await readLogEntries(context)).map((entry) => entry.event)).toContain('documents:saved');
    const logsDir = join(context.dataDir, 'logs');
    const logs = (await Promise.all((await fs.readdir(logsDir)).filter((name) => name.endsWith('.log')).map((name) => fs.readFile(join(logsDir, name), 'utf-8')))).join('\n');
    expect(logs).not.toMatch(/Zeta|Omega|Sigma|Kappa|Theta|Lambda|Delta|Gamma/);
    // The browser did name the picture that it does not load, and the formula and the diagram did write.
    const said = (await readLogEntries(context)).filter((entry) => entry.event === 'renderer:console-message').map((entry) => entry.context.message);
    expect(said).toContain('Loading the image');
    expect(said.filter((message) => message === '…').length).toBeGreaterThanOrEqual(2);
    expect(logs).not.toContain(context.rootDir);
  });
});
