const { join } = require('node:path');
const fs = require('node:fs/promises');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  hasWeasyExportRuntime,
  launchDokuApp,
  stubSaveDialog,
} = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');
const { hasPdfTools, readPdfImages, readPdfText } = require('./helpers/pdfAudit.cjs');

/**
 * Canvases: a `.canvas` file (JSON Canvas) opens on a board where cards,
 * notes and connections are added with the mouse and the keyboard; the file
 * is saved as JSON Canvas, the notes it shows list it among their backlinks,
 * a note that embeds it shows it as a picture (in the preview and in the
 * PDF), and the board can be saved as a PNG or SVG image.
 */

const TRIP = {
  nodes: [
    { id: 'g1', type: 'group', label: 'Trip MARK_GROUP', x: -40, y: -80, width: 820, height: 320 },
    { id: 't1', type: 'text', text: 'Plan MARK_CARD', x: 0, y: 0, width: 260, height: 140, color: '4' },
    { id: 'f1', type: 'file', file: 'Progetto.md', x: 480, y: 0, width: 260, height: 140 },
  ],
  edges: [{ id: 'e1', fromNode: 't1', fromSide: 'right', toNode: 'f1', toSide: 'left', label: 'MARK_EDGE' }],
};

const leftPanel = (page) => page.getByRole('complementary', { name: 'Left panel' });
const board = (page) => page.getByRole('application', { name: /^Canvas / });

async function readCanvas(vault, path) {
  return JSON.parse(await vault.read(path));
}

