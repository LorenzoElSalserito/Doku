import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ImportService } from './ImportService.js';
import { buildZip } from './zipWriter.testkit.js';

const symlinks = process.platform !== 'win32';
const labels = { bookmarks: 'Bookmarks' };
const H = '0123456789abcdef0123456789abcdef';

/** Every file under `root` with a hash of its bytes: to see that the source did not change. */
async function snapshot(root: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const walk = async (folder: string) => {
    for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (entry.isFile()) out[relative(root, path)] = createHash('sha256').update(await fs.readFile(path)).digest('hex');
      else out[relative(root, path)] = 'link';
    }
  };
  await walk(root);
  return out;
}

async function tree(root: string): Promise<string[]> {
  return Object.keys(await snapshot(root)).sort();
}

describe('ImportService', () => {
  let base: string;
  let service: ImportService;
  const write = async (path: string, content: string | Buffer) => {
    await fs.mkdir(join(path, '..'), { recursive: true });
    await fs.writeFile(path, content);
  };

  beforeEach(async () => {
    base = await mkdtemp(join(tmpdir(), 'doku-import-'));
    service = new ImportService({ tempDir: base });
  });
  afterEach(async () => {
    await fs.rm(base, { recursive: true, force: true });
  });

  it('imports an Obsidian vault into a new folder without changing the source, links left out', async () => {
    const source = join(base, 'obsidian');
    await write(join(source, 'Home.md'), '# Home\n\n![[cover.png]]\n');
    await write(join(source, 'cover.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 3]));
    await write(join(source, '.obsidian/app.json'), '{}');
    await write(join(source, '.obsidian/bookmarks.json'), JSON.stringify({ items: [{ type: 'file', path: 'Home.md' }] }));
    const outside = join(base, 'outside');
    await write(join(outside, 'secret.md'), 'secret');
    if (symlinks) await fs.symlink(outside, join(source, 'Linked'));
    const before = await snapshot(source);

    const preview = await service.preview({ kind: 'obsidian', source, labels });
    expect(preview).toMatchObject({ notes: 2, attachments: 1 });
    if (symlinks) expect(preview.skipped).toContainEqual({ code: 'link-skipped', path: 'Linked' });

    const destination = join(base, 'new', 'Vault');
    const progress: number[] = [];
    const report = await service.run({ kind: 'obsidian', source, labels }, destination, ({ done }) => progress.push(done));
    expect(report).toMatchObject({ notes: 2, attachments: 1 });
    expect(await tree(destination)).toEqual(['Bookmarks.md', 'Home.md', 'cover.png']);
    expect(await fs.readFile(join(destination, 'cover.png'))).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 3]));
    expect(progress.at(-1)).toBe(3);
    expect(await snapshot(source)).toEqual(before);
  });

  it('writes only into a new or empty folder, apart from the source', async () => {
    const source = join(base, 'logseq');
    await write(join(source, 'pages/A.md'), '- a\n');
    const full = join(base, 'full');
    await write(join(full, 'keep.md'), 'mine');
    await expect(service.run({ kind: 'logseq', source, labels }, full)).rejects.toMatchObject({ code: 'destination-not-empty' });
    expect(await tree(full)).toEqual(['keep.md']);
    await expect(service.run({ kind: 'logseq', source, labels }, join(source, 'inside'))).rejects.toMatchObject({ code: 'destination-in-source' });
    await expect(service.run({ kind: 'logseq', source, labels }, base)).rejects.toMatchObject({ code: expect.stringMatching(/destination-/) });
    await expect(service.run({ kind: 'logseq', source, labels }, 'relative/path')).rejects.toMatchObject({ code: 'write-failed' });
    await expect(service.preview({ kind: 'logseq', source: join(base, 'missing'), labels })).rejects.toMatchObject({ code: 'source-not-found' });

    const empty = join(base, 'empty');
    await fs.mkdir(empty);
    await service.run({ kind: 'logseq', source, labels }, empty);
    // The graph's daily note names carry on in the new vault.
    expect(await tree(empty)).toEqual([join('.doku', 'config.json'), 'A.md']);
    expect(JSON.parse(await fs.readFile(join(empty, '.doku/config.json'), 'utf8'))).toEqual({ journal: { format: 'yyyy_MM_dd' } });
  });

  it('imports a Notion archive, also when it is split into archives inside it', async () => {
    const pages = buildZip([
      { name: `Home ${H}.md`, data: `# Home\n\n![pic](Home%20${H}/pic.png)\n`, deflate: true },
      { name: `Home ${H}/pic.png`, data: Buffer.from([1, 2, 3]) },
      { name: `Home ${H}/Tasks ${H}.csv`, data: 'Name,Done\nWrite,Yes\n' },
    ]);
    const single = join(base, 'single.zip');
    await fs.writeFile(single, pages);
    const out = join(base, 'out1');
    const report = await service.run({ kind: 'notion', source: single, labels }, out);
    expect(report).toMatchObject({ notes: 3, attachments: 1, databases: 1 });
    expect(await tree(out)).toEqual(['Home.md', 'Home/Tasks.md', 'Home/Tasks/Write.md', 'Home/pic.png'].map((path) => join(...path.split('/'))));
    expect(await fs.readFile(join(out, 'Home.md'), 'utf8')).toBe('# Home\n\n![pic](Home/pic.png)\n');

    const split = join(base, 'split.zip');
    await fs.writeFile(split, buildZip([{ name: 'Export-abc-Part-1.zip', data: pages }]));
    const out2 = join(base, 'out2');
    await service.run({ kind: 'notion', source: split, labels }, out2);
    expect(await tree(out2)).toEqual(await tree(out));
    // The parts unpacked on the way are gone.
    expect((await fs.readdir(base)).filter((name) => name.startsWith('doku-import-'))).toEqual([]);

    const notZip = join(base, 'notes.txt');
    await fs.writeFile(notZip, 'x'.repeat(100));
    await expect(service.preview({ kind: 'notion', source: notZip, labels })).rejects.toMatchObject({ code: 'not-a-zip' });
  });

  it('leaves out a damaged entry of an archive and says so, importing the rest', async () => {
    const bytes = buildZip([
      { name: 'Good.md', data: '# Good\n' },
      { name: 'img.png', data: Buffer.from('not really a picture, but bytes') },
    ]);
    // Damage the picture's bytes: its CRC no longer matches.
    const at = bytes.indexOf(Buffer.from('not really'));
    bytes[at] ^= 0xff;
    const file = join(base, 'damaged.zip');
    await fs.writeFile(file, bytes);
    const out = join(base, 'out');
    const report = await service.run({ kind: 'notion', source: file, labels }, out);
    expect(await tree(out)).toEqual(['Good.md']);
    expect(report).toMatchObject({ notes: 1, attachments: 0 });
    expect(report.skipped).toContainEqual({ code: 'unreadable', path: 'img.png' });
  });
});
