const fs = require('node:fs/promises');
const { join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  launchDokuApp,
  stubSaveDialog,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Graph: the graph view opens from the vault sidebar and the palette, filters
 * and search change what it shows, a click or Enter opens a note, it saves as
 * SVG and PNG; the local graph in the right panel follows the note in the
 * editor and its depth.
 *
 * The k2 vault: Home → Progetto, Home → Diario, Diario → Progetto, and
 * Archivio/Vecchio with no links.
 */

const leftPanel = (page) => page.getByRole('complementary', { name: 'Left panel' });

async function openGraph(page) {
  await leftPanel(page).getByRole('button', { name: 'Graph', exact: true }).click();
  const view = page.getByTestId('graph-view');
  await expect(view.getByRole('heading', { name: 'Graph' })).toBeVisible();
  await expect(view.getByTestId('graph-canvas')).toBeVisible();
  return view;
}

test.describe('graph', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('the graph view draws the vault, filters it, finds and opens notes', async () => {
    const vault = await prepareLinksVault(context);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const view = await openGraph(page);
      await expect(view.getByText('Notes: 4 · links: 3')).toBeVisible();
      await expect(view.getByTestId('graph-canvas')).toHaveAttribute('aria-label', /^Graph of 4 notes and 3 links\./);

      await view.getByRole('switch', { name: 'Notes without links' }).click();
      await expect(view.getByText('Notes: 3 · links: 3')).toBeVisible();
      await view.getByRole('switch', { name: 'Notes without links' }).click();

      // One note left: the drawing fits it in the middle, where a click opens it.
      await view.getByRole('combobox', { name: 'Folder' }).selectOption('Archivio');
      await expect(view.getByText('Notes: 1 · links: 0')).toBeVisible();
      const canvas = view.getByTestId('graph-canvas');
      const box = await canvas.boundingBox();
      const card = view.getByRole('status').filter({ hasText: 'Backlinks: 0 · links out: 0' });
      // The drawing loads on its own: point at the middle until the note answers.
      await expect(async () => {
        await page.mouse.move(box.x + 10, box.y + 10);
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await expect(card).toBeVisible({ timeout: 500 });
      }).toPass();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(view).toBeHidden();
      await expect(page.getByRole('tab', { name: /Vecchio/ })).toBeVisible();

      // The filters stay as they were left; the palette opens the graph too.
      await page.keyboard.press('Control+K');
      const palette = page.getByRole('dialog', { name: 'Command palette' });
      await palette.getByRole('combobox').fill('graph');
      await expect(palette.getByRole('option', { selected: true })).toContainText('Graph');
      await page.keyboard.press('Enter');
      const again = page.getByTestId('graph-view');
      await expect(again.getByRole('combobox', { name: 'Folder' })).toHaveValue('Archivio');
      await again.getByRole('combobox', { name: 'Folder' }).selectOption('');

      const search = again.getByRole('searchbox', { name: 'Find in the graph' });
      await search.fill('prog');
      await expect(again.getByText('Found: 1 · Enter opens the first')).toBeVisible();
      await search.press('Enter');
      await expect(again).toBeHidden();
      await expect(page.getByRole('tab', { name: /Progetto/ })).toBeVisible();

      // Escape goes back to the editor.
      await openGraph(page);
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('graph-view')).toBeHidden();
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('the graph saves as SVG and PNG', async () => {
    const vault = await prepareLinksVault(context);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const view = await openGraph(page);

      const svgPath = join(context.rootDir, 'graph.svg');
      await stubSaveDialog(run.app, svgPath);
      await view.getByRole('button', { name: 'Save as image' }).click();
      await page.getByRole('menuitem', { name: 'Save as SVG' }).click();
      await expect(page.getByText(`Graph saved to ${svgPath}.`)).toBeVisible();
      const svg = await fs.readFile(svgPath, 'utf-8');
      expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
      expect(svg.match(/<circle /g)).toHaveLength(4);
      expect(svg).toContain('>Progetto</text>');

      const pngPath = join(context.rootDir, 'graph.png');
      await stubSaveDialog(run.app, pngPath);
      await view.getByRole('button', { name: 'Save as image' }).click();
      await page.getByRole('menuitem', { name: 'Save as PNG' }).click();
      await expect(page.getByText(`Graph saved to ${pngPath}.`)).toBeVisible();
      const png = await fs.readFile(pngPath);
      expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      expect(png.length).toBeGreaterThan(1000);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('the local graph follows the note in the editor', async () => {
    const vault = await prepareLinksVault(context);
    const run = await launchDokuApp(context, vault.notePath('Diario.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const inspector = page.getByRole('complementary', { name: 'Right panel' });
      await inspector.getByRole('tab', { name: 'Graph' }).click();
      await expect(inspector.getByText('Notes: 3 · depth 1')).toBeVisible();
      await expect(inspector.getByTestId('graph-canvas')).toHaveAttribute('aria-label', /^Graph of 3 notes and 3 links\./);

      await page.keyboard.press('Control+O');
      const palette = page.getByRole('dialog', { name: 'Command palette' });
      await palette.getByRole('combobox').fill('vecc');
      await expect(palette.getByRole('option').first()).toContainText('Vecchio');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('tab', { name: /Vecchio/, selected: true })).toBeVisible();
      await expect(inspector.getByText('No links to or from this note yet.')).toBeVisible();

      await inspector.getByRole('button', { name: 'Open the full graph' }).click();
      await expect(page.getByTestId('graph-view').getByText('Notes: 4 · links: 3')).toBeVisible();
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
