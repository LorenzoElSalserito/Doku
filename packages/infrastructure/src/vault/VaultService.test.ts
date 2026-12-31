import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IndexStatus, VaultChange } from '@doku/application';
import { VaultService } from './VaultService.js';
import { InProcessVaultHost } from './vaultHost.js';
import { VaultWatcher } from '../watcher/VaultWatcher.js';

describe('VaultService', () => {
  let root: string;
  let service: VaultService;
  let statuses: IndexStatus[];

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-vault-'));
    await fs.writeFile(join(root, 'a.md'), '# A\n\n- TODO task #tag', 'utf-8');
    await fs.writeFile(join(root, 'b.md'), 'see [[A]]', 'utf-8');
    statuses = [];
    service = new VaultService({ watch: false, useCache: false, onStatus: (s) => statuses.push(s) });
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('opens a folder, indexes it and reports ready with counts', async () => {
    const { vault, ready } = await service.open(root);
    await ready;
    expect(vault.name).toBe(root.split('/').pop());
    expect(statuses[0].state).toBe('loading-cache');
    const last = service.status();
    expect(last.state).toBe('ready');
    expect(last.counts).toEqual({ notes: 2, tags: 1, openTasks: 1, warnings: 0 });
    expect(last.source).toBe('scan');
    expect(await service.backlinks('a.md')).toEqual([
      { sourcePath: 'b.md', sourceTitle: 'b', line: 0, context: 'see [[A]]' },
    ]);
    expect(service.getNote('a.md')?.headings[0].text).toBe('A');
  });

  it('counts the notes indexed with a warning', async () => {
    await fs.writeFile(join(root, 'c.md'), '---\ngood: 1\nnot a mapping\n---\n# C\n', 'utf-8');
    const { ready } = await service.open(root);
    await ready;
    expect(service.status().counts.warnings).toBe(1);
    expect(service.getNote('c.md')?.warnings[0].code).toBe('frontmatter-malformed');
  });

  it('rejects missing folders, files and relative paths with a code', async () => {
    await expect(service.open(join(root, 'nope'))).rejects.toMatchObject({ code: 'not-found' });
    await expect(service.open(join(root, 'a.md'))).rejects.toMatchObject({ code: 'not-a-directory' });
    await expect(service.open('relative/path')).rejects.toMatchObject({ code: 'not-found' });
  });

  it('refuses every path that leaves the vault (PRD V2.23)', async () => {
    await (await service.open(root)).ready;
    for (const path of ['../outside.md', '/etc/passwd', 'a/../../x.md', 'a\0.md']) {
      expect(() => service.getNote(path)).toThrow('outside-vault');
    }
    expect(() => service.hostPath('../x')).toThrow('outside-vault');
    expect(service.toVaultPath(join(root, 'sub', 'n.md'))).toBe('sub/n.md');
    expect(service.toVaultPath('/elsewhere/n.md')).toBeNull();
  });

  it('answers no-vault-open before a vault is opened', () => {
    expect(() => service.search('x', 10)).toThrow('no-vault-open');
  });

  it('creates notes and folders inside the vault and indexes them', async () => {
    await (await service.open(root)).ready;
    const created = await service.createEntry('', 'New note', 'markdown');
    expect(created).toBe(join(root, 'New note.md'));
    await service.settle();
    expect(service.status().counts.notes).toBe(3);
    await expect(service.createEntry('', 'New note', 'markdown')).rejects.toMatchObject({
      code: 'already-exists',
    });
    await expect(service.createEntry('', '../escape', 'markdown')).rejects.toMatchObject({
      code: 'invalid-name',
    });
    await service.createEntry('', 'Folder', 'directory');
    expect((await service.tree()).map((node) => node.name)).toContain('Folder');
  });

  it('picks up external changes fed through notifyChanged', async () => {
    const changes: unknown[] = [];
    const live = new VaultService({ watch: false, useCache: false, onChange: (c) => changes.push(c) });
    await (await live.open(root)).ready;
    await fs.writeFile(join(root, 'c.md'), 'new', 'utf-8');
    await live.notifyChanged(['c.md']);
    expect(live.status().counts.notes).toBe(3);
    expect(changes).toEqual([{ added: ['c.md'], changed: [], removed: [] }]);
    await live.close();
  });

  it('reports a canvas, a PDF or a folder that another program adds or removes, and no hidden file', async () => {
    const changes: unknown[] = [];
    const live = new VaultService({ watch: false, useCache: false, onChange: (c) => changes.push(c) });
    await (await live.open(root)).ready;
    await fs.writeFile(join(root, 'Board.canvas'), '{}', 'utf-8');
    await live.notifyChanged(['Board.canvas', '.hidden', 'Folder/.part.pdf']);
    await fs.rm(join(root, 'Board.canvas'));
    await live.notifyChanged(['Board.canvas']);
    await live.notifyChanged(['.hidden', 'a.md']);
    const seen = { added: [], changed: [], removed: [], others: ['Board.canvas'] };
    expect(changes).toEqual([seen, seen]);
    expect(live.status().counts.notes).toBe(2);
    await live.close();
  });

  it('reports a file being copied at most once a second, and a changed note at once', async () => {
    const changes: VaultChange[] = [];
    const live = new VaultService({ watch: false, useCache: false, onChange: (c) => changes.push(c) });
    await (await live.open(root)).ready;
    for (let piece = 0; piece < 20; piece += 1) await live.notifyChanged(['Film.mp4']);
    expect(changes).toHaveLength(1);
    await fs.writeFile(join(root, 'c.md'), 'new', 'utf-8');
    await live.notifyChanged(['c.md']);
    expect(changes.slice(1)).toEqual([{ added: ['c.md'], changed: [], removed: [], others: ['Film.mp4'] }]);
    await live.notifyChanged(['Film.mp4']);
    expect(changes).toHaveLength(2);
    // A canvas may be open with someone writing in it: it does not wait.
    await live.notifyChanged(['Board.canvas']);
    expect(changes.slice(2)).toEqual([{ added: [], changed: [], removed: [], others: ['Film.mp4', 'Board.canvas'] }]);
    await live.notifyChanged(['Film.mp4']);
    await live.close();
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect(changes).toHaveLength(3);
  });

  it('follows a note written in place after Doku replaced its file', async () => {
    await fs.writeFile(join(root, 'Tasks.md'), '# T\n\n- TODO one\n', 'utf-8');
    const live = new VaultService({ useCache: false });
    await (await live.open(root)).ready;
    await live.setTask({ path: 'Tasks.md', line: 2, text: '- TODO one', done: true });
    await fs.writeFile(join(root, 'Tasks.md'), '# T\n\nWritten afterwards MARK_LATER\n', 'utf-8');
    await vi.waitFor(async () => expect(await live.search('MARK_LATER', 5)).toHaveLength(1), { timeout: 2000 });
    await live.close();
  });

  it('runs identically through the in-process host', async () => {
    const host = new InProcessVaultHost({ watch: false, useCache: false });
    const seen: string[] = [];
    host.onStatus((status) => seen.push(status.state));
    await host.call('open', root);
    await vi.waitFor(() => expect(seen).toContain('ready'));
    expect(await host.call('search', 'task', 5)).toHaveLength(1);
    await expect(host.call('getNote', '../x')).rejects.toMatchObject({ code: 'outside-vault' });
    await host.dispose();
  });

  describe('links (PLAN K2)', () => {
    async function seed(files: Record<string, string>) {
      for (const [path, content] of Object.entries(files)) {
        await fs.mkdir(join(root, path, '..'), { recursive: true });
        await fs.writeFile(join(root, path), content, 'utf-8');
      }
      const { ready } = await service.open(root);
      await ready;
    }

    it('lists unlinked mentions and links one, refusing a stale request', async () => {
      await seed({ 'Lorenzo.md': '# Lorenzo', 'c.md': 'Ho visto lorenzo ieri.\nPoi [[Lorenzo]] e poi Lorenzo di nuovo.' });
      const hits = await service.unlinked('Lorenzo.md');
      expect(hits.map((hit) => [hit.sourcePath, hit.line, hit.text])).toEqual([
        ['c.md', 0, 'lorenzo'],
        ['c.md', 1, 'Lorenzo'],
      ]);
      const [first] = hits;
      await expect(
        service.linkMention({ source: 'c.md', target: 'Lorenzo.md', ...first!, text: 'zz' }),
      ).rejects.toMatchObject({ code: 'stale-content' });
      await service.linkMention({ source: 'c.md', target: 'Lorenzo.md', ...first! });
      expect(await fs.readFile(join(root, 'c.md'), 'utf-8')).toBe(
        'Ho visto [[lorenzo]] ieri.\nPoi [[Lorenzo]] e poi Lorenzo di nuovo.',
      );
      expect((await service.backlinks('Lorenzo.md')).map((hit) => hit.line)).toEqual([0, 1]);
    });

    it('resolves links folder-aware and reports ambiguity', async () => {
      await seed({ 'x/Doku.md': '', 'y/Doku.md': '', 'x/note.md': '' });
      expect(
        service.resolveLinks('x/note.md', [
          { kind: 'wiki', target: 'Doku' },
          { kind: 'wiki', target: 'Nope' },
        ]),
      ).toEqual([{ status: 'resolved', path: 'x/Doku.md' }, { status: 'missing' }]);
      expect(service.resolveLinks('b.md', [{ kind: 'wiki', target: 'doku' }])).toEqual([
        { status: 'ambiguous', candidates: ['x/Doku.md', 'y/Doku.md'] },
      ]);
    });

    it('plans and runs a rename: snapshot first, links rewritten, note moved', async () => {
      await seed({ 'd/e.md': '[back](../a.md) e [[A|alias]]' });
      const plan = await service.planRename('a.md', 'notes/Alfa.md');
      expect(plan.files).toEqual([
        { path: 'b.md', title: 'b', links: 1 },
        { path: 'd/e.md', title: 'e', links: 2 },
      ]);
      const result = await service.rename('a.md', 'notes/Alfa.md');
      expect(result.path).toBe(join(root, 'notes', 'Alfa.md'));
      expect(result.updated.sort()).toEqual(['b.md', 'd/e.md']);
      expect(await fs.readFile(join(root, 'b.md'), 'utf-8')).toBe('see [[Alfa]]');
      expect(await fs.readFile(join(root, 'd/e.md'), 'utf-8')).toBe('[back](../notes/Alfa.md) e [[Alfa|alias]]');
      await expect(fs.stat(join(root, 'a.md'))).rejects.toThrow();
      const snapshot = join(root, ...result.snapshot!.split('/'));
      expect(await fs.readFile(join(snapshot, 'b.md'), 'utf-8')).toBe('see [[A]]');
      expect(await fs.readFile(join(snapshot, 'a.md'), 'utf-8')).toContain('# A');
      expect((await service.backlinks('notes/Alfa.md')).map((hit) => hit.sourcePath)).toEqual(['b.md', 'd/e.md']);
    });

    it('refuses a rename onto an existing note or a bad name', async () => {
      await seed({});
      await expect(service.planRename('a.md', 'b.md')).rejects.toMatchObject({ code: 'already-exists' });
      await expect(service.planRename('a.md', 'a.txt')).rejects.toMatchObject({ code: 'invalid-name' });
      await expect(service.planRename('a.md', '.doku/a.md')).rejects.toMatchObject({ code: 'invalid-name' });
      await expect(service.planRename('zz.md', 'y.md')).rejects.toMatchObject({ code: 'not-found' });
    });
  });
});

