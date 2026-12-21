import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultService } from './VaultService.js';

/** Notes and resolved links for the graph view (PRD V2.13). */
describe('VaultService graph', () => {
  let root: string;
  let service: VaultService;

  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-graph-'));
    await write('Home.md', '---\ntags: [Hub]\n---\nSee [[Doku]], [[Doku|again]], [Kite](Projects/Kite.md), [[Home]], [[Nowhere]] and ![](pic.png).\n');
    await write('Projects/Doku.md', '# Doku\nBack to [[Home]]. #project\n');
    await write('Projects/Kite.md', '# Kite\n');
    await write('journals/2026_12_18.md', '- Met about [[Kite]]\n');
    await write('Old/Kite.md', '# Another Kite\n');
    await write('pic.png', '');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('gives every note and each resolved link between two notes once', async () => {
    const graph = await service.graph();
    expect(graph.notes.map((note) => note.path).sort()).toEqual([
      'Home.md',
      'Old/Kite.md',
      'Projects/Doku.md',
      'Projects/Kite.md',
      'journals/2026_12_18.md',
    ]);
    expect(graph.notes.find((note) => note.path === 'Home.md')).toEqual({ path: 'Home.md', title: 'Home', tags: ['hub'], journal: false });
    expect(graph.notes.find((note) => note.path === 'Projects/Doku.md')!.tags).toEqual(['project']);
    expect(graph.notes.find((note) => note.path === 'journals/2026_12_18.md')!.journal).toBe(true);

    const links = graph.links.map((link) => `${link.from}>${link.to}`).sort();
    // [[Kite]] from the journal is ambiguous (two notes named Kite): no edge.
    expect(links).toEqual(['Home.md>Projects/Doku.md', 'Home.md>Projects/Kite.md', 'Projects/Doku.md>Home.md']);
  });
});
