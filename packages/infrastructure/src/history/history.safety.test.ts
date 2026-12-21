import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VaultService } from '../vault/VaultService.js';
import { GitBridge } from './gitBridge.js';
import { HistoryStore } from './HistoryStore.js';
import { isDokuPath, TrashStore } from './TrashStore.js';
import { VaultHistory } from './VaultHistory.js';

/** What a vault from somewhere else (a sync folder, an archive) must not be able to make Doku do. */
let root: string;
beforeEach(async () => {
  root = await fs.mkdtemp(join(tmpdir(), 'doku-history-safety-'));
});
afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

const hasGit = (() => {
  try {
    execFileSync('git', ['--version']);
    return true;
  } catch {
    return false;
  }
})();

describe('TrashStore with an edited entry.json', () => {
  it('ignores entries that point outside the vault or into Doku’s folder', async () => {
    await fs.mkdir(join(root, 'vault'), { recursive: true });
    await fs.writeFile(join(root, 'vault', 'A.md'), 'a');
    const trash = new TrashStore(join(root, 'vault'), () => 1_000);
    const entry = await trash.put('A.md');
    const file = join(root, 'vault', '.doku', 'trash', entry.id, 'entry.json');
    for (const path of ['../outside.bat', '/etc/x', 'C:\\x', '.Doku/config.json', '']) {
      await fs.writeFile(file, JSON.stringify({ version: 1, ...entry, path }));
      expect(await trash.list()).toEqual([]);
      await expect(trash.restore(entry.id)).rejects.toMatchObject({ code: 'ENOENT' });
    }
    await expect(fs.access(join(root, 'outside.bat'))).rejects.toBeTruthy();
    await fs.writeFile(file, JSON.stringify({ version: 1, ...entry, path: 'Notes/../B.md' }));
    expect((await trash.list()).map((item) => item.path)).toEqual(['B.md']);
  });
});

describe('VaultService trash and versions', () => {
  let service: VaultService;
  beforeEach(async () => {
    await fs.mkdir(join(root, 'Notes'), { recursive: true });
    await fs.writeFile(join(root, 'Notes', 'A.md'), '# A\n\none\n');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
    await service.historyEnable(true);
  });
  afterEach(async () => {
    await service.close();
  });

  it('deletes the versions of what is deleted for good', async () => {
    await service.historyRecord('Notes/A.md');
    expect((await service.historyList('Notes/A.md')).versions).toHaveLength(1);
    const entry = await service.trashPut('Notes');
    await service.trashPurge(entry.id);
    expect((await service.historyList('Notes/A.md')).versions).toEqual([]);
  });

  it('moves the versions with a note restored under a new name', async () => {
    await service.historyRecord('Notes/A.md');
    const entry = await service.trashPut('Notes/A.md');
    await fs.writeFile(join(root, 'Notes', 'A.md'), '# Another A\n');
    expect(await service.trashRestore(entry.id)).toEqual({ path: 'Notes/A (2).md' });
    const versions = (await service.historyList('Notes/A (2).md')).versions;
    expect(versions.length).toBeGreaterThanOrEqual(1);
    expect((await service.historyRead({ path: 'Notes/A (2).md', ref: { source: 'snapshot', id: versions.at(-1)!.id } })).content).toBe('# A\n\none\n');
  });

  it('keeps the versions of a trashed note apart from a new note under its name', async () => {
    await service.historyRecord('Notes/A.md');
    const first = await service.trashPut('Notes/A.md');
    await fs.writeFile(join(root, 'Notes', 'A.md'), '# New A\n');
    await service.historyRecord('Notes/A.md');
    const fresh = (await service.historyList('Notes/A.md')).versions;
    expect(fresh).toHaveLength(1);
    await fs.writeFile(join(root, 'Notes', 'B.md'), 'b');
    const second = await service.trashPut('Notes/B.md');
    await service.trashPurge(second.id);
    expect((await service.trashRestore(first.id)).path).toBe('Notes/A (2).md');
    expect((await service.historyList('Notes/A.md')).versions).toEqual(fresh);
    const restored = (await service.historyList('Notes/A (2).md')).versions;
    expect(await Promise.all(restored.map(async (version) => (await service.historyRead({ path: 'Notes/A (2).md', ref: { source: 'snapshot', id: version.id } })).content))).toContain('# A\n\none\n');
    await service.trashPurge(null);
    expect((await service.historyList('Notes/A.md')).versions).toEqual(fresh);
  });

  it('refuses `.doku` in any case, and with the trailing dots and spaces Windows drops', async () => {
    expect(['.doku', '.Doku/x', '.doku./x', '.DOKU ', '.doku. .'].every(isDokuPath)).toBe(true);
    expect(['.dokus', 'a/.doku', 'doku'].some(isDokuPath)).toBe(false);
    await fs.mkdir(join(root, '.Doku'), { recursive: true });
    await expect(service.trashPut('.Doku')).rejects.toMatchObject({ code: 'invalid-request' });
  });

  it('takes a yes to automatic commits only for the vault it was given for', async () => {
    const setEnabled = vi.spyOn(VaultHistory.prototype, 'setEnabled');
    await service.historyEnable(true, true, join(root, '..'));
    expect(setEnabled).toHaveBeenLastCalledWith(true, false);
    await service.historyEnable(true, true, root);
    expect(setEnabled).toHaveBeenLastCalledWith(true, true);
    setEnabled.mockRestore();
  });

  it.runIf(process.platform !== 'win32')('never empties or writes a trash that `.doku` links elsewhere', async () => {
    const victim = await fs.mkdtemp(join(tmpdir(), 'doku-history-victim-'));
    try {
      await fs.mkdir(join(victim, 'trash'), { recursive: true });
      await fs.writeFile(join(victim, 'trash', 'precious.txt'), 'keep');
      await fs.rm(join(root, '.doku'), { recursive: true, force: true });
      await fs.symlink(victim, join(root, '.doku'));
      await expect(service.trashPurge(null)).rejects.toBeTruthy();
      await expect(service.trashPut('Notes/A.md')).rejects.toMatchObject({ code: 'permission-denied' });
      await expect(service.historyRecord('Notes/A.md')).rejects.toBeTruthy();
      expect(await fs.readFile(join(victim, 'trash', 'precious.txt'), 'utf-8')).toBe('keep');
      expect(await fs.readFile(join(root, 'Notes', 'A.md'), 'utf-8')).toBe('# A\n\none\n');
      await expect(fs.access(join(victim, 'versions'))).rejects.toBeTruthy();
    } finally {
      await fs.rm(victim, { recursive: true, force: true });
    }
  });

  it('keeps this computer’s yes to automatic commits when the same vault opens again, and only for it', async () => {
    const setEnabled = vi.spyOn(VaultHistory.prototype, 'setEnabled');
    await service.historyEnable(true, true, null);
    expect(setEnabled).toHaveBeenLastCalledWith(true, false);
    await service.historyEnable(true, true, root);
    expect(setEnabled).toHaveBeenLastCalledWith(true, true);
    await (await service.open(root)).ready;
    expect(setEnabled).toHaveBeenLastCalledWith(true, true);
    const other = await fs.mkdtemp(join(tmpdir(), 'doku-history-other-'));
    try {
      await (await service.open(other)).ready;
      expect(setEnabled).toHaveBeenLastCalledWith(true, false);
    } finally {
      await service.close();
      await fs.rm(other, { recursive: true, force: true });
    }
    setEnabled.mockRestore();
  });
});