describe('VaultWatcher', () => {
  it('coalesces a burst into one batch and skips excluded folders', () => {
    vi.useFakeTimers();
    const batches: string[][] = [];
    const watcher = new VaultWatcher('/vault', (paths) => batches.push(paths));
    watcher.push('a.md');
    watcher.push('a.md');
    watcher.push('sub\\b.md');
    watcher.push('.doku/index/shard-01.json');
    watcher.push('.git/HEAD');
    vi.advanceTimersByTime(100);
    watcher.push('c.md');
    expect(batches).toEqual([]);
    vi.advanceTimersByTime(150);
    expect(batches).toEqual([['a.md', 'c.md', 'sub/b.md']]);
    watcher.close();
    vi.useRealTimers();
  });

  it('reflects a real file written in the vault within a second', async () => {
    const root = await mkdtemp(join(tmpdir(), 'doku-watch-'));
    const batches: string[][] = [];
    const watcher = new VaultWatcher(root, (paths) => batches.push(paths));
    watcher.start();
    await fs.writeFile(join(root, 'live.md'), 'x', 'utf-8');
    await vi.waitFor(() => expect(batches.flat()).toContain('live.md'), { timeout: 1000 });
    watcher.close();
    await fs.rm(root, { recursive: true, force: true });
  });

});
