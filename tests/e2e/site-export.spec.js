const fs = require('node:fs/promises');
const { join, relative } = require('node:path');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
const { expect, test } = require('@playwright/test');
const { cleanupDokuE2EContext, closeDokuApp, createDokuE2EContext, launchDokuApp } = require('./helpers/dokuApp.cjs');
const { prepareLinksVault, waitForIndex } = require('./helpers/linksVault.cjs');

/**
 * The vault as a website and as Markdown: every note becomes a page that
 * opens from the disk with no network at all, links go from page to page,
 * each page lists the notes that link to it, the search finds notes offline,
 * diagrams and canvases are pictures, and the theme follows the app's.
 * The Markdown export rewrites the links in the style chosen; the vault
 * itself is left exactly as it was.
 */

// A 1×1 PNG.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const TRIP = {
  nodes: [
    { id: 't1', type: 'text', text: 'Plan', x: 0, y: 0, width: 260, height: 140, color: '4' },
    { id: 't2', type: 'text', text: 'Route', x: 400, y: 0, width: 260, height: 140 },
  ],
  edges: [{ id: 'e1', fromNode: 't1', fromSide: 'right', toNode: 't2', toSide: 'left' }],
};

const EXTRA = {
  'Atlas/Mappa del viaggio.md': [
    '---',
    'tags: [viaggio]',
    '---',
    '# Mappa del viaggio',
    '',
    'Torna a [[Home]] o leggi il [[Diario#Oggi|diario di oggi]].',
    '',
    '![[cartina.png]]',
    '',
    '![Foto dal web](https://example.invalid/foto.png)',
    '',
    '![[Trip.canvas]]',
    '',
    '```mermaid',
    'graph LR',
    '  A[Partenza] --> B[Arrivo]',
    '```',
    '',
    'Parola rara: zibaldone.',
    '',
  ].join('\n'),
  'Atlas/img/cartina.png': PNG,
  'Trip.canvas': JSON.stringify(TRIP),
};

async function writeTree(root, files) {
  for (const [path, content] of Object.entries(files)) {
    const file = join(root, ...path.split('/'));
    await fs.mkdir(join(file, '..'), { recursive: true });
    await fs.writeFile(file, content);
  }
}

async function snapshot(root) {
  const out = {};
  const walk = async (folder) => {
    for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
      if (entry.name === '.doku') continue;
      const path = join(folder, entry.name);
      if (entry.isDirectory()) await walk(path);
      else out[relative(root, path)] = createHash('sha256').update(await fs.readFile(path)).digest('hex');
    }
  };
  await walk(root);
  return out;
}

async function stubPicker(app, path) {
  await app.evaluate(async ({ dialog }, target) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [target] });
  }, path);
}

async function openVaultExport(page) {
  await page.keyboard.press('Control+K');
  const palette = page.getByRole('dialog', { name: 'Command palette' });
  await palette.getByRole('combobox').fill('export the vault');
  await expect(palette.getByRole('option', { selected: true })).toContainText('Export the vault…');
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Export the vault' });
  await expect(dialog).toBeVisible();
  return dialog;
}

/** Opens `file` in a window of its own session that records every request leaving the disk. */
async function openSiteWindow(app, file, colorScheme) {
  const url = pathToFileURL(file).href;
  const opened = app.waitForEvent('window', (window) => window.url() === url);
  await app.evaluate(async ({ BrowserWindow, nativeTheme, session }, { url: target, scheme }) => {
    nativeTheme.themeSource = scheme;
    const ses = session.fromPartition('doku-site-check');
    globalThis.__siteRequests = [];
    ses.webRequest.onBeforeRequest((details, callback) => {
      if (!details.url.startsWith('file:')) globalThis.__siteRequests.push(details.url);
      callback({});
    });
    const window = new BrowserWindow({ width: 1100, height: 800, show: true, webPreferences: { session: ses, sandbox: true } });
    await window.loadURL(target);
  }, { url, scheme: colorScheme });
  return opened;
}

