const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');
const { PAPER_PDF } = require('./helpers/pdfFixture.cjs');
const { focusWithoutIndicator, lowContrastText, unnamedControls } = require('./helpers/a11yAudit.cjs');

/**
 * Accessibility of every surface the vault brings, in the light and the dark
 * theme: each control has a name, text reaches WCAG AA contrast against what
 * is painted under it, and the keyboard shows where it is. The dark pass asks
 * for reduced motion too, and nothing may animate.
 */

const fence = (lines) => ['```doku-query', ...lines, '```'].join('\n');
const NOTES = {
  'Books/Dune.md': '---\ntype: book\nstatus: reading\nrating: 5\n---\n# Dune\n',
  'Books/Emma.md': '---\ntype: book\nstatus: todo\nrating: 3\n---\n# Emma\n',
  'Views.md': [
    '# Views',
    '',
    fence(['from: notes', 'where:', '  - type = book', 'view: table', 'columns: [title, status, rating]', 'title: Books']),
    '',
    fence(['from: notes', 'where:', '  - type = book', 'view: kanban', 'group: status', 'title: Board']),
    '',
    '- TODO Call the printer',
    '- What pumps blood? #card',
    '  - The heart',
    '',
  ].join('\n'),
  'templates/Meeting.md': '# {{title}}\n\n## Notes\n',
  'Board.canvas': JSON.stringify({
    nodes: [
      { id: 'a', type: 'text', text: 'An idea', x: 0, y: 0, width: 240, height: 120 },
      { id: 'b', type: 'file', file: 'Home.md', x: 320, y: 0, width: 260, height: 160 },
    ],
    edges: [{ id: 'e', fromNode: 'a', toNode: 'b', label: 'leads to' }],
  }),
};

const leftPanel = (page) => page.getByRole('complementary', { name: 'Left panel' });

async function runCommand(page, name) {
  await page.keyboard.press('Control+K');
  const palette = page.getByRole('dialog', { name: 'Command palette' });
  await palette.getByRole('combobox').fill(name.replace(/…$/, ''));
  await expect(palette.getByRole('option', { selected: true })).toContainText(name);
  await page.keyboard.press('Enter');
  await expect(palette).toBeHidden();
}

/** Animations that visibly run (over 1 ms) although the window asks for reduced motion. */
function movingAnimations(page) {
  return page.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation.playState === 'running' && Number(animation.effect?.getComputedTiming().duration) > 1)
      .map((animation) => {
        const target = animation.effect?.target;
        const name = animation.animationName ?? animation.transitionProperty ?? 'animation';
        const duration = Math.round(Number(animation.effect?.getComputedTiming().duration));
        return `${name} ${duration}ms on ${target?.tagName?.toLowerCase()}.${[...(target?.classList ?? [])].join('.')}`;
      }),
  );
}

async function audit(page, surface, findings, { focus = false } = {}) {
  if (page.reducedMotion) for (const item of await movingAnimations(page)) findings.push(`[${surface}] moves ${item}`);
  // Let transitions end before reading colours.
  await page.waitForTimeout(350);
  for (const item of await unnamedControls(page)) findings.push(`[${surface}] unnamed ${item}`);
  for (const item of await lowContrastText(page)) findings.push(`[${surface}] contrast ${item}`);
  if (focus) for (const item of await focusWithoutIndicator(page, 30)) findings.push(`[${surface}] no focus ring ${item}`);
  console.log(`[a11y] ${surface}: ${findings.filter((item) => item.startsWith(`[${surface}]`)).length} findings`);
}

