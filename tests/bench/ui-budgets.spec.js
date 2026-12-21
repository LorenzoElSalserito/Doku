const { promises: fs } = require('node:fs');
const { dirname, join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
  prepareDokuProfile,
} = require('../e2e/helpers/dokuApp.cjs');

/**
 * Interface budgets for large vaults, measured in the built app.
 *
 * - a note with 50 embeds and 5 queries draws its preview in under 1.2 s the
 *   first time it opens, and in under 300 ms when its tab comes back;
 * - a 2,000-row query table keeps only the visible rows in the page and
 *   scrolls without long frames;
 * - a 5,000-note graph is laid out off the main thread and drawn a slice at
 *   a time: the interface never freezes for long while it appears;
 * - a 500-card canvas opens and pans smoothly;
 * - opening a 10,000-note vault does not delay the first window, and the app
 *   stays under 600 MB once the index is ready (proportional set size, so
 *   the pages Electron's processes share are counted once).
 *
 * Each budget prints its measure, so a run shows the margin as well as the
 * verdict. DOKU_BENCH_SLACK (default 1) multiplies every time budget, for slow
 * shared runners; the memory budget never moves.
 */

const SLACK = Number(process.env.DOKU_BENCH_SLACK ?? 1) || 1;
const BUDGET = {
  previewMs: 300 * SLACK,
  longFrameMs: 120 * SLACK,
  graphLongTaskMs: 400 * SLACK,
  graphDrawnMs: 10_000 * SLACK,
  canvasOpenMs: 1_500 * SLACK,
  startupExtraMs: 1_000 * SLACK,
  memoryMb: 600,
};
const STATUSES = ['todo', 'doing', 'review', 'done'];

function report(name, value, budget, unit = 'ms') {
  const line = `[bench] ${name}: ${Math.round(value)} ${unit} (budget ${Math.round(budget)} ${unit})`;
  console.log(line);
  test.info().annotations.push({ type: 'bench', description: line });
}

/** `count` linked notes under n/, each with properties the queries read. */
function noteFiles(count) {
  const files = {};
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count;
    const far = (index * 7 + 3) % count;
    files[`n/Note ${index}.md`] =
      `---\ntype: item\nstatus: ${STATUSES[index % STATUSES.length]}\nrank: ${index}\ntags: [bench, group${index % 10}]\n---\n` +
      `# Note ${index}\n\nLinks to [[Note ${next}]] and [[Note ${far}]].\n\n- TODO task of note ${index}\n- A block of note ${index} ^b${index}\n`;
  }
  return files;
}

const fence = (lines) => ['```doku-query', ...lines, '```'].join('\n');

function benchNotes() {
  const embeds = Array.from({ length: 50 }, (_, index) => `![[Note ${index * 3}]]`).join('\n\n');
  const queries = Array.from({ length: 5 }, (_, index) =>
    fence(['from: notes', 'where:', `  - status = ${STATUSES[index % STATUSES.length]}`, 'sort: [rank asc]', 'view: list', 'limit: 20']),
  ).join('\n\n');
  const nodes = Array.from({ length: 500 }, (_, index) => ({
    id: `c${index}`,
    type: 'text',
    text: `Card ${index}`,
    x: (index % 25) * 260,
    y: Math.floor(index / 25) * 160,
    width: 220,
    height: 120,
  }));
  const edges = nodes.slice(1).map((node, index) => ({ id: `e${index}`, fromNode: `c${index}`, toNode: node.id }));
  return {
    'Embeds.md': `# Embeds\n\n${embeds}\n\n${queries}\n`,
    'Table.md': `# Table\n\n${fence(['from: notes', 'where:', '  - type = item', 'sort: [rank asc]', 'view: table', 'columns: [title, status, rank]', 'limit: 2000'])}\n`,
    'Board.canvas': JSON.stringify({ nodes, edges }),
  };
}

async function writeVault(context, name, files) {
  const vaultDir = join(context.rootDir, 'vaults', name);
  for (const [path, content] of Object.entries(files)) {
    const file = join(vaultDir, ...path.split('/'));
    await fs.mkdir(dirname(file), { recursive: true });
    await fs.writeFile(file, content, 'utf-8');
  }
  return vaultDir;
}

async function profileFor(context, vaultDir) {
  await prepareDokuProfile(context, {
    defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    ...(vaultDir
      ? {
          vault: {
            recent: [{ rootPath: vaultDir, name: 'bench', lastOpenedAt: new Date().toISOString() }],
            lastOpenedPath: vaultDir,
            reopenLastOnStartup: true,
          },
        }
      : {}),
    workspace: { leftPanelWidth: 300, rightPanelWidth: 360, leftPanelCollapsed: false, rightPanelCollapsed: true },
    workspaceViewMode: 'preview',
  });
}

