const { promises: fs } = require('node:fs');
const { dirname, join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Outline mode: a journal note opens as blocks. Enter, Tab, Shift+Tab and
 * Alt+arrows edit the tree with children; Ctrl+arrows fold; Alt+→ and the
 * bullets zoom, the breadcrumb zooms out; Esc selects a block; a bullet
 * drags its block. A document note switches mode from the toolbar without
 * touching the file, converts loose text into blocks and copies a block
 * reference. Every edit is one undoable change and lands in the file.
 */

const JOURNAL = ['- Riunione', '  - Agenda', '  - Note', '- Spesa', ''].join('\n');

async function prepareOutlineVault(context, extraSettings = {}) {
  const vault = await prepareLinksVault(context, {
    workspaceViewMode: 'write',
    features: { vault: true, links: true, search: true, properties: true, outline: true },
    defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    ...extraSettings,
  });
  const file = join(vault.vaultDir, 'journals', '2026-12-17.md');
  await fs.mkdir(dirname(file), { recursive: true });
  await fs.writeFile(file, JOURNAL, 'utf-8');
  return vault;
}

/** The editor's lines in visual order (hidden lines are not rendered). */
function editorLines(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.monaco-editor .view-line')]
      .sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top))
      .map((line) => line.textContent.replace(/ /g, ' ').replace(/\s+$/, ''))
      .filter((line, index, all) => line !== '' || index < all.length - 1),
  );
}

/** How many editor lines the selection covers. */
function selectedLineCount(page) {
  return page.evaluate(
    () =>
      new Set(
        [...document.querySelectorAll('.monaco-editor .selected-text')].map((part) =>
          Math.round(part.getBoundingClientRect().top),
        ),
      ).size,
  );
}

async function runCommand(page, name) {
  await page.keyboard.press('Control+K');
  const palette = page.getByRole('dialog', { name: 'Command palette' });
  await palette.getByRole('combobox').fill(name);
  await expect(palette.getByRole('option').first()).toContainText(name);
  await page.keyboard.press('Enter');
  await expect(palette).toHaveCount(0);
}

function line(page, text) {
  return page.locator('.monaco-editor .view-line', { hasText: text });
}

