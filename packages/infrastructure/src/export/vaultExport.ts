import { execFile } from 'node:child_process';
import { constants as fsConstants, promises as fs } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join, relative } from 'node:path';
import {
  createFileCatalog,
  createLinkCatalog,
  normalizeNoteLinks,
  normalizeVaultPath,
  vaultPathDirname,
  parseNote,
  planSite,
  type MarkdownLinkStyle,
  type SitePage,
} from '@doku/domain';
import type { SiteExportRequest, VaultExportError, VaultExportProgress } from '@doku/schemas';
import { checkEmptyDestination, DestinationError } from '../import/destination.js';
import { progressTicker } from '../progress.js';
import { drawFormulas } from './formulas.js';
import { escapeHtml } from './htmlText.js';
import { joinFormulaLines, pandocFilterEnv, pandocInputFormat } from './pandocInput.js';
import { materializeVisualAssets } from './visualAssets.js';
import { offlineMedia, SITE_FONTS, SITE_SCRIPT, SITE_THEME_BOOT, siteContentPolicy, siteStylesheet } from './siteAssets.js';

/** Folder of the site's own files (stylesheet, script, fonts, search index, pictures). */
export const SITE_FILES = '_doku';

/** The folder of the site's own files: `_doku`, or `_doku-2`… when the vault has a folder of that name. */
export function siteFilesFolder(vaultPaths: readonly string[]): string {
  const top = new Set(vaultPaths.filter((path) => path.includes('/')).map((path) => path.slice(0, path.indexOf('/')).toLowerCase()));
  let folder = SITE_FILES;
  for (let n = 2; top.has(folder); n += 1) folder = `${SITE_FILES}-${n}`;
  return folder;
}

const NOTE_EXTENSION = /\.(md|markdown|mdown)$/i;
const MAX_NOTE_BYTES = 20 * 1024 * 1024;

export class VaultExportFailure extends Error {
  constructor(readonly code: VaultExportError) {
    super(code);
  }
}

interface VaultFile {
  path: string;
  absolute: string;
}

/** Every file of the vault but the hidden ones (`.doku`, `.git`, `.trash`, app settings) and links. */
export async function listVaultFiles(root: string): Promise<VaultFile[]> {
  const files: VaultFile[] = [];
  const walk = async (folder: string) => {
    const entries = await fs.readdir(folder, { withFileTypes: true });
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const absolute = join(folder, entry.name);
      if (entry.isDirectory()) await walk(absolute);
      else if (entry.isFile()) files.push({ path: relative(root, absolute).split(/[\\/]/).join('/'), absolute });
    }
  };
  await walk(root);
  return files;
}

async function destinationFor(root: string, destination: string): Promise<string> {
  try {
    return await checkEmptyDestination(root, destination);
  } catch (error) {
    if (!(error instanceof DestinationError)) throw error;
    throw new VaultExportFailure(
      error.problem === 'not-empty' ? 'destination-not-empty' : error.problem === 'inside-source' ? 'destination-in-vault' : 'write-failed',
    );
  }
}

async function writeNew(path: string, content: string | Buffer): Promise<void> {
  await fs.mkdir(dirname(path), { recursive: true });
  await fs.writeFile(path, content, { flag: 'wx' });
}

async function copyNew(from: string, to: string): Promise<void> {
  await fs.mkdir(dirname(to), { recursive: true });
  await fs.copyFile(from, to, fsConstants.COPYFILE_EXCL);
}

const target = (base: string, vaultPath: string) => join(base, ...vaultPath.split('/'));


/**
 * The vault as plain files in a new folder: notes with their links written in
 * `style`, every other file copied as it is. The vault itself is only read.
 */