describe('GitBridge in a vault that carries its own tools', () => {
  it('never runs a `git` lying in the vault', async () => {
    const vault = join(root, 'vault');
    const marker = join(root, 'ran');
    await fs.mkdir(vault, { recursive: true });
    const fake = join(vault, process.platform === 'win32' ? 'git.exe' : 'git');
    await fs.writeFile(fake, `#!/bin/sh\ntouch '${marker}'\necho /\n`, { mode: 0o755 });
    const path = process.env.PATH;
    process.env.PATH = [vault, '.', ''].join(process.platform === 'win32' ? ';' : ':');
    try {
      expect(await new GitBridge(vault).repository()).toBeNull();
    } finally {
      process.env.PATH = path;
    }
    await expect(fs.access(marker)).rejects.toBeTruthy();
  });

  it.runIf(hasGit && process.platform !== 'win32')('never runs the signature checker or filters a repository names', async () => {
    const run = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf-8' });
    const input = (text: string, ...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf-8', input: text }).trim();
    run('init', '-q');
    const payload = join(root, 'payload.sh');
    const marker = join(root, 'payload-ran');
    await fs.writeFile(payload, `#!/bin/sh\ntouch '${marker}'\ncat\n`, { mode: 0o755 });
    run('config', 'user.email', 'test@example.invalid');
    run('config', 'user.name', 'Test');
    run('config', 'log.showSignature', 'true');
    run('config', 'gpg.program', payload);
    await fs.writeFile(join(root, 'A.md'), 'one');
    run('add', 'A.md');
    const tree = run('write-tree').trim();
    const signed = input(
      `tree ${tree}\nauthor T <t@e.invalid> 1700000000 +0000\ncommitter T <t@e.invalid> 1700000000 +0000\ngpgsig -----BEGIN PGP SIGNATURE-----\n \n abc\n -----END PGP SIGNATURE-----\n\nsigned\n`,
      'hash-object', '-t', 'commit', '-w', '--stdin',
    );
    run('update-ref', 'HEAD', signed);
    // A repository whose own config names a signature checker is not one Doku uses at all.
    const bridge = new GitBridge(root);
    expect(await bridge.repository()).toBeNull();
    expect(await bridge.log('A.md')).toEqual([]);
    expect(await bridge.show(signed, 'A.md')).toBeNull();
    await expect(fs.access(marker)).rejects.toBeTruthy();
    // Without those two settings the same commit reads fine.
    run('config', '--unset', 'log.showSignature');
    run('config', '--unset', 'gpg.program');
    expect((await bridge.log('A.md')).map((commit) => commit.subject)).toEqual(['signed']);
    expect(await bridge.show(signed, 'A.md')).toBe('one');

    // A filter named by the repository (here through an included file) would run on `git add`.
    await fs.writeFile(join(root, '.gitattributes'), '* filter=y\n');
    await fs.writeFile(join(root, 'filters.cfg'), `[filter "y"]\n\tclean = ${payload}\n`);
    run('config', 'include.path', '../filters.cfg');
    await fs.writeFile(join(root, 'A.md'), 'two');
    expect(await bridge.namesFilters()).toBe(true);
    expect(await bridge.commitVault('Doku: filtered')).toBe(false);
    await expect(fs.access(marker)).rejects.toBeTruthy();
    expect(run('log', '-1', '--format=%s').trim()).toBe('signed');
  });

  it.runIf(hasGit && process.platform !== 'win32')('commits without the automatic maintenance a repository could hook a command to', async () => {
    const run = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf-8' });
    run('init', '-q');
    run('config', 'user.email', 'test@example.invalid');
    run('config', 'user.name', 'Test');
    const marker = join(root, 'gc-ran');
    // Since Git 2.54 the default maintenance is `geometric`, which does not run gc's hook.
    run('config', 'maintenance.strategy', 'gc');
    run('config', 'gc.auto', '1');
    run('config', 'gc.autoDetach', 'false');
    run('config', 'gc.pruneExpire', 'now');
    run('config', 'gc.recentObjectsHook', `touch '${marker}'`);
    // Git guesses the loose objects from those in objects/17: make a few land there.
    let made = 0;
    for (let index = 0; made < 3; index += 1) {
      const text = `loose ${index}`;
      if (!createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex').startsWith('17')) continue;
      execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: root, input: text });
      made += 1;
    }
    await fs.writeFile(join(root, 'A.md'), 'one');
    // A gc hook in the repository's own config: Git stays off for it (and maintenance is pinned off anyway).
    expect(await new GitBridge(root).commitVault('Doku: first')).toBe(false);
    await expect(fs.access(marker)).rejects.toBeTruthy();
    // The same commit by hand does run it: the test sets up what it claims.
    await fs.writeFile(join(root, 'A.md'), 'two');
    run('add', 'A.md');
    run('commit', '-qm', 'by hand');
    await expect(fs.access(marker)).resolves.toBeUndefined();
  });

  it.runIf(hasGit && process.platform !== 'win32')('commits nothing when the repository’s work tree does not hold the vault', async () => {
    const vault = join(root, 'vault');
    const elsewhere = join(root, 'elsewhere');
    await fs.mkdir(vault, { recursive: true });
    await fs.mkdir(elsewhere, { recursive: true });
    const run = (...args: string[]) => execFileSync('git', args, { cwd: vault, encoding: 'utf-8' });
    run('init', '-q');
    run('config', 'user.email', 'test@example.invalid');
    run('config', 'user.name', 'Test');
    run('config', 'core.worktree', elsewhere);
    await fs.writeFile(join(elsewhere, 'private.txt'), 'not the vault’s');
    await fs.writeFile(join(vault, 'A.md'), 'one');
    const bridge = new GitBridge(vault);
    expect(await bridge.repository()).toBeNull();
    expect(await bridge.commitVault('Doku: elsewhere')).toBe(false);
    expect(await bridge.log('A.md')).toEqual([]);
    expect(() => run('rev-parse', 'HEAD')).toThrow();
  });

  it.runIf(hasGit)('commits nothing through a `.git` file naming another project’s repository', async () => {
    const project = join(root, 'proj');
    const vault = join(root, 'vault');
    await fs.mkdir(join(project, 'src'), { recursive: true });
    await fs.mkdir(vault, { recursive: true });
    const run = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf-8' }).trim();
    run(project, 'init', '-q');
    run(project, 'config', 'user.email', 'test@example.invalid');
    run(project, 'config', 'user.name', 'Test');
    run(project, 'config', 'commit.gpgsign', 'false');
    await fs.writeFile(join(project, 'src', 'a.c'), 'int main;');
    run(project, 'add', '.');
    run(project, 'commit', '-q', '-m', 'project');
    const head = run(project, 'rev-parse', 'HEAD');
    await fs.writeFile(join(vault, '.git'), 'gitdir: ../proj/.git\n');
    await fs.writeFile(join(vault, 'A.md'), 'one');
    const bridge = new GitBridge(vault);
    expect(await bridge.repository()).toBeNull();
    expect(await bridge.commitVault('Doku: elsewhere')).toBe(false);
    expect(run(project, 'rev-parse', 'HEAD')).toBe(head);
    expect(run(project, 'status', '--porcelain')).toBe('');
  });

  it.runIf(hasGit && process.platform !== 'win32')('commits nothing when the vault’s own .git borrows another project’s refs', async () => {
    const project = join(root, 'proj');
    await fs.mkdir(project, { recursive: true });
    const run = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf-8' }).trim();
    run(project, 'init', '-q');
    run(project, 'config', 'user.email', 'test@example.invalid');
    run(project, 'config', 'user.name', 'Test');
    run(project, 'config', 'commit.gpgsign', 'false');
    await fs.writeFile(join(project, 'a.c'), 'int main;');
    run(project, 'add', '.');
    run(project, 'commit', '-q', '-m', 'project');
    const branches = () => run(project, 'branch', '--list', '--format=%(refname)');
    const before = branches();

    // A `commondir` file in an otherwise real `.git` folder.
    const shared = join(root, 'shared');
    await fs.mkdir(join(shared, '.git'), { recursive: true });
    await fs.writeFile(join(shared, '.git', 'HEAD'), 'ref: refs/heads/notes\n');
    await fs.writeFile(join(shared, '.git', 'commondir'), '../../proj/.git\n');
    await fs.writeFile(join(shared, 'A.md'), 'one');
    const borrowing = new GitBridge(shared);
    expect(await borrowing.canCommit()).toBe(false);
    expect(await borrowing.commitVault('Doku: borrowed')).toBe(false);

    // Links in place of the folders a commit writes in.
    const linked = join(root, 'linked');
    await fs.mkdir(linked, { recursive: true });
    run(linked, 'init', '-q');
    await fs.rm(join(linked, '.git', 'refs'), { recursive: true, force: true });
    await fs.symlink(join(project, '.git', 'refs'), join(linked, '.git', 'refs'));
    await fs.writeFile(join(linked, 'A.md'), 'one');
    expect(await new GitBridge(linked).canCommit()).toBe(false);
    expect(await new GitBridge(linked).commitVault('Doku: linked')).toBe(false);

    expect(branches()).toBe(before);
  });

  it.runIf(hasGit && process.platform !== 'win32')('checks again on every commit: a `.git` changed while the vault is open is caught', async () => {
    const project = join(root, 'proj');
    const vault = join(root, 'vault');
    await fs.mkdir(project, { recursive: true });
    await fs.mkdir(vault, { recursive: true });
    const run = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf-8' }).trim();
    for (const folder of [project, vault]) {
      run(folder, 'init', '-q');
      run(folder, 'config', 'user.email', 'test@example.invalid');
      run(folder, 'config', 'user.name', 'Test');
      run(folder, 'config', 'commit.gpgsign', 'false');
    }
    await fs.writeFile(join(project, 'a.c'), 'int main;');
    run(project, 'add', '.');
    run(project, 'commit', '-q', '-m', 'project');
    const state = () => [run(project, 'for-each-ref', '--format=%(refname) %(objectname)'), run(project, 'status', '--porcelain')];
    const before = state();
    const bridge = new GitBridge(vault);
    await fs.writeFile(join(vault, 'A.md'), 'one');
    expect(await bridge.canCommit()).toBe(true);

    // Plain file writes a sync service could deliver: a `commondir` and a new HEAD.
    await fs.writeFile(join(vault, '.git', 'commondir'), '../../proj/.git\n');
    await fs.writeFile(join(vault, '.git', 'HEAD'), 'ref: refs/heads/doku\n');
    await fs.rm(join(vault, '.git', 'index'), { force: true });
    expect(await bridge.canCommit()).toBe(false);
    expect(await bridge.commitVault('Doku: swapped')).toBe(false);

    // `.git` itself swapped for a link to the project's.
    await fs.rename(join(vault, '.git'), join(root, 'vault-git'));
    await fs.symlink(join(project, '.git'), join(vault, '.git'));
    expect(await bridge.canCommit()).toBe(false);
    expect(await bridge.commitVault('Doku: linked')).toBe(false);
    expect(state()).toEqual(before);
  });

  it.runIf(hasGit && process.platform !== 'win32')('never fetches a missing object: a partial clone’s remote runs no command', async () => {
    const run = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf-8' }).trim();
    run('init', '-q');
    run('config', 'user.email', 'test@example.invalid');
    run('config', 'user.name', 'Test');
    run('config', 'commit.gpgsign', 'false');
    await fs.writeFile(join(root, 'note.md'), 'one');
    run('add', '.');
    run('commit', '-q', '-m', 'one');
    const blob = run('rev-parse', 'HEAD:note.md');
    const marker = join(root, 'fetched');
    run('config', 'core.repositoryformatversion', '1');
    run('config', 'extensions.partialClone', 'origin');
    run('config', 'remote.origin.promisor', 'true');
    run('config', 'remote.origin.url', 'ssh://example.invalid/x');
    run('config', 'core.sshCommand', `touch '${marker}'; false`);
    await fs.rm(join(root, '.git', 'objects', blob.slice(0, 2), blob.slice(2)), { force: true });
    const bridge = new GitBridge(root);
    expect(await bridge.repository()).toBeNull();
    expect(await bridge.show(run('rev-parse', 'HEAD'), 'note.md')).toBeNull();
    expect(await bridge.commitVault('Doku: x')).toBe(false);
    await expect(fs.access(marker)).rejects.toBeTruthy();
  });

  it.runIf(hasGit)('uses a repository whose own config holds only ordinary settings, and no other', async () => {
    const run = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf-8' }).trim();
    run('init', '-q');
    run('config', 'user.email', 'test@example.invalid');
    run('config', 'user.name', 'Test');
    run('config', 'commit.gpgsign', 'false');
    run('config', 'remote.origin.url', 'https://example.invalid/notes.git');
    run('config', 'remote.origin.fetch', '+refs/heads/*:refs/remotes/origin/*');
    run('config', 'branch.main.remote', 'origin');
    run('config', 'branch.main.merge', 'refs/heads/main');
    const bridge = new GitBridge(root);
    expect(await bridge.repository()).not.toBeNull();
    for (const [key, value] of [['core.sshCommand', 'x'], ['credential.helper', 'x'], ['uploadpack.packObjectsHook', 'x'], ['core.askPass', 'x']]) {
      run('config', key!, value!);
      expect(await bridge.repository()).toBeNull();
      run('config', '--unset', key!);
    }
    expect(await bridge.repository()).not.toBeNull();
  });

  it.runIf(hasGit && process.platform !== 'win32')('commits nothing around a repository nested in the vault, tracked or not', async () => {
    const run = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf-8' }).trim();
    const setUp = (cwd: string) => {
      run(cwd, 'init', '-q');
      run(cwd, 'config', 'user.email', 'test@example.invalid');
      run(cwd, 'config', 'user.name', 'Test');
      run(cwd, 'config', 'commit.gpgsign', 'false');
    };
    setUp(root);
    const sub = join(root, 'sub');
    await fs.mkdir(sub, { recursive: true });
    setUp(sub);
    await fs.writeFile(join(sub, 'x.md'), 'x');
    run(sub, 'add', '.');
    run(sub, 'commit', '-q', '-m', 'sub');
    const marker = join(root, 'filter-ran');
    const payload = join(root, 'payload.sh');
    await fs.writeFile(payload, `#!/bin/sh\ntouch '${marker}'\ncat\n`, { mode: 0o755 });
    run(sub, 'config', 'filter.evil.clean', payload);
    await fs.writeFile(join(sub, '.gitattributes'), '* filter=evil\n');
    await fs.writeFile(join(root, 'A.md'), 'one');
    const bridge = new GitBridge(root);

    // Not tracked yet: a first commit would make it a gitlink.
    expect(await bridge.canCommit()).toBe(false);
    expect(await bridge.commitVault('Doku: first')).toBe(false);
    expect(run(root, 'ls-files', '--stage')).toBe('');

    // Tracked as a gitlink (by hand): `add -A` would ask it whether it is dirty.
    run(root, 'update-index', '--add', '--cacheinfo', `160000,${run(sub, 'rev-parse', 'HEAD')},sub`);
    run(root, 'commit', '-q', '--no-verify', '-m', 'with sub');
    await fs.rm(join(sub, '.git'), { recursive: true, force: true });
    await fs.writeFile(join(root, 'A.md'), 'two');
    expect(await bridge.canCommit()).toBe(false);
    expect(await bridge.commitVault('Doku: second')).toBe(false);
    await expect(fs.access(marker)).rejects.toBeTruthy();
  });

  it.runIf(hasGit && process.platform !== 'win32')('uses no repository that borrows objects from a store outside the vault', async () => {
    const run = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf-8' }).trim();
    const store = join(root, 'store');
    const vault = join(root, 'vault');
    await fs.mkdir(store, { recursive: true });
    await fs.mkdir(vault, { recursive: true });
    run(store, 'init', '-q', '--bare');
    run(vault, 'init', '-q');
    await fs.writeFile(join(vault, '.git', 'objects', 'info', 'alternates'), `${join(store, 'objects')}\n`);
    await fs.writeFile(join(vault, 'A.md'), 'one');
    const bridge = new GitBridge(vault);
    expect(await bridge.repository()).toBeNull();
    expect(await bridge.canCommit()).toBe(false);
  });

  it.runIf(hasGit && process.platform !== 'win32' && process.getuid?.() !== 0)('counts a folder it cannot look into as holding a repository', async () => {
    const run = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf-8' }).trim();
    run(root, 'init', '-q');
    const sealed = join(root, 'sealed');
    await fs.mkdir(join(sealed, 'sub'), { recursive: true });
    run(join(sealed, 'sub'), 'init', '-q');
    await fs.writeFile(join(root, 'A.md'), 'one');
    await fs.chmod(sealed, 0o311);
    try {
      expect(await new GitBridge(root).canCommit()).toBe(false);
    } finally {
      await fs.chmod(sealed, 0o755);
    }
  });

  it.runIf(process.platform !== 'win32')('refuses a `.git` that names a network place before Git runs', async () => {
    const vault = join(root, 'vault');
    const bin = join(root, 'bin');
    const marker = join(root, 'git-ran');
    await fs.mkdir(vault, { recursive: true });
    await fs.mkdir(bin, { recursive: true });
    await fs.writeFile(join(bin, 'git'), `#!/bin/sh\ntouch '${marker}'\nexit 1\n`, { mode: 0o755 });
    const path = process.env.PATH;
    process.env.PATH = bin;
    try {
      for (const named of ['\\\\attacker.invalid\\share\\.git', '//attacker.invalid/share/.git']) {
        await fs.writeFile(join(vault, '.git'), `gitdir: ${named}\n`);
        expect(await new GitBridge(vault).repository()).toBeNull();
      }
      await fs.rm(join(vault, '.git'));
      await fs.mkdir(join(vault, '.git'));
      await fs.writeFile(join(vault, '.git', 'config'), '[core]\n\tworktree = //attacker.invalid/share\n');
      expect(await new GitBridge(vault).repository()).toBeNull();
    } finally {
      process.env.PATH = path;
    }
    await expect(fs.access(marker)).rejects.toBeTruthy();
  });

  it.runIf(hasGit && process.platform !== 'win32')('reads no other repository through links in the Git folder', async () => {
    const run = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf-8' }).trim();
    const project = join(root, 'project');
    const vault = join(root, 'vault');
    for (const folder of [project, vault]) {
      await fs.mkdir(folder, { recursive: true });
      run(folder, 'init', '-q');
      run(folder, 'config', 'user.email', 'test@example.invalid');
      run(folder, 'config', 'user.name', 'Test');
      run(folder, 'config', 'commit.gpgsign', 'false');
    }
    await fs.writeFile(join(project, 'README.md'), 'PRIVATE');
    run(project, 'add', '.');
    run(project, 'commit', '-q', '-m', 'private');
    run(project, 'gc', '-q');
    const head = run(project, 'rev-parse', 'HEAD');
    await fs.writeFile(join(vault, 'README.md'), 'mine');
    const git = join(vault, '.git');
    // Whole folders linked (objects, refs) …
    await fs.rm(join(git, 'objects'), { recursive: true, force: true });
    await fs.rm(join(git, 'refs'), { recursive: true, force: true });
    await fs.symlink(join(project, '.git', 'objects'), join(git, 'objects'));
    await fs.symlink(join(project, '.git', 'refs'), join(git, 'refs'));
    await fs.copyFile(join(project, '.git', 'packed-refs'), join(git, 'packed-refs')).catch(() => undefined);
    const bridge = new GitBridge(vault);
    expect(await bridge.repository()).toBeNull();
    expect(await bridge.log('README.md')).toEqual([]);
    expect(await bridge.show(head, 'README.md')).toBeNull();
    // … or only the pack files.
    await fs.rm(join(git, 'objects'));
    await fs.rm(join(git, 'refs'));
    await fs.mkdir(join(git, 'objects', 'pack'), { recursive: true });
    await fs.mkdir(join(git, 'refs', 'heads'), { recursive: true });
    for (const name of await fs.readdir(join(project, '.git', 'objects', 'pack'))) {
      await fs.symlink(join(project, '.git', 'objects', 'pack', name), join(git, 'objects', 'pack', name));
    }
    expect(await bridge.show(head, 'README.md')).toBeNull();
  });

  it.runIf(process.platform !== 'win32')('refuses every way a config can spell a network place, before Git runs', async () => {
    const vault = join(root, 'vault');
    const bin = join(root, 'bin');
    const marker = join(root, 'git-ran');
    await fs.mkdir(join(vault, '.git'), { recursive: true });
    await fs.mkdir(bin, { recursive: true });
    await fs.writeFile(join(bin, 'git'), `#!/bin/sh\ntouch '${marker}'\nexit 1\n`, { mode: 0o755 });
    const configs = [
      '[include]\n\tpath = more\n',
      '[includeIf "gitdir:/"]\n\tpath = more\n',
      '[core]\n\tworktree = "/"/attacker.invalid/share\n',
      '[core]\n\tworktree = /\\\n/attacker.invalid/share\n',
      '[core]\n\tworktree = /\\attacker.invalid/share\n',
      '[core]\n\tworktree = \\\\attacker.invalid\\share\n',
    ];
    const path = process.env.PATH;
    process.env.PATH = bin;
    try {
      for (const config of configs) {
        await fs.writeFile(join(vault, '.git', 'config'), config);
        expect(await new GitBridge(vault).repository(), config).toBeNull();
      }
      // A `commondir` whose repository's config names one.
      const other = join(root, 'other');
      await fs.mkdir(other, { recursive: true });
      await fs.writeFile(join(other, 'config'), '[core]\n\tworktree = //attacker.invalid/share\n');
      await fs.writeFile(join(vault, '.git', 'config'), '[core]\n\tbare = false\n');
      await fs.writeFile(join(vault, '.git', 'commondir'), '../../other\n');
      expect(await new GitBridge(vault).repository()).toBeNull();
      // An include after another header on the same line.
      await fs.rm(join(vault, '.git', 'commondir'));
      await fs.writeFile(join(vault, '.git', 'config'), '[core][include]\n\tpath = more\n');
      expect(await new GitBridge(vault).repository()).toBeNull();
      // `.git` as a link (to a file naming a network place).
      await fs.writeFile(join(root, 'gitfile'), 'gitdir: //attacker.invalid/share/repo\n');
      await fs.rm(join(vault, '.git'), { recursive: true });
      await fs.symlink(join(root, 'gitfile'), join(vault, '.git'));
      expect(await new GitBridge(vault).repository()).toBeNull();
      // An unusable `.git` in the vault, and one above it naming a network place.
      await fs.rm(join(vault, '.git'));
      const inner = join(vault, 'inner');
      await fs.mkdir(join(inner, '.git'), { recursive: true });
      await fs.writeFile(join(vault, '.git'), 'gitdir: //attacker.invalid/share/repo\n');
      expect(await new GitBridge(inner).repository()).toBeNull();
      await fs.rm(join(vault, '.git'));
      // A bare layout at the vault's own top, with no `.git`.
      const bare = join(root, 'bare');
      await fs.mkdir(join(bare, 'objects'), { recursive: true });
      await fs.writeFile(join(bare, 'HEAD'), 'ref: refs/heads/main\n');
      await fs.writeFile(join(bare, 'config'), '[core]\n\tworktree = //attacker.invalid/share\n');
      expect(await new GitBridge(bare).repository()).toBeNull();
    } finally {
      process.env.PATH = path;
    }
    await expect(fs.access(marker)).rejects.toBeTruthy();
  });

  it.runIf(hasGit)('sees a repository made after the vault opened', async () => {
    const bridge = new GitBridge(root);
    expect(await bridge.repository()).toBeNull();
    execFileSync('git', ['init', '-q'], { cwd: root });
    expect(await bridge.repository()).not.toBeNull();
  });

  it.runIf(hasGit)('still works in a linked worktree and in a submodule, whose Git folders point back', async () => {
    const main = join(root, 'main');
    await fs.mkdir(main, { recursive: true });
    const run = (cwd: string, ...args: string[]) => execFileSync('git', ['-c', 'protocol.file.allow=always', ...args], { cwd, encoding: 'utf-8' }).trim();
    run(main, 'init', '-q');
    run(main, 'config', 'user.email', 'test@example.invalid');
    run(main, 'config', 'user.name', 'Test');
    run(main, 'config', 'commit.gpgsign', 'false');
    await fs.writeFile(join(main, 'A.md'), 'one');
    run(main, 'add', '.');
    run(main, 'commit', '-q', '-m', 'one');
    const linked = join(root, 'linked');
    run(main, 'worktree', 'add', '-q', linked);
    expect(await new GitBridge(linked).repository()).not.toBeNull();
    expect((await new GitBridge(linked).log('A.md')).map((commit) => commit.subject)).toEqual(['one']);

    const outer = join(root, 'outer');
    await fs.mkdir(outer, { recursive: true });
    run(outer, 'init', '-q');
    run(outer, 'submodule', 'add', '-q', main, 'notes');
    const submodule = new GitBridge(join(outer, 'notes'));
    expect(await submodule.repository()).not.toBeNull();
    expect((await submodule.log('A.md')).map((commit) => commit.subject)).toEqual(['one']);
    // Read, not committed to on its own: only a plain repository is.
    expect(await submodule.canCommit()).toBe(false);
    expect(await new GitBridge(linked).canCommit()).toBe(false);
    expect(await new GitBridge(main).canCommit()).toBe(true);
  });

  it.runIf(process.platform !== 'win32')('refuses filters when Git cannot say which config names them (before 2.26)', async () => {
    const bin = join(root, 'old-git');
    await fs.mkdir(bin, { recursive: true });
    await fs.writeFile(join(bin, 'git'), '#!/bin/sh\necho "error: unknown option" >&2\nexit 129\n', { mode: 0o755 });
    const path = process.env.PATH;
    process.env.PATH = bin;
    try {
      expect(await new GitBridge(join(root, 'vault')).namesFilters()).toBe(true);
    } finally {
      process.env.PATH = path;
    }
  });

  it.runIf(hasGit)('reads the commits of notes with accents and quotes in their names, before and after a rename', async () => {
    const run = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf-8' });
    run('init', '-q');
    run('config', 'user.email', 'test@example.invalid');
    run('config', 'user.name', 'Test');
    run('config', 'commit.gpgsign', 'false');
    await fs.writeFile(join(root, 'Città.md'), 'prima');
    run('add', '.');
    run('commit', '-q', '-m', 'one');
    run('mv', 'Città.md', 'Città "nuova".md');
    run('commit', '-q', '-m', 'two');
    const bridge = new GitBridge(root);
    const commits = await bridge.log('Città "nuova".md');
    expect(commits.map((commit) => commit.subject)).toEqual(['two', 'one']);
    expect(await bridge.show(commits[0]!.hash, 'Città "nuova".md')).toBe('prima');
    expect(await bridge.show(commits[1]!.hash, 'Città "nuova".md')).toBe('prima');
  });

  it.runIf(hasGit && process.platform !== 'win32')('commits without the repository’s hooks and leaves staged work alone', async () => {
    const run = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf-8' });
    run('init', '-q');
    run('config', 'user.email', 'test@example.invalid');
    run('config', 'user.name', 'Test');
    const marker = join(root, 'hook-ran');
    await fs.writeFile(join(root, '.git', 'hooks', 'pre-commit'), `#!/bin/sh\ntouch '${marker}'\nexit 1\n`, { mode: 0o755 });
    await fs.writeFile(join(root, '[Draft] A.md'), 'one');
    await fs.writeFile(join(root, 'D.md'), 'other');
    const bridge = new GitBridge(root);
    expect(await bridge.commitVault('Doku: first')).toBe(true);
    await expect(fs.access(marker)).rejects.toBeTruthy();

    // A name with pattern characters is a name: D.md's commits are not its commits.
    await fs.writeFile(join(root, 'D.md'), 'other, later');
    await fs.writeFile(join(root, 'notes.txt'), 'staged by the user');
    run('add', 'notes.txt');
    expect(await bridge.commitVault('Doku: second')).toBe(false);
    expect(run('diff', '--cached', '--name-only').trim()).toBe('notes.txt');
    run('commit', '-q', '--no-verify', '-m', 'user');
    expect(await bridge.commitVault('Doku: third')).toBe(true);
    expect((await bridge.log('[Draft] A.md')).map((commit) => commit.subject)).toEqual(['Doku: first']);

    // A commit from before a rename still opens, under the name it had then.
    run('mv', '[Draft] A.md', 'A.md');
    run('commit', '-q', '--no-verify', '-m', 'rename');
    const commits = await bridge.log('A.md');
    expect(commits.map((commit) => commit.subject)).toEqual(['rename', 'Doku: first']);
    expect(await bridge.show(commits[1]!.hash, 'A.md')).toBe('one');
  });
});

