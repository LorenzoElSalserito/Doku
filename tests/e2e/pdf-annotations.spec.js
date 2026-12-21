const fs = require('node:fs/promises');
const { join } = require('node:path');
const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, createDokuE2EContext, launchDokuApp, closeDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');
const { PAPER_PDF } = require('./helpers/pdfFixture.cjs');

/**
 * PDF highlights: selected text (with the Highlight button or H) and drawn
 * areas become blocks of "<name>.annotations.md" next to the PDF, each with a
 * link back to its page; the link opens the PDF on the highlight, and removing
 * a highlight removes its block. Geometry lives in .doku/pdf-annotations.json.
 */

const viewer = (page) => page.getByTestId('pdf-viewer');
const pageField = (page) => viewer(page).getByRole('textbox', { name: 'Page', exact: true });
const NOTE = 'Papers/Paper.annotations.md';

/** Selects the text-layer run of a page that holds `text`, as a mouse would. */
async function selectText(page, number, text) {
  await page.evaluate(
    ({ n, wanted }) => {
      const span = [...document.querySelectorAll(`[data-pdf-page="${n}"] .textLayer span`)].find((node) => node.textContent === wanted);
      if (!span) throw new Error(`no text run "${wanted}"`);
      const range = document.createRange();
      range.selectNodeContents(span);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      span.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    },
    { n: number, wanted: text },
  );
}

async function readStore(vaultDir) {
  return JSON.parse(await fs.readFile(join(vaultDir, '.doku', 'pdf-annotations.json'), 'utf-8'));
}