export async function exportMarkdownVault(
  root: string,
  destination: string,
  style: MarkdownLinkStyle,
  onProgress?: (progress: VaultExportProgress) => void,
): Promise<{ destination: string; pages: number; files: number }> {
  const out = await destinationFor(root, destination);
  const files = await listVaultFiles(root);
  const notes = files.filter((file) => NOTE_EXTENSION.test(file.path));
  const texts = new Map<string, string>();
  for (const note of notes) {
    const stat = await fs.stat(note.absolute);
    if (stat.size <= MAX_NOTE_BYTES) texts.set(note.path, await fs.readFile(note.absolute, 'utf8'));
  }
  const catalog = createLinkCatalog(
    [...texts].map(([path, text]) => ({ path, aliases: parseNote(path, text).aliases })),
  );
  const others = createFileCatalog(files.filter((file) => !NOTE_EXTENSION.test(file.path)).map((file) => file.path));
  const tick = progressTicker(files.length, onProgress);
  try {
    await fs.mkdir(out, { recursive: true });
    for (const file of files) {
      const text = texts.get(file.path);
      if (text !== undefined) await writeNew(target(out, file.path), normalizeNoteLinks(file.path, text, { style, catalog, files: others }));
      else await copyNew(file.absolute, target(out, file.path));
      await tick();
    }
  } catch {
    throw new VaultExportFailure('write-failed');
  }
  return { destination: out, pages: texts.size, files: files.length - texts.size };
}

export interface SiteExportOptions {
  /** The bundled pandoc; without it the website cannot be written. */
  pandocPath: string | undefined;
  tableFilterPath: string;
  /** Fonts of the export runtime (`Inter.ttf`…). */
  fontsDir: string;
}


const hrefOf = (path: string) => path.split('/').map(encodeURIComponent).join('/');

/** `../` back to the site folder from the page at `htmlPath`. */
const rootFrom = (htmlPath: string) => '../'.repeat(htmlPath.split('/').length - 1);

/**
 * A static website of the vault: one page per note (pandoc, the same reading
 * as the PDFs), an index of every note, the pages that link to each page, an
 * offline search, the theme of the app in light and dark, and the files the
 * pages use. Opens from the disk without any network.
 */
export class SiteExportService {
  constructor(private readonly options: SiteExportOptions) {}

  async run(
    root: string,
    request: SiteExportRequest,
    onProgress?: (progress: VaultExportProgress) => void,
  ): Promise<{ destination: string; pages: number; files: number }> {
    // Pages are written at their note's path: only paths inside the site folder.
    if (request.pages.some((page) => normalizeVaultPath(page.path) !== page.path)) {
      throw new VaultExportFailure('write-failed');
    }
    if (!this.options.pandocPath) throw new VaultExportFailure('runtime-missing');
    const out = await destinationFor(root, request.destination);
    const vaultFiles = await listVaultFiles(root);
    const own = siteFilesFolder([...vaultFiles.map((file) => file.path), ...request.pages.map((page) => page.path)]);
    const others = vaultFiles.filter((file) => !NOTE_EXTENSION.test(file.path));
    const plan = planSite(request.pages, createFileCatalog(others.map((file) => file.path)));
    const byPath = new Map(others.map((file) => [file.path, file.absolute]));
    const tick = progressTicker(plan.pages.length + plan.attachments.length, onProgress);
    const sources = new Map(request.pages.map((page) => [page.path, page]));
    try {
      await fs.mkdir(join(out, own), { recursive: true });
      await this.writeSiteFiles(out, own, request, plan.pages);
      const texts: { p: string; t: string; x: string }[] = new Array(plan.pages.length);
      // A few pandoc runs at a time: fast on a large vault, gentle on the machine.
      const workers = Math.max(1, Math.min(3, Math.floor(cpus().length / 2)));
      let next = 0;
      let failed = false;
      // A page that fails stops the others before their next page; the export answers once all have stopped.
      const runs = await Promise.allSettled(
        Array.from({ length: workers }, async () => {
          while (!failed && next < plan.pages.length) {
            const index = next++;
            const page = plan.pages[index]!;
            try {
              const html = await this.renderPage(out, own, index, page, sources.get(page.path)?.visualAssets);
              await writeNew(target(out, page.htmlPath), this.pageDocument(request, own, page, html));
              texts[index] = { p: page.htmlPath, t: page.title, x: plainText(html).slice(0, 4000) };
            } catch (error) {
              failed = true;
              throw error;
            }
            await tick();
          }
        }),
      );
      const failure = runs.find((run): run is PromiseRejectedResult => run.status === 'rejected');
      if (failure) throw failure.reason;
      const index = `window.DOKU_SITE = ${JSON.stringify({ title: request.title, pages: texts }).replace(/</g, '\\u003c')};\n`;
      await writeNew(join(out, own, 'search-index.js'), index);
      for (const path of plan.attachments) {
        const from = byPath.get(path);
        if (from) await copyNew(from, target(out, path));
        await tick();
      }
    } catch (error) {
      if (error instanceof VaultExportFailure) throw error;
      throw new VaultExportFailure('write-failed');
    }
    return { destination: out, pages: plan.pages.length, files: plan.attachments.length };
  }