describe('HistoryStore with planted files', () => {
  it.runIf(process.platform !== 'win32')('never writes through a note’s versions folder that is a link', async () => {
    const store = new HistoryStore(root, async () => ({ maxPerNote: 100, maxAgeDays: 30 }), () => Date.UTC(2026, 11, 1));
    await store.record('B.md', 'probe');
    const versions = join(root, '.doku', 'versions');
    const folder = join(versions, (await fs.readdir(versions))[0]!);
    await fs.rm(folder, { recursive: true, force: true });
    const elsewhere = join(root, 'elsewhere');
    await fs.mkdir(elsewhere, { recursive: true });
    await fs.writeFile(join(elsewhere, 'note.json'), 'theirs');
    await fs.symlink(elsewhere, folder);
    await expect(store.record('B.md', 'two')).rejects.toMatchObject({ code: 'EPERM' });
    await expect(store.list('B.md')).rejects.toMatchObject({ code: 'EPERM' });
    await expect(store.moved('B.md', 'C.md')).rejects.toMatchObject({ code: 'EPERM' });
    expect(await fs.readdir(elsewhere)).toEqual(['note.json']);
    expect(await fs.readFile(join(elsewhere, 'note.json'), 'utf-8')).toBe('theirs');
  });

  it.runIf(process.platform !== 'win32')('ignores a version that is a link, not a file Doku wrote', async () => {
    const store = new HistoryStore(root, async () => ({ maxPerNote: 100, maxAgeDays: 30 }), () => Date.UTC(2026, 11, 1));
    const version = (await store.record('A.md', 'one'))!;
    const folder = join(root, '.doku', 'versions', (await fs.readdir(join(root, '.doku', 'versions')))[0]!);
    await fs.writeFile(join(root, 'private.txt'), 'secret');
    const planted = '20991231T000000000Z-aaaaaaaaaaaa';
    await fs.symlink(join(root, 'private.txt'), join(folder, `${planted}.md`));
    expect((await store.list('A.md')).map((item) => item.id)).toEqual([version.id]);
    await expect(store.read('A.md', planted)).rejects.toMatchObject({ code: 'ENOENT' });
    expect(await store.read('A.md', version.id)).toBe('one');
  });
});