test.describe('vault export', () => {
  let context;

  test.beforeEach(async () => {
    context = createDokuE2EContext();
  });

  test.afterEach(async () => {
    await cleanupDokuE2EContext(context);
  });

  test('writes a website that opens offline, links its pages, lists backlinks and finds notes', async () => {
    test.setTimeout(120_000);
    const vault = await prepareLinksVault(context, {
      features: { vault: true, links: true, import: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await writeTree(vault.vaultDir, EXTRA);
    const before = await snapshot(vault.vaultDir);
    const site = join(context.rootDir, 'exports', 'Il mio sito');
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { app, page } = run;
      await waitForIndex(page);
      const dialog = await openVaultExport(page);
      await expect(dialog.getByRole('radio', { name: /Website/ })).toBeChecked();
      await dialog.getByRole('textbox', { name: 'Site title' }).fill('Quaderno');
      await stubPicker(app, site);
      await dialog.getByRole('button', { name: 'Choose folder…' }).click();
      await expect(dialog.getByText(site)).toBeVisible();
      await dialog.getByRole('button', { name: 'Export' }).click();
      await expect(dialog.getByRole('status')).toHaveText('Website ready: 5 pages and 1 files.', { timeout: 60_000 });

      // The files of the site, nothing from the vault's hidden folders.
      for (const path of ['index.html', 'Home.html', 'Diario.html', 'Atlas/Mappa del viaggio.html', 'Atlas/img/cartina.png', '_doku/site.css', '_doku/site.js', '_doku/search-index.js', '_doku/fonts/Inter.ttf']) {
        await expect(fs.stat(join(site, ...path.split('/')))).resolves.toBeTruthy();
      }
      await expect(fs.stat(join(site, '.doku'))).rejects.toThrow();
      const css = await fs.readFile(join(site, '_doku', 'site.css'), 'utf8');
      expect(css).toContain("[data-theme='dark']");
      expect(css).toContain('--color-base');
      const map = await fs.readFile(join(site, 'Atlas', 'Mappa del viaggio.html'), 'utf8');
      // The diagram and the canvas as pictures drawn by the app; the properties are not text.
      expect(map.match(/<img src="\.\.\/_doku\/visual\/\d+\/visual-\d+-(mermaid|canvas)\.(png|svg)"/g)?.length).toBe(2);
      expect(map).not.toContain('tags: [viaggio]');
      expect(map).toContain('<li>#viaggio</li>');

      const win = await openSiteWindow(app, join(site, 'Atlas', 'Mappa del viaggio.html'), 'light');
      await expect(win.getByRole('heading', { level: 1, name: 'Mappa del viaggio' })).toBeVisible();
      await expect(win.locator('html')).toHaveAttribute('data-theme', 'light');
      await expect(win.locator('img[src="img/cartina.png"]')).toHaveJSProperty('naturalWidth', 1);
      for (const image of await win.locator('main img').all()) {
        expect(await image.evaluate((node) => node.complete && node.naturalWidth > 0)).toBe(true);
      }
      expect(await win.evaluate(() => getComputedStyle(document.body).fontFamily)).toBeTruthy();

      // A picture from the web is a link, and the page's policy allows no network at all.
      await expect(win.getByRole('link', { name: 'Foto dal web' })).toHaveAttribute('href', 'https://example.invalid/foto.png');
      expect(await win.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')).toContain("default-src 'none'");

      // The theme switch.
      const theme = win.getByRole('button', { name: 'Dark theme' });
      await expect(theme).toHaveAttribute('aria-pressed', 'false');
      await theme.click();
      await expect(win.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect(theme).toHaveAttribute('aria-pressed', 'true');
      const dark = await win.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
      await theme.click();
      expect(await win.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).not.toBe(dark);

      // A link to a heading of another page.
      await win.getByRole('link', { name: 'diario di oggi' }).click();
      await expect(win).toHaveURL(/\/Diario\.html#oggi$/);
      await expect(win.getByRole('heading', { level: 1, name: 'Diario' })).toBeVisible();
      // An unresolved link stays a word; the page lists the notes that link to it.
      const backlinks = win.getByRole('region', { name: 'Linked from' });
      await expect(backlinks.getByRole('link')).toHaveText(['Home', 'Mappa del viaggio']);

      // The search, by keyboard, finds a word in the body of a note.
      const search = win.getByRole('combobox', { name: 'Search' });
      await search.fill('zibaldone');
      const results = win.getByRole('listbox', { name: 'Search' });
      await expect(results.getByRole('option')).toHaveCount(1);
      await expect(results.getByRole('option')).toContainText('Mappa del viaggio');
      await search.press('ArrowDown');
      await search.press('Enter');
      await expect(win).toHaveURL(/\/Atlas\/Mappa%20del%20viaggio\.html$/);
      await win.getByRole('combobox', { name: 'Search' }).fill('nessuna-parola-qui');
      await expect(win.getByText('No notes found.')).toBeVisible();

      // The index of every note.
      await win.getByRole('link', { name: 'Quaderno' }).first().click();
      await expect(win.getByRole('heading', { level: 1, name: 'Quaderno' })).toBeVisible();
      await expect(win.locator('main li a')).toHaveCount(5);

      expect(await app.evaluate(() => globalThis.__siteRequests)).toEqual([]);
      expect(await snapshot(vault.vaultDir)).toEqual(before);
    } finally {
      await closeDokuApp(run.app);
    }
  });

  test('writes the vault as Markdown with the links in the style chosen, and refuses a folder that is not empty', async () => {
    const vault = await prepareLinksVault(context, {
      features: { vault: true, links: true, import: true },
      defaultMarkdownAppPrompt: { dismissed: true, shown: true },
    });
    await writeTree(vault.vaultDir, EXTRA);
    const before = await snapshot(vault.vaultDir);
    const full = join(context.rootDir, 'exports', 'full');
    await writeTree(full, { 'keep.txt': 'mine' });
    const out = join(context.rootDir, 'exports', 'markdown');
    const run = await launchDokuApp(context, vault.notePath('Home.md'));
    try {
      const { app, page } = run;
      await waitForIndex(page);
      const dialog = await openVaultExport(page);
      await dialog.getByText('Markdown files', { exact: true }).click();
      await expect(dialog.getByRole('radio', { name: /Wikilinks/ })).toBeChecked();
      await dialog.getByText('Markdown links', { exact: true }).click();
      await stubPicker(app, full);
      await dialog.getByRole('button', { name: 'Choose folder…' }).click();
      await dialog.getByRole('button', { name: 'Export' }).click();
      await expect(dialog.getByRole('alert')).toHaveText('This folder is not empty. Choose a new or empty folder.');
      expect(await fs.readdir(full)).toEqual(['keep.txt']);

      await stubPicker(app, out);
      await dialog.getByRole('button', { name: 'Choose folder…' }).click();
      await dialog.getByRole('button', { name: 'Export' }).click();
      await expect(dialog.getByRole('status')).toHaveText('Export ready: 5 notes and 2 other files.');
      expect(await fs.readFile(join(out, 'Home.md'), 'utf8')).toBe(
        '# Home\n\nVedi [Progetto](Progetto.md) e [[Nuova idea]].\n\nPoi [il diario](Diario.md#Oggi).\n',
      );
      const map = await fs.readFile(join(out, 'Atlas', 'Mappa del viaggio.md'), 'utf8');
      expect(map).toContain('Torna a [Home](../Home.md) o leggi il [diario di oggi](../Diario.md#oggi).');
      expect(map).toContain('![](img/cartina.png)');
      expect(map).toContain('![](../Trip.canvas)');
      await expect(fs.stat(join(out, 'Trip.canvas'))).resolves.toBeTruthy();
      await expect(fs.stat(join(out, '.doku'))).rejects.toThrow();
      expect(await snapshot(vault.vaultDir)).toEqual(before);
    } finally {
      await closeDokuApp(run.app);
    }
  });
});