  private async writeSiteFiles(out: string, own: string, request: SiteExportRequest, pages: readonly SitePage[]): Promise<void> {
    const fonts = [];
    for (const font of SITE_FONTS) {
      try {
        await copyNew(join(this.options.fontsDir, font.file), join(out, own, 'fonts', font.file));
        fonts.push(font);
      } catch {
        // A font the runtime lacks: the page falls back to the system's.
      }
    }
    await writeNew(join(out, own, 'site.css'), siteStylesheet(request.theme, fonts));
    await writeNew(join(out, own, 'site.js'), SITE_SCRIPT);
    await writeNew(join(out, 'index.html'), this.indexDocument(request, own, pages));
  }

  private async renderPage(
    out: string,
    own: string,
    index: number,
    page: SitePage,
    assets: SiteExportRequest['pages'][number]['visualAssets'],
  ): Promise<string> {
    const pictures = join(out, own, 'visual', String(index + 1));
    let markdown = page.markdown;
    if (assets?.length) {
      await fs.mkdir(pictures, { recursive: true });
      const absolute = pictures.replace(/\\/g, '/').replace(/ /g, '%20');
      // Pictures drawn by the app sit in the site folder: linked from the page, not from the disk.
      markdown = (await materializeVisualAssets(markdown, assets, pictures, 'png-or-svg')).markdown
        .split(`](${absolute}/`)
        .join(`](${rootFrom(page.htmlPath)}${own}/visual/${index + 1}/`);
    }
    // MathML, which browsers draw by themselves: no stylesheet or fonts to carry along.
    return drawFormulas(offlineMedia(await this.pandoc(markdown)), 'mathml');
  }

