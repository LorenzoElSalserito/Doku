import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IndexBuilder } from './IndexBuilder.js';
import { IndexStore, INDEX_SCHEMA_VERSION } from './IndexStore.js';
import { isExcludedPath, scanVault } from './vaultScanner.js';

const FIXTURE = join(__dirname, '../../../../tests/e2e/fixtures/vault-small');

async function write(root: string, path: string, content: string): Promise<void> {
  await fs.mkdir(join(root, path, '..'), { recursive: true });
  await fs.writeFile(join(root, path), content, 'utf-8');
}

describe('vault index', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-index-'));
  });

  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  it('scans Markdown notes only, skipping excluded folders', async () => {
    await write(root, 'a.md', '# A');
    await write(root, 'sub/b.markdown', 'b');
    await write(root, 'image.png', 'x');
    await write(root, '.obsidian/workspace.md', 'x');
    await write(root, '.doku/index/x.md', 'x');
    await write(root, 'node_modules/pkg/readme.md', 'x');
    const files = await scanVault(root);
    expect(files.map((file) => file.path)).toEqual(['a.md', 'sub/b.markdown']);
    expect(isExcludedPath('.git/HEAD.md')).toBe(true);
    expect(isExcludedPath('notes/git.md')).toBe(false);
  });

  it('indexes the vault-small fixture: notes, tags, tasks, backlinks, search', async () => {
    const builder = new IndexBuilder(FIXTURE, { store: null });
    const result = await builder.build();
    const index = builder.index;
    expect(result.source).toBe('scan');
    // 30 notes plus the fixture README.
    expect(index.size).toBe(31);
    const counts = index.counts();
    expect(counts.tags).toBeGreaterThan(0);
    expect(counts.openTasks).toBeGreaterThan(0);
    expect(index.backlinks('projects/Project Atlas.md').map((hit) => hit.sourcePath)).toContain('index.md');
    expect(index.search('zettelkasten', 10).map((hit) => hit.path)).toContain('pages/Zettelkasten.md');
    expect(index.list({ folder: 'journals', limit: 100, offset: 0 }).length).toBe(5);
  });

  it('reports progress up to the total', async () => {
    for (let i = 0; i < 250; i += 1) await write(root, `n${i}.md`, `note ${i}`);
    const progress: number[] = [];
    const builder = new IndexBuilder(root, {
      store: null,
      onProgress: (value) => progress.push(value.indexedNotes),
    });
    await builder.build();
    expect(progress[0]).toBe(0);
    expect(progress.at(-1)).toBe(250);
  });

  it('updates incrementally: add, change, rename, delete, folder removal', async () => {
    await write(root, 'a.md', '# A\n\n- TODO first');
    await write(root, 'b.md', 'link to [[A]]');
    const builder = new IndexBuilder(root, { store: null });
    await builder.build();
    expect(builder.index.backlinks('a.md')).toHaveLength(1);

    await write(root, 'c.md', '#idea and [[A]]');
    let change = await builder.applyChanges(['c.md']);
    expect(change.added).toEqual(['c.md']);
    expect(builder.index.backlinks('a.md')).toHaveLength(2);
    expect(builder.index.notesWithTag('idea')).toEqual(['c.md']);

    await write(root, 'a.md', '# A\n\n- DONE first\n- TODO second\n- TODO third');
    change = await builder.applyChanges(['a.md']);
    expect(change.changed).toEqual(['a.md']);
    expect(builder.index.counts().openTasks).toBe(2);

    await fs.rename(join(root, 'c.md'), join(root, 'd.md'));
    change = await builder.applyChanges(['c.md', 'd.md']);
    expect(change.removed).toEqual(['c.md']);
    expect(change.added).toEqual(['d.md']);
    expect(builder.index.notesWithTag('idea')).toEqual(['d.md']);

    await write(root, 'folder/x.md', 'x');
    await write(root, 'folder/y.md', 'y');
    change = await builder.applyChanges(['folder']);
    expect(change.added.sort()).toEqual(['folder/x.md', 'folder/y.md']);
    await fs.rm(join(root, 'folder'), { recursive: true });
    change = await builder.applyChanges(['folder']);
    expect(change.removed.sort()).toEqual(['folder/x.md', 'folder/y.md']);
    expect(builder.index.size).toBe(3);
  });

  it('ignores a touched file whose content did not change', async () => {
    await write(root, 'a.md', 'same');
    const builder = new IndexBuilder(root, { store: null });
    await builder.build();
    const later = new Date(Date.now() + 5000);
    await fs.utimes(join(root, 'a.md'), later, later);
    const change = await builder.applyChanges(['a.md']);
    expect(change).toEqual({ added: [], changed: [], removed: [] });
    expect(builder.index.get('a.md')?.mtimeMs).toBe((await fs.stat(join(root, 'a.md'))).mtimeMs);
  });

  it('reuses the shard cache and reconciles only stale notes', async () => {
    for (let i = 0; i < 20; i += 1) await write(root, `n${i}.md`, `note ${i} #t${i % 3}`);
    const first = new IndexBuilder(root, { saveDelayMs: 0 });
    await first.build();
    await first.flush();
    const manifest = JSON.parse(await fs.readFile(join(root, '.doku/index/manifest.json'), 'utf-8'));
    expect(manifest.schemaVersion).toBe(INDEX_SCHEMA_VERSION);

    await write(root, 'n3.md', 'changed #fresh');
    await fs.rm(join(root, 'n4.md'));
    const second = new IndexBuilder(root, { saveDelayMs: 0 });
    const result = await second.build();
    expect(result.source).toBe('cache');
    expect(result.parsed).toBe(1);
    expect(result.removed).toBe(1);
    expect(second.index.size).toBe(19);
    expect(second.index.notesWithTag('fresh')).toEqual(['n3.md']);
    second.dispose();
  });

  it('rebuilds from scratch when the cache is corrupt or from another schema', async () => {
    await write(root, 'a.md', 'a');
    const store = new IndexStore(root);
    await fs.mkdir(store.dir, { recursive: true });
    await fs.writeFile(join(store.dir, 'manifest.json'), '{not json', 'utf-8');
    expect(await store.load()).toBeNull();
    await fs.writeFile(
      join(store.dir, 'manifest.json'),
      JSON.stringify({ schemaVersion: INDEX_SCHEMA_VERSION + 1, shardCount: 16 }),
      'utf-8',
    );
    expect(await store.load()).toBeNull();
    const builder = new IndexBuilder(root, { store });
    expect((await builder.build()).source).toBe('scan');
    builder.dispose();
  });
});