test.describe('outline mode', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('edits, folds, zooms and moves blocks of a journal note', async () => {
    const vault = await prepareOutlineVault(context);
    const run = await launchDokuApp(context, vault.notePath('journals/2026-12-17.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await expect(page.getByRole('button', { name: 'Outline mode' })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.doku-outline-bullet')).toHaveCount(4);

      // Enter opens a sibling, Tab nests it with its marker, Shift+Tab brings it back.
      await line(page, 'Agenda').click();
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Budget');
      await expect.poll(() => editorLines(page)).toEqual(['- Riunione', '  - Agenda', '  - Budget', '  - Note', '- Spesa']);
      await page.keyboard.press('Tab');
      await expect.poll(() => editorLines(page)).toEqual(['- Riunione', '  - Agenda', '    - Budget', '  - Note', '- Spesa']);
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Alt+ArrowUp');
      await expect.poll(() => editorLines(page)).toEqual(['- Riunione', '  - Budget', '  - Agenda', '  - Note', '- Spesa']);

      // Enter at the start of a block (Home stops before the marker) opens an
      // empty block above; the caret stays with the text it was on.
      await line(page, 'Note').click();
      await page.keyboard.press('Home');
      await page.keyboard.press('Enter');
      await page.keyboard.press('ArrowUp');
      await page.keyboard.type('Prima');
      await expect.poll(() => editorLines(page)).toEqual([
        '- Riunione',
        '  - Budget',
        '  - Agenda',
        '  - Prima',
        '  - Note',
        '- Spesa',
      ]);
      // One undo removes the typing, the next one the new block.
      await page.keyboard.press('Control+Z');
      await page.keyboard.press('Control+Z');
      await expect.poll(() => editorLines(page)).toEqual(['- Riunione', '  - Budget', '  - Agenda', '  - Note', '- Spesa']);

      // Ctrl+↑ folds the block with its children, Ctrl+↓ opens it again.
      await line(page, 'Riunione').click();
      await page.keyboard.press('Control+ArrowUp');
      await expect.poll(() => editorLines(page)).toEqual(['- Riunione', '- Spesa']);
      await page.keyboard.press('Control+ArrowDown');
      await expect(line(page, 'Agenda')).toBeVisible();

      // Alt+→ zooms into the block: the rest is hidden, the breadcrumb leads back.
      await page.keyboard.press('Alt+ArrowRight');
      const crumbs = page.getByRole('navigation', { name: 'Path of the zoomed block' });
      await expect(crumbs).toContainText('Riunione');
      await expect(line(page, 'Spesa')).toHaveCount(0);
      await crumbs.getByRole('button', { name: 'Whole note' }).click();
      await expect(crumbs).toHaveCount(0);
      await expect(line(page, 'Spesa')).toBeVisible();

      // A click on a bullet zooms too; Alt+← zooms out.
      await page.locator('.doku-outline-bullet').nth(4).click();
      await expect(crumbs).toContainText('Spesa');
      await expect(line(page, 'Riunione')).toHaveCount(0);
      await page.keyboard.press('Alt+ArrowLeft');
      await expect(crumbs).toHaveCount(0);

      // Esc selects the block with its children; Esc again goes back to the text.
      await line(page, 'Riunione').click();
      await page.keyboard.press('Escape');
      await expect.poll(() => selectedLineCount(page)).toBe(4);
      await page.keyboard.press('Escape');

      // Dragging a bullet moves the block with its children.
      const spesa = await page.locator('.doku-outline-bullet').nth(4).boundingBox();
      const riunione = await line(page, 'Riunione').boundingBox();
      await page.mouse.move(spesa.x + spesa.width / 2, spesa.y + spesa.height / 2);
      await page.mouse.down();
      await page.mouse.move(riunione.x + 60, riunione.y + riunione.height / 2, { steps: 8 });
      await expect(page.locator('.doku-outline-drop--before')).toHaveCount(1);
      await page.mouse.up();
      await expect.poll(() => editorLines(page)).toEqual(['- Spesa', '- Riunione', '  - Budget', '  - Agenda', '  - Note']);

      await page.keyboard.press('Control+S');
      await expect
        .poll(() => vault.read('journals/2026-12-17.md'))
        .toBe(['- Spesa', '- Riunione', '  - Budget', '  - Agenda', '  - Note', ''].join('\n'));
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('switches a document note to outline, converts loose text and copies a block reference', async () => {
    const vault = await prepareOutlineVault(context);
    const run = await launchDokuApp(context, vault.notePath('Progetto.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const toggle = page.getByRole('button', { name: 'Outline mode' });
      await expect(toggle).toHaveAttribute('aria-pressed', 'false');
      await expect(page.locator('.doku-outline-bullet')).toHaveCount(0);

      // The switch changes how the note is edited, never the file.
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.doku-outline-bullet')).toHaveCount(1);
      const notice = page.getByRole('status').filter({ hasText: 'Some text is outside the list' });
      await expect(notice).toBeVisible();
      expect(await vault.read('Progetto.md')).toBe('# Progetto\n\nIl progetto Doku.\n\n- Obiettivo principale ^goal\n');

      await page.getByRole('button', { name: 'Convert to blocks' }).click();
      await expect(notice).toHaveCount(0);
      await expect.poll(() => editorLines(page)).toEqual([
        '- # Progetto',
        '',
        '- Il progetto Doku.',
        '',
        '- Obiettivo principale ^goal',
      ]);

      // Copy block reference: a new id on the block, ((id)) in the clipboard.
      await line(page, 'Il progetto Doku').click();
      await runCommand(page, 'Copy block reference');
      await expect(page.getByText(/^Copied \(\([a-z0-9]{8}\)\)/)).toBeVisible();
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      expect(copied).toMatch(/^\(\([a-z0-9]{8}\)\)$/);
      await expect(line(page, `Il progetto Doku. ^${copied.slice(2, -2)}`)).toBeVisible();

      // An existing id is reused, not replaced.
      await line(page, 'Obiettivo principale').click();
      await runCommand(page, 'Copy block reference');
      await expect(page.getByText('Copied ((goal))', { exact: false })).toBeVisible();

      // Back to document mode: the bullets go, the text stays as edited.
      await toggle.click();
      await expect(page.locator('.doku-outline-bullet')).toHaveCount(0);
      await page.keyboard.press('Control+S');
      await expect
        .poll(() => vault.read('Progetto.md'))
        .toBe(`- # Progetto\n\n- Il progetto Doku. ^${copied.slice(2, -2)}\n\n- Obiettivo principale ^goal\n`);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