async function closeDialog(page) {
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

for (const theme of ['light', 'dark']) {
  test.describe(`accessibility, ${theme} theme`, () => {
    let context;

    test.beforeEach(() => {
      context = createDokuE2EContext();
    });

    test.afterEach(async () => {
      await cleanupDokuE2EContext(context);
    });

    test(`every surface of a vault passes the checks (${theme})`, async () => {
      test.setTimeout(300_000);
      const vault = await prepareLinksVault(context, {
        theme,
        defaultMarkdownAppPrompt: { dismissed: true, shown: true },
      });
      for (const [path, content] of Object.entries(NOTES)) {
        await require('node:fs/promises').mkdir(require('node:path').dirname(vault.notePath(path)), { recursive: true });
        await vault.write(path, content);
      }
      await require('node:fs/promises').writeFile(vault.notePath('Paper.pdf'), PAPER_PDF());
      const run = await launchDokuApp(context, vault.notePath('Views.md'));
      const findings = [];
      try {
        const { page } = run;
        // The dark pass also asks for reduced motion: nothing may animate then.
        if (theme === 'dark') {
          const cdp = await page.context().newCDPSession(page);
          await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
          expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
          expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--duration-enter').trim())).toBe('0ms');
          page.reducedMotion = true;
        }
        await waitForIndex(page);
        await expect(page.locator('.query-table')).toBeVisible();

        // The checks themselves: a pale text and a button without a name are caught.
        await page.evaluate(() => {
          const probe = document.createElement('div');
          probe.id = 'a11y-probe';
          probe.innerHTML = '<p style="color:#bbb;background:#fff;position:fixed;top:0;left:0">pale probe</p><button style="position:fixed;top:0;left:80px"></button>';
          document.body.append(probe);
        });
        expect((await lowContrastText(page)).some((item) => item.includes('pale probe'))).toBe(true);
        expect((await unnamedControls(page)).some((item) => item.startsWith('button: <button style="position:fixed'))).toBe(true);
        await page.evaluate(() => document.getElementById('a11y-probe')?.remove());

        // The right panel is open: its backlinks and outline are checked with the rest.
        await expect(page.getByRole('complementary', { name: 'Right panel' })).toBeVisible();
        await audit(page, 'workspace with queries', findings, { focus: true });

        for (const [shortcut, surface] of [
          ['Control+K', 'command palette'],
          ['Control+Shift+F', 'search'],
        ]) {
          await page.keyboard.press(shortcut);
          await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();
          await page.keyboard.type('pro');
          await expect(page.getByRole('option').first()).toBeVisible();
          await audit(page, surface, findings);
          await closeDialog(page);
        }

        await leftPanel(page).getByRole('button', { name: 'Graph', exact: true }).click();
        await expect(page.getByTestId('graph-view')).toBeVisible();
        await audit(page, 'graph', findings);
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('graph-view')).toBeHidden();

        await leftPanel(page).getByRole('treeitem', { name: /^Board\.canvas/ }).click();
        await expect(page.getByRole('application', { name: /^Canvas / })).toBeVisible();
        await audit(page, 'canvas', findings);

        await leftPanel(page).getByRole('treeitem', { name: /^Paper\.pdf/ }).click();
        await expect(page.getByTestId('pdf-viewer')).toBeVisible();
        await audit(page, 'pdf viewer', findings);

        await runCommand(page, 'Journal');
        await page.waitForTimeout(500);
        await audit(page, 'journal', findings);
        await runCommand(page, 'Agenda');
        await page.waitForTimeout(500);
        await audit(page, 'agenda', findings);

        for (const [command, surface] of [
          ['Review flashcards', 'flashcards'],
          ['Guide', 'guide'],
          ['Import notes…', 'import'],
          ['Export the vault…', 'vault export'],
          ['Export a book…', 'book'],
          ['Manage scripts…', 'scripts'],
          ['Preferences', 'preferences'],
        ]) {
          await runCommand(page, command);
          await expect(page.getByRole('dialog').first()).toBeVisible();
          await audit(page, surface, findings, { focus: true });
          await closeDialog(page);
        }

        await leftPanel(page).getByRole('treeitem', { name: /^Home\.md/ }).click();
        await runCommand(page, 'Note history');
        await expect(page.getByTestId('history-view')).toBeVisible();
        await audit(page, 'history', findings, { focus: true });
        await page.keyboard.press('Escape');

        await runCommand(page, 'Insert template');
        await expect(page.getByRole('dialog').first()).toBeVisible();
        await audit(page, 'templates', findings, { focus: true });
        await closeDialog(page);
      } finally {
        console.log(findings.join('\n'));
        await closeDokuApp(run.app);
      }
      expect(findings).toEqual([]);
    });
  });
}
