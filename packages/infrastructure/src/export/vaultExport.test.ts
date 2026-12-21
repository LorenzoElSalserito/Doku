import { spawnSync } from 'node:child_process';
import { existsSync, promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SiteExportRequestSchema } from '@doku/schemas';
import { exportMarkdownVault, SiteExportService, VaultExportFailure } from './vaultExport.js';

const RUNTIME = resolve(__dirname, '../../../../build/export-runtime');
const bundled = join(RUNTIME, 'latex/bin/pandoc');
const pandoc = existsSync(bundled) ? bundled : spawnSync('which', ['pandoc'], { encoding: 'utf8' }).stdout.trim();

let base: string;
let vault: string;

async function write(path: string, content: string | Buffer) {
  const file = join(vault, ...path.split('/'));
  await fs.mkdir(join(file, '..'), { recursive: true });
  await fs.writeFile(file, content);
}

async function tree(folder: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (dir: string, prefix: string) => {
    for (const entry of (await fs.readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory()) await walk(join(dir, entry.name), `${prefix}${entry.name}/`);
      else out.push(`${prefix}${entry.name}`);
    }
  };
  await walk(folder, '');
  return out;
}

beforeEach(async () => {
  base = await fs.mkdtemp(join(tmpdir(), 'doku-vault-export-'));
  vault = join(base, 'vault');
  await write('Home.md', '# Home\n\nSee [[Atlas/Plan|the plan]] and ![[map.png]].\n');
  await write('Atlas/Plan.md', 'Back [home](../Home.md).\n');
  await write('img/map.png', Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  await write('.doku/config.json', '{}');
  await write('.obsidian/app.json', '{}');
});

afterEach(async () => {
  await fs.rm(base, { recursive: true, force: true });
});

describe('Markdown export', () => {
  it('writes the notes with relative links and copies the other files, leaving hidden folders out', async () => {
    const out = join(base, 'out');
    const result = await exportMarkdownVault(vault, out, 'relative');
    expect(result).toEqual({ destination: out, pages: 2, files: 1 });
    expect(await tree(out)).toEqual(['Atlas/Plan.md', 'Home.md', 'img/map.png']);
    expect(await fs.readFile(join(out, 'Home.md'), 'utf8')).toBe('# Home\n\nSee [the plan](Atlas/Plan.md) and ![](img/map.png).\n');
  });

  it('writes wikilinks when asked, and leaves the vault as it was', async () => {
    const out = join(base, 'out');
    await exportMarkdownVault(vault, out, 'wiki');
    expect(await fs.readFile(join(out, 'Atlas', 'Plan.md'), 'utf8')).toBe('Back [[Home|home]].\n');
    expect(await fs.readFile(join(vault, 'Atlas', 'Plan.md'), 'utf8')).toBe('Back [home](../Home.md).\n');
  });

  it('refuses a folder that is not empty, or one inside the vault', async () => {
    const full = join(base, 'full');
    await fs.mkdir(full);
    await fs.writeFile(join(full, 'mine.txt'), 'x');
    await expect(exportMarkdownVault(vault, full, 'wiki')).rejects.toEqual(new VaultExportFailure('destination-not-empty'));
    await expect(exportMarkdownVault(vault, join(vault, 'export'), 'wiki')).rejects.toEqual(new VaultExportFailure('destination-in-vault'));
    expect(await fs.readdir(full)).toEqual(['mine.txt']);
  });
});

const LABELS = {
  search: 'Search',
  searchPlaceholder: 'Search the notes',
  noResults: 'Nothing found',
  backlinks: 'Linked from',
  allNotes: 'All notes',
  theme: 'Theme',
  vaultRoot: 'Vault',
  skipToContent: 'Skip to content',
};

describe.skipIf(!pandoc)('website export', () => {
  const service = () =>
    new SiteExportService({
      pandocPath: pandoc,
      tableFilterPath: join(__dirname, 'tableWidths.lua'),
      fontsDir: join(RUNTIME, 'fonts'),
    });

  it('writes a page per note, the index, the search index and the files the pages use', async () => {
    const out = join(base, 'site');
    const request = SiteExportRequestSchema.parse({
      destination: out,
      title: 'My <vault>',
      language: 'en',
      theme: ":root { --color-base: #fff; }\n@font-face { font-family: 'X'; src: url('../fonts/X.ttf'); }",
      labels: LABELS,
      pages: [
        { path: 'Home.md', title: 'Home', tags: ['start'], content: '# Home\n\nSee [[Atlas/Plan|the plan]] and ![[map.png]].\n' },
        { path: 'Atlas/Plan.md', title: 'Plan', content: 'Back [home](../Home.md). A [[Missing]] note.\n' },
      ],
    });
    const progress: number[] = [];
    const result = await service().run(vault, request, ({ done }) => progress.push(done));
    expect(result).toEqual({ destination: out, pages: 2, files: 1 });
    const files = await tree(out);
    expect(files).toEqual(expect.arrayContaining(['Atlas/Plan.html', 'Home.html', 'index.html', 'img/map.png', '_doku/site.css', '_doku/site.js', '_doku/search-index.js']));
    const plan = await fs.readFile(join(out, 'Atlas', 'Plan.html'), 'utf8');
    expect(plan).toContain('<a href="../Home.html">home</a>');
    expect(plan).toContain('<span class="doku-note-link">Missing</span>');
    expect(plan).toContain('href="../_doku/site.css"');
    expect(plan).toContain('<h2 id="site-backlinks">Linked from</h2>');
    expect(plan).toContain('<a href="../Home.html">Home</a>');
    const home = await fs.readFile(join(out, 'Home.html'), 'utf8');
    expect(home).toContain('<img src="img/map.png"');
    expect(home).toContain('<title>Home · My &lt;vault&gt;</title>');
    expect(home).toContain('<li>#start</li>');
    // Nothing on the pages reaches the network.
    for (const page of [plan, home]) expect(page).not.toMatch(/(src|href)="(https?:)?\/\//);
    const css = await fs.readFile(join(out, '_doku', 'site.css'), 'utf8');
    expect(css).toContain('--color-base: #fff;');
    expect(css).not.toContain("url('../fonts/X.ttf')");
    const index = await fs.readFile(join(out, '_doku', 'search-index.js'), 'utf8');
    expect(index).toContain('"t":"Plan"');
    expect(index).toContain('\\u003cvault>');
    expect(progress.at(-1)).toBe(3);
  });

  it('shows the pictures the app drew from inside the site folder', async () => {
    const out = join(base, 'my & site');
    const request = SiteExportRequestSchema.parse({
      destination: out,
      title: 'Vault',
      language: 'en',
      theme: '',
      labels: LABELS,
      pages: [
        {
          path: 'Atlas/Plan.md',
          title: 'Plan',
          content: 'Before.\n\n```mermaid\ngraph LR\n  A --> B\n```\n\nAfter.\n',
          visualAssets: [{ index: 0, kind: 'mermaid', svg: '<svg xmlns="http://www.w3.org/2000/svg"></svg>' }],
        },
      ],
    });
    await service().run(vault, request);
    const plan = await fs.readFile(join(out, 'Atlas', 'Plan.html'), 'utf8');
    expect(plan).toContain('<img src="../_doku/visual/1/visual-0-mermaid.svg"');
    expect(plan).not.toContain(base);
    expect(plan).not.toContain('graph LR');
    await expect(fs.stat(join(out, '_doku', 'visual', '1', 'visual-0-mermaid.svg'))).resolves.toBeTruthy();
  });

  it('keeps the site files apart from a vault folder of the same name, and the site index apart from an index note', async () => {
    await write('_doku/notes.md', 'Mine.');
    await write('index.md', 'My own index.');
    const out = join(base, 'site');
    const request = SiteExportRequestSchema.parse({
      destination: out,
      title: 'Vault',
      language: 'en',
      theme: '',
      labels: LABELS,
      pages: [
        { path: '_doku/notes.md', title: 'notes', content: 'Mine.' },
        { path: 'index.md', title: 'index', content: 'My own index.' },
      ],
    });
    await service().run(vault, request);
    const files = await tree(out);
    expect(files).toEqual(expect.arrayContaining(['_doku/notes.html', 'index (2).html', 'index.html', '_doku-2/site.css']));
    expect(await fs.readFile(join(out, '_doku', 'notes.html'), 'utf8')).toContain('href="../_doku-2/site.css"');
    expect(await fs.readFile(join(out, 'index.html'), 'utf8')).toContain('<a class="site-skip" href="#content">Skip to content</a>');
  });

  it('says so when the bundled pandoc is missing, writing nothing', async () => {
    const out = join(base, 'site');
    const request = SiteExportRequestSchema.parse({ destination: out, title: 'Vault', language: 'en', theme: '', labels: LABELS, pages: [] });
    const missing = new SiteExportService({ pandocPath: undefined, tableFilterPath: '', fontsDir: '' });
    await expect(missing.run(vault, request)).rejects.toEqual(new VaultExportFailure('runtime-missing'));
    expect(existsSync(out)).toBe(false);
  });

  it('never writes a page outside the site folder', async () => {
    const request = SiteExportRequestSchema.parse({
      destination: join(base, 'site'),
      title: 'Vault',
      language: 'en',
      theme: '',
      labels: LABELS,
      pages: [{ path: '../escape.md', title: 'Escape', content: 'x' }],
    });
    await expect(service().run(vault, request)).rejects.toEqual(new VaultExportFailure('write-failed'));
    expect(existsSync(join(base, 'escape.html'))).toBe(false);
  });
});
