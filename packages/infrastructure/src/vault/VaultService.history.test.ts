import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VaultService } from './VaultService.js';

/** Note history and trash (PRD V2.16). */
describe('VaultService history and trash', () => {
  let root: string;
  let service: VaultService;
  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };
  const read = (path: string) => fs.readFile(join(root, path), 'utf-8');
  const exists = (path: string) => fs.stat(join(root, path)).then(() => true, () => false);

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-history-service-'));
    await write('Notes/A.md', '# A\n\nfirst\n');
    await write('Notes/B.md', 'See [[A]].\n');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('keeps a version of a note each time it changes, only while the history is on', async () => {
    await write('Notes/A.md', '# A\n\nsecond\n');
    await service.notifyChanged(['Notes/A.md']);
    expect((await service.historyList('Notes/A.md')).versions).toEqual([]);

    await service.historyEnable(true);
    await service.historyRecord('Notes/A.md');
    await write('Notes/A.md', '# A\n\nthird\n');
    await service.notifyChanged(['Notes/A.md']);
    await service.notifyChanged(['Notes/A.md']); // same text: no new version
    // Versions are written on their own queue, after the change is reported.
    await vi.waitFor(async () => expect((await service.historyList('Notes/A.md')).versions).toHaveLength(2));
    const { versions, git } = await service.historyList('Notes/A.md');
    expect(versions).toHaveLength(2);
    expect(git).toBe(false);
    expect((await service.historyRead({ path: 'Notes/A.md', ref: { source: 'snapshot', id: versions[1]!.id } })).content).toBe('# A\n\nsecond\n');
    await expect(service.historyRead({ path: 'Notes/A.md', ref: { source: 'snapshot', id: '20260101T000000000Z-000000000000' } })).rejects.toMatchObject({
      code: 'not-found',
    });
  });

  it('restores a version and keeps what the note said before', async () => {
    await service.historyEnable(true);
    await service.historyRecord('Notes/A.md');
    const [first] = (await service.historyList('Notes/A.md')).versions;
    await write('Notes/A.md', '# A\n\nedited outside, never seen\n');
    const restored = await service.historyRestore({ path: 'Notes/A.md', ref: { source: 'snapshot', id: first!.id } });
    expect(restored.content).toBe('# A\n\nfirst\n');
    expect(await read('Notes/A.md')).toBe('# A\n\nfirst\n');
    const texts = await Promise.all(
      (await service.historyList('Notes/A.md')).versions.map(async (version) =>
        (await service.historyRead({ path: 'Notes/A.md', ref: { source: 'snapshot', id: version.id } })).content,
      ),
    );
    expect(texts).toContain('# A\n\nedited outside, never seen\n');
  });

  it('moves the versions with a renamed note', async () => {
    await service.historyEnable(true);
    await service.historyRecord('Notes/A.md');
    await service.rename('Notes/A.md', 'Archive/A2.md');
    expect((await service.historyList('Notes/A.md')).versions).toEqual([]);
    expect((await service.historyList('Archive/A2.md')).versions.length).toBeGreaterThanOrEqual(1);
  });

  it('moves notes and folders to the trash and back, and keeps the index in step', async () => {
    const entry = await service.trashPut('Notes/A.md');
    expect(entry).toMatchObject({ path: 'Notes/A.md', kind: 'file' });
    expect(await exists('Notes/A.md')).toBe(false);
    expect(service.getNote('Notes/A.md')).toBeNull();
    expect((await service.trashList()).map((item) => item.path)).toEqual(['Notes/A.md']);

    expect(await service.trashRestore(entry.id)).toEqual({ path: 'Notes/A.md' });
    expect(service.getNote('Notes/A.md')).not.toBeNull();

    const folder = await service.trashPut('Notes');
    expect(folder.kind).toBe('folder');
    expect(service.getNote('Notes/B.md')).toBeNull();
    await service.trashRestore(folder.id);
    expect(service.getNote('Notes/B.md')).not.toBeNull();

    await service.trashPut('Notes/B.md');
    await service.trashPurge(null);
    expect(await service.trashList()).toEqual([]);
  });

  it('never trashes Doku data or anything outside the vault', async () => {
    await write('.doku/config.json', '{}');
    await expect(service.trashPut('.doku')).rejects.toMatchObject({ code: 'invalid-request' });
    await expect(service.trashPut('.doku/config.json')).rejects.toMatchObject({ code: 'invalid-request' });
    await expect(service.trashPut('../x.md')).rejects.toMatchObject({ code: 'outside-vault' });
    await expect(service.trashPut('Nope.md')).rejects.toMatchObject({ code: 'not-found' });
    await expect(service.trashRestore('0000000000000-00000000')).rejects.toMatchObject({ code: 'not-found' });
  });
});
