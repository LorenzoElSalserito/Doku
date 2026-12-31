import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VaultService } from './VaultService.js';

const BOARD = {
  nodes: [
    { id: 'n1', type: 'file', file: 'projects/Atlas.md', x: 0, y: 0, width: 400, height: 300 },
    { id: 'n2', type: 'text', text: 'Ideas from [[Zettelkasten]]\nand more', x: 480, y: 0, width: 260, height: 120 },
    { id: 'n3', type: 'file', file: 'assets/cover.png', x: 480, y: 180, width: 260, height: 160 },
    { id: 'n4', type: 'text', text: 'No links here', x: 0, y: 400, width: 200, height: 80, plugin: { keep: true } },
  ],
  edges: [{ id: 'e1', fromNode: 'n1', fromSide: 'right', toNode: 'n2', toSide: 'left', label: 'inspires' }],
};

/** Canvases (PRD V2.14, V2.23): backlinks from file and text nodes, creation, renames, broken files. */
describe('VaultService canvas', () => {
  let root: string;
  let service: VaultService;

  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };
  const read = (path: string) => fs.readFile(join(root, path), 'utf-8');

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-canvas-'));
    await write('projects/Atlas.md', '# Atlas\n');
    await write('Zettelkasten.md', '# Zettelkasten\n');
    await write('Other.md', 'See [[Atlas]].\n');
    await write('boards/Board.canvas', JSON.stringify(BOARD, null, 2));
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('lists a canvas among the backlinks of a note it shows, after the notes', async () => {
    expect(await service.backlinks('projects/Atlas.md')).toEqual([
      expect.objectContaining({ sourcePath: 'Other.md', line: 0 }),
      { sourcePath: 'boards/Board.canvas', sourceTitle: 'Board', line: 0 },
    ]);
  });

  it('lists a canvas among the backlinks of a note linked from a text node, with the text', async () => {
    expect(await service.backlinks('Zettelkasten.md')).toEqual([
      { sourcePath: 'boards/Board.canvas', sourceTitle: 'Board', line: 1, context: 'Ideas from [[Zettelkasten]] and more' },
    ]);
  });

  it('does not count canvases as notes', async () => {
    expect(service.status().counts.notes).toBe(3);
  });

  it('sees a canvas written later once it is reported', async () => {
    expect(await service.backlinks('Other.md')).toEqual([]);
    await write('Second.canvas', JSON.stringify({ nodes: [{ id: 'a', type: 'file', file: 'Other.md', x: 0, y: 0, width: 1, height: 1 }] }));
    await service.notifyChanged(['Second.canvas']);
    expect(await service.backlinks('Other.md')).toEqual([{ sourcePath: 'Second.canvas', sourceTitle: 'Second', line: 0 }]);
    await fs.rm(join(root, 'Second.canvas'));
    await service.notifyChanged(['Second.canvas']);
    expect(await service.backlinks('Other.md')).toEqual([]);
  });

  it('gives no links for a broken canvas', async () => {
    await write('boards/Board.canvas', '{ not json');
    await service.notifyChanged(['boards/Board.canvas']);
    expect(await service.backlinks('Zettelkasten.md')).toEqual([]);
  });

  it('reads a canvas, which is not in the index', async () => {
    const file = await service.read('boards/Board.canvas');
    expect(file.title).toBe('Board');
    expect(JSON.parse(file.content)).toEqual(BOARD);
    await expect(service.read('boards/Missing.canvas')).rejects.toThrow();
  });

  it('creates an empty canvas, adding the extension', async () => {
    const host = await service.createEntry('boards', 'Plan', 'canvas');
    expect(host).toBe(join(root, 'boards', 'Plan.canvas'));
    expect(JSON.parse(await read('boards/Plan.canvas'))).toEqual({ nodes: [], edges: [] });
    await expect(service.createEntry('boards', 'Plan.canvas', 'canvas')).rejects.toMatchObject({ code: 'already-exists' });
  });

  it('moves the file nodes of canvases with a renamed note, and says so first', async () => {
    const plan = await service.planRename('projects/Atlas.md', 'archive/Atlas 2.md');
    expect(plan.files).toContainEqual({ path: 'boards/Board.canvas', title: 'Board', links: 1 });
    const result = await service.rename('projects/Atlas.md', 'archive/Atlas 2.md');
    expect(result.updated).toContain('boards/Board.canvas');
    const after = JSON.parse(await read('boards/Board.canvas'));
    expect(after.nodes[0].file).toBe('archive/Atlas 2.md');
    // Everything else is kept, fields of other apps included.
    expect(after.nodes.slice(1)).toEqual(BOARD.nodes.slice(1));
    expect(after.edges).toEqual(BOARD.edges);
    expect(await service.backlinks('archive/Atlas 2.md')).toContainEqual({ sourcePath: 'boards/Board.canvas', sourceTitle: 'Board', line: 0 });
  });

  it('renames a canvas as a file, keeping its extension', async () => {
    await expect(service.rename('boards/Board.canvas', 'boards/Board.md')).rejects.toMatchObject({ code: 'invalid-name' });
    await service.rename('boards/Board.canvas', 'Plans.canvas');
    expect(JSON.parse(await read('Plans.canvas'))).toEqual(BOARD);
    expect(await service.backlinks('Zettelkasten.md')).toEqual([expect.objectContaining({ sourcePath: 'Plans.canvas' })]);
  });

  it('sets a broken file aside as .bak without touching it', async () => {
    await write('boards/Broken.canvas', '{ not json');
    expect(await service.setAside('boards/Broken.canvas')).toEqual({ path: 'boards/Broken.canvas.bak' });
    expect(await read('boards/Broken.canvas.bak')).toBe('{ not json');
    expect(await read('boards/Broken.canvas')).toBe('{ not json');
    expect(await service.setAside('boards/Broken.canvas')).toEqual({ path: 'boards/Broken.canvas.bak' });
    await write('boards/Broken.canvas', '{ still not json');
    const second = await service.setAside('boards/Broken.canvas');
    expect(await read(second.path)).toBe('{ still not json');
    expect(await service.setAside('boards/Broken.canvas')).toEqual(second);
    expect(second.path).toMatch(/^boards\/Broken\.canvas\..+\.bak$/);
    await write('boards/Broken.canvas', '{ asked twice');
    const [one, other] = await Promise.all([service.setAside('boards/Broken.canvas'), service.setAside('boards/Broken.canvas')]);
    expect(other).toEqual(one);
    await expect(service.setAside('../outside.canvas')).rejects.toMatchObject({ code: 'outside-vault' });
  });

  it('resolves links from notes to canvases by name, leaving note links to the index', async () => {
    expect(
      await service.resolveLinksWithCanvases('Other.md', [
        { kind: 'embed', target: 'board.canvas' },
        { kind: 'wiki', target: 'Atlas' },
        { kind: 'wiki', target: 'Nope.canvas' },
      ]),
    ).toEqual([{ status: 'resolved', path: 'boards/Board.canvas' }, { status: 'resolved', path: 'projects/Atlas.md' }, { status: 'missing' }]);
  });

  it('renames a note even when a canvas showing it broke since it was read', async () => {
    expect(await service.backlinks('projects/Atlas.md')).toContainEqual({ sourcePath: 'boards/Board.canvas', sourceTitle: 'Board', line: 0 });
    await fs.writeFile(join(root, 'boards/Board.canvas'), '{ broken', 'utf-8');
    await service.rename('projects/Atlas.md', 'projects/Atlas 3.md');
    expect(await read('boards/Board.canvas')).toBe('{ broken');
    expect(await read('projects/Atlas 3.md')).toBe('# Atlas\n');
  });

  it('rewrites links in text nodes when the note they link to is renamed', async () => {
    const plan = await service.planRename('Zettelkasten.md', 'Zettel.md');
    expect(plan.files).toContainEqual({ path: 'boards/Board.canvas', title: 'Board', links: 1 });
    await service.rename('Zettelkasten.md', 'Zettel.md');
    const after = JSON.parse(await read('boards/Board.canvas'));
    expect(after.nodes[1].text).toBe('Ideas from [[Zettel]]\nand more');
    expect(after.nodes[0]).toEqual(BOARD.nodes[0]);
    expect(after.nodes[3]).toEqual(BOARD.nodes[3]);
  });

  it('rewrites the embeds and links of notes when a canvas is renamed or moved', async () => {
    await write('Trip.md', 'Plan:\n\n![[Board.canvas]]\n\nAlso [the board](boards/Board.canvas) and [[Other]].\n');
    await service.notifyChanged(['Trip.md']);
    const plan = await service.planRename('boards/Board.canvas', 'maps/Week board.canvas');
    expect(plan.files).toContainEqual(expect.objectContaining({ path: 'Trip.md', links: 2 }));
    await service.rename('boards/Board.canvas', 'maps/Week board.canvas');
    expect(await read('Trip.md')).toBe(
      'Plan:\n\n![[Week board.canvas]]\n\nAlso [the board](maps/Week%20board.canvas) and [[Other]].\n',
    );
    expect(JSON.parse(await read('maps/Week board.canvas'))).toEqual(BOARD);
  });

  it('moves the file nodes of other canvases that show a renamed canvas', async () => {
    await write('Index.canvas', JSON.stringify({ nodes: [{ id: 'a', type: 'file', file: 'boards/Board.canvas', x: 0, y: 0, width: 1, height: 1 }], edges: [] }));
    await service.notifyChanged(['Index.canvas']);
    const plan = await service.planRename('boards/Board.canvas', 'Plans.canvas');
    expect(plan.files).toContainEqual({ path: 'Index.canvas', title: 'Index', links: 1 });
    await service.rename('boards/Board.canvas', 'Plans.canvas');
    expect(JSON.parse(await read('Index.canvas')).nodes[0].file).toBe('Plans.canvas');
    expect(JSON.parse(await read('Plans.canvas'))).toEqual(BOARD);
  });

  it('finds the files of a folder with a dot in its name when it moves in, is renamed and moves out', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'doku-outside-'));
    const live = new VaultService({ useCache: false });
    await (await live.open(root)).ready;
    const targets = async () => (await live.resolveLinksWithCanvases('Other.md', [
      { kind: 'wikilink', target: 'Paper.pdf' },
      { kind: 'wikilink', target: 'B.canvas' },
    ])).map((link) => (link.status === 'resolved' ? link.path : null));
    const settles = (paths: (string | null)[]) => vi.waitFor(async () => expect(await targets()).toEqual(paths), { timeout: 2000 });
    await settles([null, null]);
    await fs.mkdir(join(outside, 'Docs v1.2'));
    await fs.writeFile(join(outside, 'Docs v1.2', 'Paper.pdf'), '%PDF-1.4');
    await fs.writeFile(join(outside, 'Docs v1.2', 'B.canvas'), '{}');
    await fs.rename(join(outside, 'Docs v1.2'), join(root, 'Docs v1.2'));
    await settles(['Docs v1.2/Paper.pdf', 'Docs v1.2/B.canvas']);
    await fs.rename(join(root, 'Docs v1.2'), join(root, 'Docs v1.3'));
    await settles(['Docs v1.3/Paper.pdf', 'Docs v1.3/B.canvas']);
    await fs.rename(join(root, 'Docs v1.3'), join(outside, 'Docs v1.3'));
    await settles([null, null]);
    await live.close();
    await fs.rm(outside, { recursive: true });
  });
});
