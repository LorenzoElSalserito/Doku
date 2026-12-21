import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GitBridge } from './gitBridge.js';
import { HistoryStore } from './HistoryStore.js';
import { TrashStore } from './TrashStore.js';

let root: string;
beforeEach(async () => {
  root = await fs.mkdtemp(join(tmpdir(), 'doku-history-'));
});
afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

describe('HistoryStore', () => {
  it('keeps a version only when the text changed, newest first, and reads it back', async () => {
    let now = Date.UTC(2026, 11, 19, 10, 0, 0);
    const store = new HistoryStore(root, async () => ({ maxPerNote: 50, maxAgeDays: 30 }), () => now);
    const first = await store.record('Notes/A.md', 'one');
    now += 1000;
    expect(await store.record('Notes/A.md', 'one')).toBeNull();
    const second = await store.record('Notes/A.md', 'two ✓');
    const list = await store.list('Notes/A.md');
    expect(list.map((version) => version.id)).toEqual([second!.id, first!.id]);
    expect(list[0]).toMatchObject({ time: now, size: Buffer.byteLength('two ✓') });
    expect(await store.read('Notes/A.md', first!.id)).toBe('one');
    await expect(store.read('Notes/A.md', '../../x')).rejects.toMatchObject({ code: 'ENOENT' });
    expect(await store.list('Notes/B.md')).toEqual([]);
  });

  it('prunes with the limits and follows a renamed note', async () => {
    let now = Date.UTC(2026, 11, 19, 10, 0, 0);
    const store = new HistoryStore(root, async () => ({ maxPerNote: 3, maxAgeDays: 30 }), () => now);
    for (let round = 0; round < 6; round += 1) {
      await store.record('A.md', `v${round}`);
      now += 60_000;
    }
    const kept = await store.list('A.md');
    expect(kept).toHaveLength(3);
    expect(await store.read('A.md', kept[0]!.id)).toBe('v5');
    await store.moved('A.md', 'Folder/B.md');
    expect(await store.list('A.md')).toEqual([]);
    expect((await store.list('Folder/B.md')).map((version) => version.id)).toEqual(kept.map((version) => version.id));
  });

  it('keeps versions recorded in the same millisecond apart', async () => {
    const store = new HistoryStore(root, async () => ({ maxPerNote: 50, maxAgeDays: 30 }), () => 1_000_000);
    await Promise.all(['a', 'b', 'c'].map((text) => store.record('A.md', text)));
    // Each gets its own time; within one minute only the oldest and the newest stay.
    expect((await store.list('A.md')).map((version) => version.time)).toEqual([1_000_002, 1_000_000]);
  });
});

describe('HistoryStore: what a restore replaced', () => {
  it('outlives the thinning of its minute, and follows the note when it moves', async () => {
    let now = Date.UTC(2026, 11, 19, 10, 0, 0);
    const store = new HistoryStore(root, async () => ({ maxPerNote: 100, maxAgeDays: 30 }), () => now);
    const opened = await store.record('A.md', 'opened');
    now += 2_000;
    const edited = await store.record('A.md', 'edited');
    now += 2_000;
    // A restore keeps the text it replaces; it is already the newest version, so it is only marked.
    expect(await store.record('A.md', 'edited', true)).toBeNull();
    now += 2_000;
    await store.record('A.md', 'opened');
    now += 2_000;
    await store.record('A.md', 'again');
    expect((await store.list('A.md')).map((version) => version.id)).toContain(edited!.id);
    expect((await store.list('A.md')).map((version) => version.id)).toContain(opened!.id);

    await store.moved('A.md', 'B.md');
    now += 2_000;
    await store.record('B.md', 'later');
    expect((await store.list('B.md')).map((version) => version.id)).toContain(edited!.id);
  });
});