const leftPanel = (page) => page.getByRole('complementary', { name: 'Left panel' });

async function waitForIndex(page) {
  await leftPanel(page)
    .getByTestId('vault-index-status')
    .filter({ hasText: 'Index up to date' })
    .waitFor({ timeout: 120_000 });
}

/**
 * Clicks `target` and times, inside the window, until `ready` holds (checked on
 * every frame), so the measure leaves out the test driver's own work.
 */
async function timeInPage(page, target, ready, arg) {
  const handle = await target.elementHandle();
  return page.evaluate(
    async ({ element, source, value }) => {
      const done = new Function('value', `return (${source})(value);`);
      const started = performance.now();
      element.click();
      await new Promise((resolve, reject) => {
        const limit = started + 30_000;
        const check = () => {
          if (done(value)) resolve();
          else if (performance.now() > limit) reject(new Error('timed out'));
          else requestAnimationFrame(check);
        };
        check();
      });
      return performance.now() - started;
    },
    { element: handle, source: ready.toString(), value: arg },
  );
}

/** A preview showing `embeds` loaded embeds and `queries` answered queries. */
const previewReady = ({ embeds, queries }) =>
  [...document.querySelectorAll('.markdown-preview')].some(
    (preview) =>
      preview.querySelectorAll('section.markdown-preview__embed[data-embed-path]').length === embeds &&
      preview.querySelectorAll('.query-block[aria-busy="false"]').length === queries,
  );

/** A tree row found by the end of its path: cheap to look up in a long tree. */
const treeRow = (page, name) => leftPanel(page).locator(`[role="treeitem"][data-path$="${name}"]`);

/**
 * What a process really holds on Linux: its proportional set size, which
 * splits the pages shared between Electron's processes instead of counting
 * them in each. Null elsewhere (the working set is used there).
 */
async function proportionalKb(pid) {
  try {
    const rollup = await fs.readFile(`/proc/${pid}/smaps_rollup`, 'utf-8');
    const match = /^Pss:\s+(\d+) kB/m.exec(rollup);
    return match ? Number(match[1]) : null;
  } catch {
    return null;
  }
}

/** Starts collecting the main thread's long tasks in the window. */
async function watchLongTasks(page) {
  await page.evaluate(() => {
    window.__benchLong = [];
    window.__benchObserver?.disconnect();
    window.__benchObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__benchLong.push(entry.duration);
    });
    window.__benchObserver.observe({ type: 'longtask' });
  });
}

const longestTask = (page) => page.evaluate(() => Math.max(0, ...window.__benchLong));