test.describe('PDF highlights', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('text and area highlights become blocks of the annotations note, link back to the PDF and can be removed', async () => {
    test.setTimeout(150_000);
    const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
    await fs.mkdir(join(vault.vaultDir, 'Papers'), { recursive: true });
    await fs.writeFile(join(vault.vaultDir, 'Papers', 'Paper.pdf'), PAPER_PDF());
    await vault.write('Letture.md', '# Letture\n\n[[Paper.pdf|il paper]]\n');
    const run = await launchDokuApp(context, vault.notePath('Letture.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const paperLink = page.locator('.markdown-preview').first().getByRole('link', { name: 'il paper' });
      await expect(paperLink).toHaveAttribute('data-link-status', 'resolved');
      await paperLink.click();
      await expect(viewer(page).locator('[data-pdf-page="1"] .textLayer')).toContainText('Doku reads PDF files', { timeout: 15_000 });

      // A text selection: the Highlight button by the selection.
      await selectText(page, 1, 'Doku reads PDF files of the vault.');
      await viewer(page).getByRole('button', { name: 'Highlight', exact: true }).click();
      await expect(page.getByText('Highlight added to Paper.annotations.md.')).toBeVisible();
      await expect(viewer(page).getByRole('button', { name: 'Highlight on page 1: Doku reads PDF files of the vault.' })).toBeVisible();

      // Another colour, then H on a selection of page 2.
      await viewer(page).getByRole('button', { name: 'Highlight color: Yellow' }).click();
      await page.getByRole('button', { name: 'Green' }).click();
      await expect(viewer(page).getByRole('button', { name: 'Highlight color: Green' })).toBeVisible();
      await pageField(page).fill('2');
      await pageField(page).press('Enter');
      await expect(viewer(page).locator('[data-pdf-page="2"] .textLayer')).toContainText('Alpha beta', { timeout: 15_000 });
      await viewer(page).locator('[data-pdf-scroll]').focus();
      await selectText(page, 2, 'Alpha beta gamma delta.');
      await page.keyboard.press('h');
      await expect(viewer(page).getByRole('button', { name: 'Highlight on page 2: Alpha beta gamma delta.' })).toBeVisible();

      // An area drawn on page 2.
      await viewer(page).getByRole('button', { name: 'Highlight an area' }).click();
      const box = await viewer(page).locator('[data-pdf-page="2"]').boundingBox();
      await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.3);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5, { steps: 8 });
      await page.mouse.up();
      await expect(viewer(page).getByRole('button', { name: 'Highlight on page 2: Area on page 2' })).toBeVisible();
      await expect(viewer(page).getByRole('button', { name: 'Highlight an area' })).toHaveAttribute('aria-pressed', 'false');

      // The note next to the PDF holds one block per highlight, each linking back to its page.
      await expect.poll(() => vault.read(NOTE).catch(() => '')).toContain('Area on page 2');
      const note = await vault.read(NOTE);
      const lines = note.split('\n').filter((line) => line.startsWith('- '));
      expect(note.startsWith('# Paper\n')).toBe(true);
      expect(lines).toHaveLength(3);
      expect(lines[0]).toMatch(/^- Doku reads PDF files of the vault\. \[\[Papers\/Paper\.pdf#page=1&hl=([\w-]+)\]\] \^\1$/);
      expect(lines[1]).toMatch(/^- Alpha beta gamma delta\. \[\[Papers\/Paper\.pdf#page=2&hl=([\w-]+)\]\] \^\1$/);
      expect(lines[2]).toMatch(/^- Area on page 2 \[\[Papers\/Paper\.pdf#page=2&hl=([\w-]+)\]\] \^\1$/);
      const store = await readStore(vault.vaultDir);
      const saved = store.pdfs['Papers/Paper.pdf'];
      expect(saved.map((item) => [item.page, item.kind, item.color])).toEqual([
        [1, 'text', 'yellow'],
        [2, 'text', 'green'],
        [2, 'area', 'green'],
      ]);
      for (const item of saved) for (const rect of item.rects) for (const value of rect) expect(value).toBeGreaterThanOrEqual(0);
      const areaId = saved[2].id;

      // The side panel lists them; the note opens from there.
      await viewer(page).getByRole('button', { name: 'Outline and highlights' }).click();
      const side = viewer(page).getByRole('complementary', { name: 'Outline and highlights' });
      await expect(side.getByRole('listitem')).toHaveCount(3);
      await side.getByRole('button', { name: 'Open in the annotations note' }).first().click();
      await expect(viewer(page)).toBeHidden();
      const preview = page.locator('.markdown-preview').first();
      await expect(preview).toContainText('Alpha beta gamma delta.');

      // A highlight link opens the PDF on its page with the highlight selected.
      const links = preview.getByRole('link');
      await expect(links).toHaveCount(3);
      for (let index = 0; index < 3; index += 1) await expect(links.nth(index)).toHaveAttribute('data-link-status', 'resolved');
      await expect(links.nth(2)).toHaveText('Paper.pdf › Page 2');
      await links.nth(2).click();
      await expect(viewer(page)).toBeVisible();
      await expect(pageField(page)).toHaveValue('2');
      await expect(viewer(page).locator(`[data-highlight-id="${areaId}"]`)).toHaveAttribute('aria-pressed', 'true');

      // Removing a highlight removes its block and its geometry.
      await viewer(page).getByRole('button', { name: 'Outline and highlights' }).click();
      await viewer(page)
        .getByRole('complementary', { name: 'Outline and highlights' })
        .getByRole('button', { name: 'Remove the highlight' })
        .first()
        .click();
      await expect.poll(async () => (await vault.read(NOTE)).split('\n').filter((line) => line.startsWith('- ')).length).toBe(2);
      expect(await vault.read(NOTE)).not.toContain('Doku reads PDF files');
      // The geometry is saved after the note: wait for it too.
      await expect.poll(async () => (await readStore(vault.vaultDir)).pdfs['Papers/Paper.pdf']).toHaveLength(2);
      await expect(viewer(page).locator('.pdf-highlight')).toHaveCount(2);

      // From the keyboard alone: find the text, then H highlights the match.
      await page.keyboard.press('Control+f');
      const search = viewer(page).getByRole('searchbox', { name: 'Search in the PDF' });
      await search.fill('Omega');
      await search.press('Enter');
      await expect(pageField(page)).toHaveValue('3');
      await expect(viewer(page).locator('[data-pdf-page="3"] .pdf-page__match--current')).toHaveCount(1, { timeout: 15_000 });
      await viewer(page).locator('[data-pdf-scroll]').focus();
      await page.keyboard.press('h');
      await expect(viewer(page).getByRole('button', { name: 'Highlight on page 3: Omega' })).toBeVisible();
      await expect.poll(async () => vault.read(NOTE)).toContain('- Omega [[Papers/Paper.pdf#page=3&hl=');

      // The note was open in a tab under the viewer: it shows what the viewer wrote.
      await page.keyboard.press('Escape');
      await expect(viewer(page)).toBeHidden();
      await expect(preview).toContainText('Omega');
      await expect(preview).not.toContainText('Doku reads PDF files');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
