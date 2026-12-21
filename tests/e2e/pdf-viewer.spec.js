const fs = require('node:fs/promises');
const { join } = require('node:path');
const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, createDokuE2EContext, launchDokuApp, closeDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');
const { PAPER_PDF } = require('./helpers/pdfFixture.cjs');

/**
 * The PDF viewer: a PDF of the vault opens from the vault panel or from a link
 * (at the page the link names), its pages are drawn with selectable text, and
 * it can be zoomed, searched, browsed by its outline, inverted for dark themes
 * and closed with Escape. A file that is not a PDF shows a clear error.
 */

const leftPanel = (page) => page.getByRole('complementary', { name: 'Left panel' });
const viewer = (page) => page.getByTestId('pdf-viewer');
const pageField = (page) => viewer(page).getByRole('textbox', { name: 'Page', exact: true });

async function preparePaperVault(context) {
  const vault = await prepareLinksVault(context, { defaultMarkdownAppPrompt: { dismissed: true, shown: true } });
  await fs.mkdir(join(vault.vaultDir, 'Papers'), { recursive: true });
  await fs.writeFile(join(vault.vaultDir, 'Papers', 'Paper.pdf'), PAPER_PDF());
  await vault.write('Letture.md', '# Letture\n\nVedi [[Paper.pdf#page=3|i risultati]] e [[Paper.pdf|il paper]].\n');
  return vault;
}

/** True once the canvas of a page has been drawn (some pixels are not white). */
async function pageDrawn(page, number) {
  return page.evaluate((n) => {
    const canvas = document.querySelector(`[data-pdf-page="${n}"] canvas`);
    if (!canvas || canvas.width === 0) return false;
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    for (let index = 0; index < data.length; index += 4) if (data[index] < 128) return true;
    return false;
  }, number);
}

test.describe('PDF viewer', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('opens from the vault panel, draws pages with text, zooms, searches, follows the outline and closes', async () => {
    test.setTimeout(120_000);
    const vault = await preparePaperVault(context);
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const folder = leftPanel(page).getByRole('treeitem', { name: /^Papers/ });
      if ((await folder.getAttribute('aria-expanded')) !== 'true') await folder.click();
      const file = leftPanel(page).getByRole('treeitem', { name: /^Paper\.pdf/ });
      await expect(file).toHaveAttribute('title', 'PDF: Paper.pdf');
      await file.click();

      await expect(viewer(page)).toBeVisible();
      await expect(viewer(page).getByRole('heading', { name: 'Paper.pdf' })).toBeFocused();
      await expect(viewer(page).getByText('of 3')).toBeVisible();
      await expect(viewer(page).getByRole('group', { name: /^Page \d$/ })).toHaveCount(3);
      // Text drawn by the bundled font data and selectable in the text layer.
      await expect(viewer(page).locator('[data-pdf-page="1"] .textLayer')).toContainText('Introduction MARK_ONE', { timeout: 15_000 });
      await expect.poll(() => pageDrawn(page, 1), { timeout: 15_000 }).toBe(true);

      // Zoom: + and the buttons, shown as a percentage.
      await expect(viewer(page).getByText('100 %')).toBeVisible();
      await viewer(page).getByRole('button', { name: 'Zoom in' }).click();
      await expect(viewer(page).getByText('120 %')).toBeVisible();
      await viewer(page).getByRole('button', { name: 'Zoom out' }).click();
      await expect(viewer(page).getByText('100 %')).toBeVisible();

      // Search finds the page that holds the word and goes there.
      await page.keyboard.press('Control+f');
      const search = viewer(page).getByRole('searchbox', { name: 'Search in the PDF' });
      await expect(search).toBeFocused();
      await search.fill('MARK_THREE');
      await search.press('Enter');
      await expect(viewer(page).getByRole('status').filter({ hasText: '1 of 1' })).toBeVisible();
      await expect(pageField(page)).toHaveValue('3');
      await expect(viewer(page).locator('[data-pdf-page="3"] .pdf-page__match')).toHaveCount(1);
      await search.fill('nowhere');
      await search.press('Enter');
      await expect(viewer(page).getByRole('status').filter({ hasText: 'No match for “nowhere”' })).toBeVisible();

      // Typing a page number goes to it.
      await pageField(page).fill('2');
      await pageField(page).press('Enter');
      await expect(pageField(page)).toHaveValue('2');

      // The outline from the PDF, in the side panel.
      await viewer(page).getByRole('button', { name: 'Outline and highlights' }).click();
      const side = viewer(page).getByRole('complementary', { name: 'Outline and highlights' });
      await expect(side.getByText('No highlights yet.', { exact: false })).toBeVisible();
      await side.getByRole('radio', { name: 'Outline' }).click();
      await side.getByRole('button', { name: 'Results' }).click();
      await expect(pageField(page)).toHaveValue('3');
      await side.getByRole('button', { name: 'Introduction' }).click();
      await expect(pageField(page)).toHaveValue('1');

      // Inverted colours for a dark theme, on request.
      const invert = viewer(page).getByRole('button', { name: 'Invert colors' });
      const pressed = await invert.getAttribute('aria-pressed');
      await invert.click();
      await expect(invert).toHaveAttribute('aria-pressed', pressed === 'true' ? 'false' : 'true');
      await expect(viewer(page)).toHaveClass(pressed === 'true' ? /^(?!.*pdf-viewer--inverted)/ : /pdf-viewer--inverted/);

      await viewer(page).locator('[data-pdf-scroll]').focus();
      await page.keyboard.press('Escape');
      await expect(viewer(page)).toBeHidden();
      await expect(page.locator('.markdown-preview').first()).toContainText('Vedi');
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('a link to a page opens the PDF at that page; a damaged PDF shows an error', async () => {
    test.setTimeout(120_000);
    const vault = await preparePaperVault(context);
    await fs.writeFile(join(vault.vaultDir, 'Broken.pdf'), 'this is not a PDF');
    await vault.write('Rotto.md', '# Rotto\n\n[[Broken.pdf|il file rotto]]\n');
    const run = await launchDokuApp(context, vault.notePath('Letture.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const preview = page.locator('.markdown-preview').first();
      const link = preview.getByRole('link', { name: 'i risultati' });
      await expect(link).toHaveAttribute('data-link-status', 'resolved');
      await link.click();
      await expect(viewer(page)).toBeVisible();
      await expect(pageField(page)).toHaveValue('3');
      await expect(viewer(page).locator('[data-pdf-page="3"] .textLayer')).toContainText('Results MARK_THREE', { timeout: 15_000 });
      await viewer(page).getByRole('button', { name: 'Close the PDF' }).click();
      await expect(viewer(page)).toBeHidden();

      const paperLink = preview.getByRole('link', { name: 'il paper' });
      await expect(paperLink).toHaveAttribute('data-link-status', 'resolved');
      await paperLink.click();
      await expect(pageField(page)).toHaveValue('1');
      await viewer(page).getByRole('button', { name: 'Close the PDF' }).click();

      await leftPanel(page).getByRole('treeitem', { name: /^Broken\.pdf/ }).click();
      await expect(viewer(page).getByRole('alert')).toContainText('This PDF could not be opened.');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
