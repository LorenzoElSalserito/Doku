import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VaultWatcher } from './VaultWatcher.js';

/** Real files, real events: what the watcher must hear whatever the way a program saves. */
describe('VaultWatcher on real folders', () => {
  let root: string;
  let watcher: VaultWatcher;
  let batches: string[][];

  const put = (path: string, text: string) => fs.writeFile(join(root, path), text, 'utf-8');
  const replace = async (path: string, text: string, temporary = `${path}.tmp`) => {
    await put(temporary, text);
    await fs.rename(join(root, temporary), join(root, path));
  };
  /** Runs one change and returns the paths reported for it, once `path` is among them. */
  const heard = async (change: () => Promise<unknown>, path: string) => {
    batches = [];
    await change();
    await vi.waitFor(() => expect(batches.flat()).toContain(path), { timeout: 2000 });
    return batches.flat();
  };

  beforeEach(async () => {
    root = await fs.mkdtemp(join(tmpdir(), 'doku-watcher-'));
    await fs.mkdir(join(root, 'Sub', 'Deep'), { recursive: true });
    await fs.mkdir(join(root, '.doku', 'index'), { recursive: true });
    await put('a.md', '1');
    await put('Sub/Deep/b.md', '1');
    batches = [];
    watcher = new VaultWatcher(root, (paths) => batches.push(paths));
    watcher.start();
  });

  afterEach(async () => {
    watcher.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it.each(['a.md', 'Sub/Deep/b.md'])('keeps hearing %s after it was replaced or made again', async (path) => {
    await heard(() => put(path, '22'), path);
    await heard(() => replace(path, '333'), path);
    await heard(() => put(path, '4444'), path);
    await heard(() => replace(path, '55555'), path);
    await heard(async () => {
      await fs.rm(join(root, path));
      await put(path, '6');
    }, path);
    await heard(() => put(path, '77'), path);
  });

  it("does not report Doku's own temporary copy", async () => {
    expect(await heard(() => replace('a.md', 'x', `a.md.doku-tmp-${process.pid}-${Date.now()}`), 'a.md')).toEqual(['a.md']);
  });

  it('follows folders that appear, move and go away', async () => {
    await heard(() => fs.mkdir(join(root, 'New', 'Below'), { recursive: true }), 'New');
    await heard(() => put('New/Below/c.md', '1'), 'New/Below/c.md');
    const moved = await heard(() => fs.rename(join(root, 'New'), join(root, 'Moved')), 'Moved');
    expect(moved).toContain('New');
    expect(await heard(() => put('Moved/Below/c.md', '22'), 'Moved/Below/c.md')).toEqual(['Moved/Below/c.md']);
    expect(await heard(() => fs.rm(join(root, 'Moved'), { recursive: true }), 'Moved')).not.toContain('Moved/Moved');
    await heard(() => fs.mkdir(join(root, 'Moved')), 'Moved');
    await heard(() => put('Moved/d.md', '1'), 'Moved/d.md');
  });

  it('reports what a folder that arrives already holds', async () => {
    const outside = await fs.mkdtemp(join(tmpdir(), 'doku-arrives-'));
    await fs.mkdir(join(outside, 'Docs v1.2', 'More'), { recursive: true });
    await fs.writeFile(join(outside, 'Docs v1.2', 'Paper.pdf'), '%PDF-1.4');
    await fs.writeFile(join(outside, 'Docs v1.2', 'More', 'B.canvas'), '{}');
    expect(await heard(() => fs.rename(join(outside, 'Docs v1.2'), join(root, 'Docs v1.2')), 'Docs v1.2')).toEqual(
      expect.arrayContaining(['Docs v1.2/Paper.pdf', 'Docs v1.2/More/B.canvas']),
    );
    await fs.rm(outside, { recursive: true });
  });

  it('stays out of the excluded folders and hears nothing once closed', async () => {
    batches = [];
    await put('.doku/index/shard.json', '{}');
    expect(await heard(() => put('a.md', 'x'), 'a.md')).toEqual(['a.md']);
    watcher.close();
    batches = [];
    await put('a.md', 'xy');
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(batches).toEqual([]);
  });
});