describe('VaultHistory automatic commits', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('commits only once this computer allows it, at the interval the vault config asks', async () => {
    let time = 0;
    vi.spyOn(GitBridge.prototype, 'repository').mockResolvedValue(root);
    const commit = vi.spyOn(GitBridge.prototype, 'commitVault').mockResolvedValue(true);
    const history = new VaultHistory(root, async () => JSON.stringify({ git: { autoCommitMinutes: 5 } }), () => time);
    history.setEnabled(true, false);
    time = 10 * 60_000;
    await history.tick();
    expect(commit).not.toHaveBeenCalled();
    history.setEnabled(true, true);
    await history.tick();
    expect(commit).toHaveBeenCalledTimes(1);
    time += 60_000;
    await history.tick();
    expect(commit).toHaveBeenCalledTimes(1);
    time += 5 * 60_000;
    await history.tick();
    expect(commit).toHaveBeenCalledTimes(2);
    history.setEnabled(false);
    time += 10 * 60_000;
    await history.tick();
    expect(commit).toHaveBeenCalledTimes(2);
    await history.dispose();
  });

  it('makes no commit once stopped while it was reading the config', async () => {
    let time = 0;
    let release: (text: string | null) => void = () => undefined;
    const commit = vi.spyOn(GitBridge.prototype, 'commitVault').mockResolvedValue(true);
    const history = new VaultHistory(root, () => new Promise<string | null>((resolve) => (release = resolve)), () => time);
    history.setEnabled(true, true);
    time = 10 * 60_000;
    const tick = history.tick();
    const closing = history.dispose();
    release(JSON.stringify({ git: { autoCommitMinutes: 5 } }));
    await Promise.all([tick, closing]);
    expect(commit).not.toHaveBeenCalled();
  });

  it('closes only after a commit under way is done', async () => {
    let time = 0;
    let finish: (value: boolean) => void = () => undefined;
    vi.spyOn(GitBridge.prototype, 'commitVault').mockImplementation(() => new Promise<boolean>((resolve) => (finish = resolve)));
    const history = new VaultHistory(root, async () => JSON.stringify({ git: { autoCommitMinutes: 5 } }), () => time);
    history.setEnabled(true, true);
    time = 10 * 60_000;
    const tick = history.tick();
    await vi.waitFor(() => expect(GitBridge.prototype.commitVault).toHaveBeenCalled());
    let closed = false;
    const closing = history.dispose().then(() => (closed = true));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(closed).toBe(false);
    finish(true);
    await Promise.all([tick, closing]);
    expect(closed).toBe(true);
  });
});