/** Width and height from the IHDR chunk of a PNG file. */
function pngSize(bytes) {
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test.describe('canvas', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('a new canvas gets cards, a note and a connection, lists among backlinks and opens again', async () => {
    test.setTimeout(120_000);
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    let run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await leftPanel(page).getByRole('button', { name: 'New canvas' }).click();
      const dialog = page.getByRole('dialog', { name: 'New canvas' });
      await dialog.getByRole('textbox', { name: 'Name of the new canvas' }).fill('Board');
      await dialog.getByRole('button', { name: 'Create canvas' }).click();
      await expect(dialog).toBeHidden();

      const canvas = board(page);
      await expect(canvas).toHaveAccessibleName('Canvas Board: 0 cards and 0 connections.');
      await expect(page.getByText('An empty canvas')).toBeVisible();
      expect(await readCanvas(vault, 'Board.canvas')).toEqual({ nodes: [], edges: [] });

      // Smaller cards on screen, so the two new ones do not overlap.
      await canvas.focus();
      await page.keyboard.press('-');
      await page.keyboard.press('-');
      const box = await canvas.boundingBox();
      await page.mouse.dblclick(box.x + box.width * 0.15, box.y + box.height * 0.5);
      const text = page.getByRole('textbox', { name: 'Card text' });
      await text.fill('Idea MARK_IDEA about [[Progetto]]');
      await page.keyboard.press('Escape');

      await page.getByRole('button', { name: 'Add note' }).click();
      await page.getByRole('textbox', { name: 'Find a note' }).fill('Diario');
      await page.getByRole('button', { name: /^Diario/ }).click();
      await expect(canvas).toHaveAccessibleName('Canvas Board: 2 cards and 0 connections.');

      // Both cards in view, then a drag from a handle of the card to the note.
      await canvas.focus();
      await page.keyboard.press('0');
      const cards = page.locator('.canvas-node');
      await cards.nth(0).hover();
      const handle = await cards.nth(0).locator('.canvas-node__connect--left').boundingBox();
      const note = await cards.nth(1).boundingBox();
      await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
      await page.mouse.down();
      await page.mouse.move(note.x + note.width / 2, note.y + note.height / 2, { steps: 12 });
      await page.mouse.up();
      await expect(canvas).toHaveAccessibleName('Canvas Board: 2 cards and 1 connection.');

      await expect
        .poll(async () => {
          const saved = await readCanvas(vault, 'Board.canvas');
          return { types: saved.nodes.map((node) => node.type).sort(), edges: saved.edges.length };
        })
        .toEqual({ types: ['file', 'text'], edges: 1 });
      const saved = await readCanvas(vault, 'Board.canvas');
      expect(saved.nodes.find((node) => node.type === 'file').file).toBe('Diario.md');
      expect(saved.nodes.find((node) => node.type === 'text').text).toBe('Idea MARK_IDEA about [[Progetto]]');
      // Saved as Obsidian writes it: tab indentation.
      expect(await vault.read('Board.canvas')).toContain('\n\t"nodes": [');

      // The notes the board shows list it among their backlinks.
      await leftPanel(page).getByRole('treeitem', { name: /^Progetto/ }).click();
      const right = page.getByRole('complementary', { name: 'Right panel' });
      await right.getByRole('tab', { name: 'References' }).click();
      await expect(right.getByRole('button', { name: /Board/ })).toBeVisible({ timeout: 10_000 });
    } finally {
      await closeDokuApp(run.app);
    }

    run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await leftPanel(page).getByRole('treeitem', { name: /^Board\.canvas/ }).click();
      await expect(board(page)).toHaveAccessibleName('Canvas Board: 2 cards and 1 connection.');
      await expect(page.locator('.canvas-node').filter({ hasText: 'MARK_IDEA' })).toBeVisible();
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a note that embeds a canvas shows it as a picture, in the preview and in the PDF', async () => {
    test.setTimeout(240_000);
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    await fs.mkdir(join(vault.vaultDir, 'Boards'), { recursive: true });
    await vault.write('Boards/Trip.canvas', JSON.stringify(TRIP, null, '\t'));
    await vault.write('Embed.md', '# Embed MARK_TITLE\n\n![[Trip.canvas]]\n\nEnd MARK_END.\n');
    const run = await launchDokuApp(context, vault.notePath('Embed.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const figure = page.getByRole('img', { name: 'Canvas Trip' });
      await expect(figure).toBeVisible();
      expect(await figure.evaluate((element) => element.querySelector('svg')?.textContent ?? '')).toContain('MARK_CARD');
      await page.getByRole('button', { name: 'From Trip' }).click();
      await expect(board(page)).toHaveAccessibleName('Canvas Trip: 3 cards and 1 connection.');
      await page.getByRole('tab', { name: /Embed/ }).click();

      await page.getByRole('button', { name: 'Export' }).click();
      const stage = page.getByTestId('export-offscreen-preview');
      await expect(stage.locator('.markdown-preview__visual--canvas svg')).toHaveCount(1, { timeout: 20_000 });
      await page.keyboard.press('Escape');

      test.skip(!hasPdfTools() || !hasWeasyExportRuntime(), 'WeasyPrint, Pandoc or poppler-utils is not installed.');
      const outputPath = join(context.rootDir, 'embed.pdf');
      await stubSaveDialog(run.app, outputPath);
      await page.getByRole('button', { name: 'Export' }).click();
      const profiles = page.getByRole('radiogroup', { name: 'PDF profile' });
      await profiles.getByRole('radio', { name: 'Web/print' }).click();
      await page.getByRole('button', { name: 'Export PDF', exact: true }).click();
      await expect(page.getByText('Export completed')).toBeVisible({ timeout: 180_000 });

      const images = readPdfImages(outputPath);
      // The picture (pdfimages also lists its alpha mask).
      expect(images.length).toBeGreaterThanOrEqual(1);
      expect(Math.max(...images.map((image) => image.width))).toBeGreaterThan(300);
      const printed = readPdfText(outputPath);
      expect(printed).toContain('MARK_TITLE');
      expect(printed).toContain('MARK_END');
      // The picture, not the file: no JSON and no embed syntax.
      expect(printed).not.toContain('"nodes"');
      expect(printed).not.toContain('![[');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a canvas and a PDF that another program adds, changes or removes follow by themselves', async () => {
    test.setTimeout(120_000);
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const file = (name) => leftPanel(page).getByRole('treeitem', { name, exact: true });
      await vault.write('Paper.pdf', '%PDF-1.4');
      await expect(file('Paper.pdf')).toBeVisible();
      await fs.rm(vault.notePath('Paper.pdf'));
      await expect(file('Paper.pdf')).toHaveCount(0);

      await vault.write('Trip.canvas', JSON.stringify({ nodes: TRIP.nodes, edges: [] }));
      await file('Trip.canvas').click();
      await expect(board(page)).toHaveAccessibleName('Canvas Trip: 3 cards and 0 connections.');
      // Saved through a temporary copy, as many programs do, and then in place: both are heard.
      await vault.write('Trip.canvas.tmp', JSON.stringify(TRIP));
      await fs.rename(vault.notePath('Trip.canvas.tmp'), vault.notePath('Trip.canvas'));
      await expect(board(page)).toHaveAccessibleName('Canvas Trip: 3 cards and 1 connection.');
      await vault.write('Trip.canvas', JSON.stringify({ nodes: TRIP.nodes.slice(1), edges: TRIP.edges }));
      await expect(board(page)).toHaveAccessibleName('Canvas Trip: 2 cards and 1 connection.');

      // A card being written stays, whatever version arrives meanwhile.
      await board(page).press('n');
      await page.getByRole('textbox', { name: 'Card text' }).fill('MARK_TYPING');
      await expect.poll(() => vault.read('Trip.canvas')).toContain('MARK_TYPING');
      await vault.write('Trip.canvas', JSON.stringify(TRIP));
      await expect(board(page)).toHaveAccessibleName('Canvas Trip: 4 cards and 1 connection.');
      await expect(page.getByRole('textbox', { name: 'Card text' })).toHaveValue('MARK_TYPING');
      await expect.poll(() => vault.read('Trip.canvas')).toContain('MARK_TYPING');

      // Another tab comes to the front while the other program is halfway through writing.
      const half = JSON.stringify(TRIP).slice(0, 90);
      await vault.write('Trip.canvas', half);
      await expect(page.getByRole('button', { name: 'Add card' })).toBeDisabled();
      await page.getByRole('textbox', { name: 'Card text' }).fill('MARK_LEAVING');
      await page.getByRole('tab', { name: /Home/ }).click();
      await expect(board(page)).toHaveCount(0);
      await expect.poll(() => vault.read('Trip.canvas')).toContain('MARK_LEAVING');
      expect((await readCanvas(vault, 'Trip.canvas')).nodes).toHaveLength(4);
      expect(await vault.read('Trip.canvas.bak')).toBe(half);
      await page.getByRole('tab', { name: /Trip/ }).click();
      await expect(board(page)).toHaveAccessibleName('Canvas Trip: 4 cards and 1 connection.');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a canvas saves as PNG and SVG, and a broken file is kept aside', async () => {
    test.setTimeout(120_000);
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    await vault.write('Trip.canvas', JSON.stringify(TRIP, null, '\t'));
    await vault.write('Broken.canvas', '{ "nodes": [ { "id": 1 ');
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await leftPanel(page).getByRole('treeitem', { name: /^Trip\.canvas/ }).click();
      await expect(board(page)).toHaveAccessibleName('Canvas Trip: 3 cards and 1 connection.');

      const pngPath = join(context.rootDir, 'trip.png');
      await stubSaveDialog(run.app, pngPath);
      await page.getByRole('button', { name: 'Save as image' }).click();
      await page.getByRole('menuitem', { name: 'PNG image' }).click();
      await expect(page.getByText(`Saved to ${pngPath}`)).toBeVisible();
      const size = pngSize(await fs.readFile(pngPath));
      // 820 × 348 board plus margins, drawn at twice the size.
      expect(size.width).toBeGreaterThan(1600);
      expect(size.height).toBeGreaterThan(700);

      const svgPath = join(context.rootDir, 'trip.svg');
      await stubSaveDialog(run.app, svgPath);
      await page.getByRole('button', { name: 'Save as image' }).click();
      await page.getByRole('menuitem', { name: 'SVG image' }).click();
      await expect(page.getByText(`Saved to ${svgPath}`)).toBeVisible();
      const svg = await fs.readFile(svgPath, 'utf-8');
      expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
      for (const mark of ['MARK_GROUP', 'MARK_CARD', 'MARK_EDGE', 'Progetto']) expect(svg).toContain(mark);

      await leftPanel(page).getByRole('treeitem', { name: /^Broken\.canvas/ }).click();
      await expect(page.getByRole('alert').filter({ hasText: 'This canvas could not be read.' })).toContainText(
        'A copy of the file was kept as Broken.canvas.bak',
      );
      expect(await vault.read('Broken.canvas.bak')).toBe('{ "nodes": [ { "id": 1 ');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
