import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultService } from './VaultService.js';

/** Notes enough for the first pass to be still running when the service is asked. */
const MANY = 400;

describe('a vault whose index is still being built', () => {
  let root: string;
  let service: VaultService;

  beforeEach(async () => {
    root = await fs.mkdtemp(join(tmpdir(), 'doku-indexing-'));
    await fs.writeFile(join(root, 'Aaa.md'), '# Aaa\n', 'utf-8');
    for (let i = 0; i < MANY; i += 1) await fs.writeFile(join(root, `Note ${i}.md`), `See [[Aaa]] and old words.\n`, 'utf-8');
    service = new VaultService({ watch: false, useCache: false });
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  const written = async () =>
    Promise.all(Array.from({ length: MANY }, (_, i) => fs.readFile(join(root, `Note ${i}.md`), 'utf-8')));

  it('renames a note with every link to it, also in the notes not read yet', async () => {
    await service.open(root);
    expect(service.status().state).not.toBe('ready');
    const plan = service.planRename('Aaa.md', 'Bbb.md');
    const { updated } = await service.rename('Aaa.md', 'Bbb.md');
    expect((await plan).files).toHaveLength(MANY);
    expect(updated).toHaveLength(MANY);
    expect((await written()).every((text) => text.includes('[[Bbb]]'))).toBe(true);
  });

  it('replaces words in every note, also in those not read yet', async () => {
    await service.open(root);
    expect(service.status().state).not.toBe('ready');
    const { count } = await service.replace('old', 'new', null);
    expect(count).toBe(MANY);
    expect((await written()).every((text) => text.includes('new words'))).toBe(true);
  });

  it('opens the same one of two journals of a day before and after the index is complete', async () => {
    await fs.mkdir(join(root, 'journals'));
    for (const name of ['2026-12-31.md', '2026_12_31.md']) await fs.writeFile(join(root, 'journals', name), '- written\n', 'utf-8');
    const { ready } = await service.open(root);
    const before = await service.openJournal('2026-12-31');
    await ready;
    expect((await service.openJournal('2026-12-31')).path).toBe(before.path);
  });

  it.each(['journals', 'Journals'])('opens the journal already in %s under another name, instead of starting a second one', async (folder) => {
    await fs.mkdir(join(root, folder));
    await fs.writeFile(join(root, folder, '2026_12_31.md'), '- written\n', 'utf-8');
    await service.open(root);
    expect(service.status().state).not.toBe('ready');
    const { path, created } = await service.openJournal('2026-12-31');
    expect({ path: service.toVaultPath(path), created }).toEqual({ path: `${folder}/2026_12_31.md`, created: false });
    expect((await fs.readdir(root)).filter((name) => /^journals$/i.test(name))).toEqual([folder]);
  });

  it('links a mention so that it stays clear once the other note of that name is read', async () => {
    await fs.mkdir(join(root, 'Zz'));
    await fs.writeFile(join(root, 'Zz', 'Aaa.md'), '# Aaa\n', 'utf-8');
    await fs.writeFile(join(root, 'Source.md'), 'about Aaa here\n', 'utf-8');
    await service.open(root);
    await service.linkMention({ source: 'Source.md', target: 'Aaa.md', line: 0, start: 6, end: 9, text: 'Aaa' });
    const written = /\[\[([^\]|]+)/.exec(await fs.readFile(join(root, 'Source.md'), 'utf-8'))![1]!;
    expect(service.resolveLinks('Source.md', [{ kind: 'wiki', target: written }])).toEqual([{ status: 'resolved', path: 'Aaa.md' }]);
  });

  it('does not set aside the cards of the notes not read yet', async () => {
    const schedule = { ease: 2.5, interval: 10, repetitions: 3, due: '2027-01-05', lastReviewed: '2026-12-26', lapses: 0 };
    await fs.mkdir(join(root, '.doku'));
    await fs.writeFile(join(root, '.doku', 'cards.json'), JSON.stringify({ version: 1, cards: { aaaaaa: schedule }, archived: {} }), 'utf-8');
    await fs.writeFile(join(root, 'Zcards.md'), '- What? #card ^aaaaaa\n  - That\n', 'utf-8');
    const { ready } = await service.open(root);
    const kept = async () => JSON.parse(await fs.readFile(join(root, '.doku', 'cards.json'), 'utf-8')) as { cards: object; archived: object };
    await service.cards({ query: null });
    expect(await kept()).toMatchObject({ cards: { aaaaaa: schedule }, archived: {} });
    await ready;
    const all = await service.cards({ query: null });
    expect(all.ok && all.cards.map(({ id }) => id)).toEqual(['aaaaaa']);
    expect(await kept()).toMatchObject({ cards: { aaaaaa: schedule }, archived: {} });
  });

  it('writes nothing when the vault is closed while it waits', async () => {
    await service.open(root);
    const renaming = service.rename('Aaa.md', 'Bbb.md');
    await Promise.all([expect(renaming).rejects.toMatchObject({ code: 'no-vault-open' }), service.close()]);
    expect(await fs.readdir(root)).toContain('Aaa.md');
    expect((await written()).every((text) => text.includes('[[Aaa]]'))).toBe(true);
  });
});