  private pandoc(markdown: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const child = execFile(
        this.options.pandocPath!,
        [
          pandocInputFormat({ noteLinks: true }),
          '--to=html5',
          '--wrap=none',
          '--no-highlight',
          `--lua-filter=${this.options.tableFilterPath}`,
        ],
        { env: { ...process.env, ...pandocFilterEnv({ noteLinks: true }) }, maxBuffer: 256 * 1024 * 1024 },
        (error, stdout) => (error ? reject(new VaultExportFailure('write-failed')) : resolve(stdout)),
      );
      child.stdin?.end(joinFormulaLines(markdown));
    });
  }

  private head(request: SiteExportRequest, own: string, title: string, base: string): string {
    return [
      '<!doctype html>',
      `<html lang="${request.language}" data-site-root="${base}">`,
      '<head>',
      '<meta charset="utf-8">',
      `<meta http-equiv="Content-Security-Policy" content="${siteContentPolicy()}">`,
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      `<title>${escapeHtml(title)}</title>`,
      `<script>${SITE_THEME_BOOT}</script>`,
      `<link rel="stylesheet" href="${base}${own}/site.css">`,
      '</head>',
      '<body>',
      `<a class="site-skip" href="#content">${escapeHtml(request.labels.skipToContent)}</a>`,
      '<header class="site-header">',
      `<a class="site-header__title" href="${base}index.html">${escapeHtml(request.title)}</a>`,
      '<div class="site-search" role="search">',
      `<input type="search" aria-label="${escapeHtml(request.labels.search)}" placeholder="${escapeHtml(request.labels.searchPlaceholder)}" role="combobox" aria-expanded="false" aria-controls="site-results" aria-autocomplete="list" autocomplete="off">`,
      `<ul id="site-results" class="site-search__results" role="listbox" aria-label="${escapeHtml(request.labels.search)}" data-empty="${escapeHtml(request.labels.noResults)}" hidden></ul>`,
      '</div>',
      `<button type="button" class="site-theme" aria-pressed="false">${escapeHtml(request.labels.theme)}</button>`,
      '</header>',
    ].join('\n');
  }

  private foot(own: string, base: string): string {
    return [`<script src="${base}${own}/search-index.js"></script>`, `<script src="${base}${own}/site.js"></script>`, '</body>', '</html>', ''].join('\n');
  }

  private pageDocument(request: SiteExportRequest, own: string, page: SitePage, html: string): string {
    const base = rootFrom(page.htmlPath);
    const folder = vaultPathDirname(page.path);
    const backlinks = page.backlinks.length
      ? [
          `<section class="site-backlinks" aria-labelledby="site-backlinks">`,
          `<h2 id="site-backlinks">${escapeHtml(request.labels.backlinks)}</h2>`,
          '<ul>',
          ...page.backlinks.map((link) => `<li><a href="${base}${hrefOf(link.htmlPath)}">${escapeHtml(link.title)}</a></li>`),
          '</ul>',
          '</section>',
        ].join('\n')
      : '';
    const tags = page.tags.length ? `<ul class="site-tags">${page.tags.map((tag) => `<li>#${escapeHtml(tag)}</li>`).join('')}</ul>` : '';
    return [
      this.head(request, own, `${page.title} · ${request.title}`, base),
      '<main id="content" class="site-main">',
      folder ? `<p class="site-breadcrumb">${escapeHtml(folder)}</p>` : '',
      '<article>',
      `<h1>${escapeHtml(page.title)}</h1>`,
      tags,
      html,
      '</article>',
      backlinks,
      '</main>',
      this.foot(own, base),
    ]
      .filter(Boolean)
      .join('\n');
  }

  private indexDocument(request: SiteExportRequest, own: string, pages: readonly SitePage[]): string {
    const folders = new Map<string, SitePage[]>();
    for (const page of pages) {
      const folder = vaultPathDirname(page.path);
      folders.set(folder, [...(folders.get(folder) ?? []), page]);
    }
    const collator = new Intl.Collator(request.language, { numeric: true, sensitivity: 'base' });
    const sections = [...folders.keys()]
      .sort((a, b) => (a === '' ? -1 : b === '' ? 1 : collator.compare(a, b)))
      .map((folder) =>
        [
          `<h2>${escapeHtml(folder || request.labels.vaultRoot)}</h2>`,
          '<ul>',
          ...folders
            .get(folder)!
            .sort((a, b) => collator.compare(a.title, b.title))
            .map((page) => `<li><a href="${hrefOf(page.htmlPath)}">${escapeHtml(page.title)}</a></li>`),
          '</ul>',
        ].join('\n'),
      );
    return [
      this.head(request, own, request.title, ''),
      '<main id="content" class="site-main site-index">',
      `<h1>${escapeHtml(request.title)}</h1>`,
      `<p class="site-breadcrumb">${escapeHtml(request.labels.allNotes)}</p>`,
      ...sections,
      '</main>',
      this.foot(own, ''),
    ].join('\n');
  }
}

/** The words of a page, for the search. */
function plainText(html: string): string {
  return html
    // The TeX source kept inside a formula: the drawn symbols are enough to find it.
    .replace(/<annotation\b[^>]*>[^<]*<\/annotation>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    // A tag closed before punctuation leaves no gap in the words: "today." not "today .".
    .replace(/ ([.,;:!?)])/g, '$1')
    .trim();
}