/** The longest gap between animation frames while `action` runs in the page. */
async function longestFrame(page, action) {
  await page.evaluate(() => {
    window.__benchFrames = [];
    window.__benchFraming = true;
    let last = performance.now();
    const tick = (now) => {
      window.__benchFrames.push(now - last);
      last = now;
      if (window.__benchFraming) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await action();
  return page.evaluate(() => {
    window.__benchFraming = false;
    return Math.max(0, ...window.__benchFrames.slice(1));
  });
}

test.describe('interface budgets', () => {
  test.describe.configure({ timeout: 300_000 });
  let context;

  test.beforeEach(() => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('previews, tables, graphs and canvases stay fast in a 5,000-note vault', async () => {
    const vaultDir = await writeVault(context, 'bench', { ...noteFiles(5_000), ...benchNotes() });
    await profileFor(context, vaultDir);
    const run = await launchDokuApp(context);
    try {
      const { page } = run;
      await waitForIndex(page);
      // Close the folder of 5,000 notes: the notes below it come into view.
      await treeRow(page, '/n').click();
      await expect(treeRow(page, '/n')).toHaveAttribute('aria-expanded', 'false');

      // Preview: 50 embeds and 5 queries, from the click to the last result.
      const embedsReady = { embeds: 50, queries: 5 };
      const cold = await timeInPage(page, treeRow(page, '/Embeds.md'), previewReady, embedsReady);
      await treeRow(page, '/Table.md').click();
      await expect(page.locator('.query-table')).toBeVisible({ timeout: 30_000 });
      // Second visit: what a reader feels when coming back to the note.
      const warm = await timeInPage(page, page.getByRole('tab', { name: /Embeds/ }), previewReady, embedsReady);
      report('preview, 50 embeds + 5 queries (first open)', cold, BUDGET.previewMs * 4);
      report('preview, 50 embeds + 5 queries (back to the tab)', warm, BUDGET.previewMs);
      expect(cold).toBeLessThan(BUDGET.previewMs * 4);
      expect(warm).toBeLessThan(BUDGET.previewMs);

      // Table: 2,000 rows, only the visible ones in the page.
      await page.getByRole('tab', { name: /Table/ }).click();
      const table = page.locator('.query-table');
      await expect(table).toBeVisible();
      await expect(page.locator('.query-block__count')).toHaveText(/2[,.\s\u202f]?000/);
      const rows = await table.locator('tbody tr:not(.query-table__spacer)').count();
      console.log(`[bench] table rows in the page: ${rows} of 2000`);
      expect(rows).toBeLessThan(200);
      const scrollFrame = await longestFrame(page, async () => {
        for (let step = 0; step < 20; step += 1) {
          await table.evaluate((box) => {
            box.scrollTop += 1_200;
          });
          await page.waitForTimeout(30);
        }
      });
      report('table scroll, longest frame', scrollFrame, BUDGET.longFrameMs);
      expect(scrollFrame).toBeLessThan(BUDGET.longFrameMs);

      // Graph: 5,000 notes laid out in a worker.
      await watchLongTasks(page);
      const graphStart = Date.now();
      await leftPanel(page).getByRole('button', { name: 'Graph', exact: true }).click();
      const view = page.getByTestId('graph-view');
      await expect(view.getByTestId('graph-canvas')).toHaveAttribute('aria-label', /^Graph of 5,\d{3} notes/, { timeout: 60_000 });
      await expect(view.getByTestId('graph-canvas')).toHaveAttribute('aria-busy', 'false', { timeout: 60_000 });
      const graphMs = Date.now() - graphStart;
      const graphLong = await longestTask(page);
      report('graph of 5000 notes, drawn', graphMs, BUDGET.graphDrawnMs);
      expect(graphMs).toBeLessThan(BUDGET.graphDrawnMs);
      report('graph of 5000 notes, longest main-thread task', graphLong, BUDGET.graphLongTaskMs);
      expect(graphLong).toBeLessThan(BUDGET.graphLongTaskMs);
      await page.keyboard.press('Escape');
      await expect(view).toBeHidden();

      // Canvas: 500 cards, opened and panned.
      const canvasStart = Date.now();
      await treeRow(page, '/Board.canvas').click();
      await expect(page.getByRole('application', { name: /^Canvas / })).toHaveAccessibleName(/500 cards/, { timeout: 30_000 });
      const canvasMs = Date.now() - canvasStart;
      report('canvas of 500 cards, open', canvasMs, BUDGET.canvasOpenMs);
      expect(canvasMs).toBeLessThan(BUDGET.canvasOpenMs);
      const viewport = page.locator('.canvas-viewport');
      const box = await viewport.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      const panFrame = await longestFrame(page, async () => {
        for (let step = 0; step < 20; step += 1) {
          await page.mouse.wheel(80, 60);
          await page.waitForTimeout(16);
        }
      });
      report('canvas pan, longest frame', panFrame, BUDGET.longFrameMs);
      expect(panFrame).toBeLessThan(BUDGET.longFrameMs);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a 10,000-note vault opens as fast as no vault and stays under 600 MB', async () => {
    await profileFor(context, null);
    const plainStart = Date.now();
    let run = await launchDokuApp(context);
    const plainMs = Date.now() - plainStart;
    await closeDokuApp(run.app);

    const vaultDir = await writeVault(context, 'large', noteFiles(10_000));
    await profileFor(context, vaultDir);
    const vaultStart = Date.now();
    run = await launchDokuApp(context);
    const vaultMs = Date.now() - vaultStart;
    try {
      report('first window, no vault', plainMs, plainMs);
      report('first window, 10,000-note vault', vaultMs, plainMs + BUDGET.startupExtraMs);
      expect(vaultMs).toBeLessThan(plainMs + BUDGET.startupExtraMs);

      await waitForIndex(run.page);
      // At rest: the index has settled and the window has collected its garbage.
      await run.page.waitForTimeout(3_000);
      const cdp = await run.page.context().newCDPSession(run.page);
      await cdp.send('HeapProfiler.collectGarbage');
      await run.page.waitForTimeout(1_000);
      const processes = await run.app.evaluate(({ app }) =>
        app.getAppMetrics().map((metric) => ({ pid: metric.pid, name: metric.name || metric.type, kb: metric.memory?.workingSetSize ?? 0 })),
      );
      const measured = await Promise.all(processes.map(async (process) => ({ ...process, kb: (await proportionalKb(process.pid)) ?? process.kb })));
      console.log(`[bench] memory by process: ${measured.map((process) => `${process.name} ${Math.round(process.kb / 1024)} MB`).join(', ')}`);
      const kb = measured.reduce((sum, process) => sum + process.kb, 0);
      report('memory at rest, 10,000 notes', kb / 1024, BUDGET.memoryMb, 'MB');
      expect(kb / 1024).toBeLessThan(BUDGET.memoryMb);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