describe('TrashStore', () => {
  it('moves files and folders in and back, beside a file that took their place', async () => {
    await fs.mkdir(join(root, 'Notes', 'Sub'), { recursive: true });
    await fs.writeFile(join(root, 'Notes', 'A.md'), 'a');
    await fs.writeFile(join(root, 'Notes', 'Sub', 'B.md'), 'b');
    let now = 1_000;
    const trash = new TrashStore(root, () => now);
    const file = await trash.put('Notes/A.md');
    now = 2_000;
    const folder = await trash.put('Notes/Sub');
    await expect(fs.stat(join(root, 'Notes', 'A.md'))).rejects.toBeTruthy();
    expect((await trash.list()).map((entry) => [entry.path, entry.kind])).toEqual([
      ['Notes/Sub', 'folder'],
      ['Notes/A.md', 'file'],
    ]);
    await fs.writeFile(join(root, 'Notes', 'A.md'), 'new a');
    expect(await trash.restore(file.id)).toEqual({ from: 'Notes/A.md', path: 'Notes/A (2).md' });
    expect(await fs.readFile(join(root, 'Notes', 'A (2).md'), 'utf-8')).toBe('a');
    expect(await trash.restore(folder.id)).toEqual({ from: 'Notes/Sub', path: 'Notes/Sub' });
    expect(await fs.readFile(join(root, 'Notes', 'Sub', 'B.md'), 'utf-8')).toBe('b');
    expect(await trash.list()).toEqual([]);
  });

  it('restores into a folder that no longer exists, and purges one entry or all', async () => {
    await fs.mkdir(join(root, 'Gone'));
    await fs.writeFile(join(root, 'Gone', 'C.md'), 'c');
    const trash = new TrashStore(root);
    const entry = await trash.put('Gone/C.md');
    await fs.rm(join(root, 'Gone'), { recursive: true });
    expect(await trash.restore(entry.id)).toEqual({ from: 'Gone/C.md', path: 'Gone/C.md' });
    await trash.put('Gone/C.md');
    await fs.writeFile(join(root, 'D.md'), 'd');
    const other = await trash.put('D.md');
    await trash.purge(other.id);
    expect((await trash.list()).map((item) => item.path)).toEqual(['Gone/C.md']);
    await trash.purge(null);
    expect(await trash.list()).toEqual([]);
    await expect(trash.restore('../../etc')).rejects.toMatchObject({ code: 'ENOENT' });
  });
});

const hasGit = (() => {
  try {
    execFileSync('git', ['--version']);
    return true;
  } catch {
    return false;
  }
})();

describe('GitBridge', () => {
  it('answers nothing without Git on the PATH', async () => {
    const path = process.env.PATH;
    process.env.PATH = join(root, 'no-bin');
    try {
      const bridge = new GitBridge(root);
      expect(await bridge.repository()).toBeNull();
      expect(await bridge.log('A.md')).toEqual([]);
      expect(await bridge.commitVault('x')).toBe(false);
    } finally {
      process.env.PATH = path;
    }
  });

  it('answers nothing outside a repository', async () => {
    expect(await new GitBridge(root).repository()).toBeNull();
  });

  it.runIf(hasGit)('lists the commits of a note, shows it as it was, and commits the vault without .doku', async () => {
    const run = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf-8' });
    run('init', '-q');
    run('config', 'user.email', 'test@example.invalid');
    run('config', 'user.name', 'Test');
    run('config', 'commit.gpgsign', 'false');
    await fs.mkdir(join(root, 'vault', '.doku'), { recursive: true });
    await fs.writeFile(join(root, 'outside.txt'), 'not mine');
    await fs.writeFile(join(root, 'vault', 'A.md'), 'first');
    await fs.writeFile(join(root, 'vault', '.doku', 'state.json'), '{}');
    const bridge = new GitBridge(join(root, 'vault'));
    expect(await bridge.commitVault('Doku: first')).toBe(true);
    await fs.writeFile(join(root, 'vault', 'A.md'), 'second');
    expect(await bridge.commitVault('Doku: second')).toBe(true);
    expect(await bridge.commitVault('Doku: nothing')).toBe(false);
    const commits = await bridge.log('A.md');
    expect(commits.map((commit) => commit.subject)).toEqual(['Doku: second', 'Doku: first']);
    expect(await bridge.show(commits[1]!.hash, 'A.md')).toBe('first');
    const tracked = run('ls-files').split('\n').filter(Boolean);
    expect(tracked).toEqual(['vault/A.md']);
  });
});
