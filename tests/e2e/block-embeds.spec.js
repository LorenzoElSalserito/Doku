const { join } = require('node:path');
const { expect, test } = require('@playwright/test');
const {
  cleanupDokuE2EContext,
  closeDokuApp,
  createDokuE2EContext,
  hasWeasyExportRuntime,
  launchDokuApp,
  stubSaveDialog,
} = require('./helpers/dokuApp.cjs');
const { hasPdfTools, readPdfText } = require('./helpers/pdfAudit.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * Block references, embeds and callouts in a vault note: the preview shows
 * `((id))` as the block's text, each embed framed under “From Note” (a
 * block with its children, a section, a whole note; one that contains itself
 * stops after one level), and callouts as titled boxes. The PDF prints the
 * embeds in full and the references as text with a footnote.
 */

const EMBEDS_NOTE = [
  '# Raccolta',
  '',
  'Il punto: ((goal)).',
  '',
  '{{embed ((goal))}}',
  '',
  '![[Diario#Oggi]]',
  '',
  '> [!WARNING] Da ricontrollare',
  '> Verificare le date.',
  '',
  '![[Raccolta]]',
  '',
].join('\n');

async function prepareEmbedsVault(context, extraSettings = {}) {
  const vault = await prepareLinksVault(context, {
    workspaceViewMode: 'preview',
    features: { vault: true, links: true, search: true, properties: true, outline: true },
    defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    ...extraSettings,
  });
  await vault.write('Progetto.md', '# Progetto\n\nIl progetto Doku.\n\n- Obiettivo principale ^goal\n  - Rilascio entro dicembre\n');
  await vault.write('Raccolta.md', EMBEDS_NOTE);
  return vault;
}

test.describe('block references and embeds', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('draws references, embeds and callouts in the preview', async () => {
    const vault = await prepareEmbedsVault(context);
    const run = await launchDokuApp(context, vault.notePath('Raccolta.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      const preview = page.locator('.markdown-preview').first();

      // ((goal)) reads as the block's text and stays a link to it.
      const reference = preview.locator('a[data-doku-link="blockRef"]').first();
      await expect(reference).toHaveText('Obiettivo principale');

      // The block embed brings the children; the section embed stops at the next heading.
      const block = preview.getByRole('region', { name: 'From Progetto' });
      await expect(block).toContainText('Obiettivo principale');
      await expect(block).toContainText('Rilascio entro dicembre');
      const section = preview.getByRole('region', { name: 'From Diario' });
      await expect(section).toContainText('Lavoro sul Progetto.');
      // Links inside an embed resolve from the embedded note.
      await expect(section.locator('a[data-link-status="resolved"]', { hasText: 'Progetto' })).toBeVisible();

      // A note that embeds itself shows one level and a notice.
      const self = preview.getByRole('region', { name: 'From Raccolta' });
      await expect(self).toContainText('This embed contains itself, so it is shown only once.');

      // The callout keeps its title and text.
      const callout = preview.getByRole('complementary', { name: 'Da ricontrollare' });
      await expect(callout).toContainText('Verificare le date.');
      await expect(preview).not.toContainText('[!WARNING]');

      // The embed header opens the note it comes from.
      await block.getByRole('button', { name: 'From Progetto' }).click();
      await expect(page.getByRole('tab', { name: /Progetto/, selected: true })).toBeVisible();
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('prints embeds in full and references as text in the PDF', async () => {
    test.skip(!hasWeasyExportRuntime(), 'WeasyPrint runtime or Pandoc is not installed.');
    test.skip(!hasPdfTools(), 'poppler-utils (pdftotext/pdfinfo) is required to audit the PDF.');
    test.setTimeout(180_000);
    const vault = await prepareEmbedsVault(context);
    const outputPath = join(context.rootDir, 'raccolta.pdf');
    const run = await launchDokuApp(context, vault.notePath('Raccolta.md'));
    try {
      const { page } = run;
      await waitForIndex(page);
      await stubSaveDialog(run.app, outputPath);
      await page.getByRole('button', { name: 'Export' }).click();
      const profiles = page.getByRole('radiogroup', { name: 'PDF profile' });
      await profiles.waitFor({ state: 'visible' });
      await profiles.getByRole('radio', { name: 'Web/print' }).click();
      await page.getByRole('button', { name: 'Export PDF', exact: true }).click();
      await expect(page.getByText('Export completed')).toBeVisible({ timeout: 120_000 });

      const text = readPdfText(outputPath).replace(/\s+/g, ' ');
      expect(text).toContain('Il punto: Obiettivo principale');
      expect(text).toContain('From Progetto');
      expect(text).toContain('Rilascio entro dicembre');
      expect(text).toContain('From Diario');
      expect(text).toContain('Lavoro sul Progetto');
      expect(text).toContain('Da ricontrollare');
      expect(text).toContain('This embed contains itself, so it is shown only once.');
      expect(text).not.toContain('((goal))');
      expect(text).not.toContain('{{embed');
      expect(text).not.toContain('[!WARNING]');
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
