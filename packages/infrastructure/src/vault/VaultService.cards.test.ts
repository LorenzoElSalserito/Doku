import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isoDate } from '@doku/domain';
import { VaultService } from './VaultService.js';

/** Flashcards (PRD V2.12): deck, review state in `.doku/cards.json`, ids given on the first review. */
describe('VaultService cards', () => {
  let root: string;
  let service: VaultService;
  const today = isoDate(new Date());

  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };
  const read = (path: string) => fs.readFile(join(root, path), 'utf-8');
  const deck = async (query: string | null = null) => {
    const response = await service.cards({ query });
    if (!response.ok) throw new Error(response.error.code);
    return response;
  };

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-cards-'));
    await write('Anatomy.md', '---\ndifficulty: high\n---\n- What pumps blood? #card ^heart1\n  - The heart\n- The heart has {{cloze four}} chambers #card\n');
    await write('Geo/France.md', '- Capital of France? #card #geo\n  - Paris\n- Not a card\n');
    await write('Plain.md', '# Nothing here\n');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('lists every card in reading order with front, back, tags and no state yet', async () => {
    const response = await deck();
    expect(response.today).toBe(today);
    expect(response.cards).toEqual([
      {
        path: 'Anatomy.md',
        title: 'Anatomy',
        id: 'heart1',
        line: 3,
        lineText: '- What pumps blood? #card ^heart1',
        front: 'What pumps blood?',
        back: '- The heart',
        tags: [],
        schedule: null,
      },
      {
        path: 'Anatomy.md',
        title: 'Anatomy',
        id: null,
        line: 5,
        lineText: '- The heart has {{cloze four}} chambers #card',
        front: 'The heart has {{cloze four}} chambers',
        back: '',
        tags: [],
        schedule: null,
      },
      {
        path: 'Geo/France.md',
        title: 'France',
        id: null,
        line: 0,
        lineText: '- Capital of France? #card #geo',
        front: 'Capital of France? #geo',
        back: '- Paris',
        tags: ['geo'],
        schedule: null,
      },
    ]);
  });

  it('limits the deck with a query, and returns query errors as values', async () => {
    expect((await deck('(page [[France]])')).cards.map((card) => card.front)).toEqual(['Capital of France? #geo']);
    expect((await deck('(page-property difficulty high)')).cards).toHaveLength(2);
    const broken = await service.cards({ query: '(and [[Anatomy]]' });
    expect(broken.ok).toBe(false);
  });

  it('gives a card an id on its first review and keeps the rest of the note as written', async () => {
    const { id, content } = await service.assignBlockId({ path: 'Geo/France.md', line: 0, text: '- Capital of France? #card #geo' });
    expect(id).toMatch(/^[a-z0-9]{8}$/);
    expect(content).toBe(`- Capital of France? #card #geo ^${id}\n  - Paris\n- Not a card\n`);
    expect(await read('Geo/France.md')).toBe(content);
    // A block that has one keeps it; a line that moved is refused.
    expect(await service.assignBlockId({ path: 'Anatomy.md', line: 3, text: '- What pumps blood? #card ^heart1' })).toMatchObject({ id: 'heart1' });
    await expect(service.assignBlockId({ path: 'Anatomy.md', line: 3, text: '- Something else' })).rejects.toMatchObject({ code: 'stale-content' });
  });

  it('records answers with SM-2 in .doku/cards.json, never in the note', async () => {
    const before = await read('Anatomy.md');
    expect(await service.reviewCard({ id: 'heart1', grade: 'good' })).toMatchObject({ repetitions: 1, interval: 1, ease: 2.5, lastReviewed: today });
    const second = await service.reviewCard({ id: 'heart1', grade: 'good' });
    expect(second).toMatchObject({ repetitions: 2, interval: 6 });
    expect(await read('Anatomy.md')).toBe(before);
    const saved = JSON.parse(await read('.doku/cards.json'));
    expect(saved).toEqual({ version: 1, cards: { heart1: second }, archived: {} });
    expect((await deck()).cards[0]!.schedule).toEqual(second);
  });

  it('archives the state of a card whose block left the vault, and brings it back', async () => {
    const schedule = await service.reviewCard({ id: 'heart1', grade: 'easy' });
    await write('Anatomy.md', '- The heart has {{cloze four}} chambers #card\n');
    await service.close();
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
    await deck();
    expect(JSON.parse(await read('.doku/cards.json'))).toEqual({
      version: 1,
      cards: {},
      archived: { heart1: { ...schedule, archivedOn: today } },
    });
    await write('Anatomy.md', '- What pumps blood? #card ^heart1\n');
    await service.close();
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
    expect((await deck()).cards[0]).toMatchObject({ id: 'heart1', schedule });
  });

  it('finds a card moved down by an id:: line given to the card above it', async () => {
    const source = '- Q1 #card\n  ```\n  code\n  ```\n- Q2 #card\n';
    await write('Code.md', source);
    await service.close();
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
    const [first, second] = (await deck('(page [[Code]])')).cards;
    const one = await service.assignBlockId({ path: 'Code.md', line: first!.line, text: first!.lineText });
    // The id of a block that ends in code goes on a line of its own: Q2 is one line lower now.
    expect(one.content.split('\n')).toContain(`  id:: ${one.id}`);
    const two = await service.assignBlockId({ path: 'Code.md', line: second!.line, text: second!.lineText });
    expect(await read('Code.md')).toContain(`- Q2 #card ^${two.id}`);
  });

  it('accepts any block id written in a note, Logseq UUIDs included', async () => {
    const id = '6578a1b2-0c3d-4e5f-8a9b-0c1d2e3f4a5b';
    expect(await service.reviewCard({ id, grade: 'good' })).toMatchObject({ repetitions: 1 });
  });

  it('keeps the valid entries of a cards.json that fails its schema', async () => {
    const good = { repetitions: 1, interval: 1, ease: 2.5, due: today, lastReviewed: today, lapses: 0 };
    await write('.doku/cards.json', JSON.stringify({ version: 1, cards: { heart1: good, broken: { ...good, due: '0NaN-NaN-NaN' } }, archived: {} }));
    expect((await deck()).cards[0]).toMatchObject({ id: 'heart1', schedule: good });
    // Kept on the next reads too: the kept entries were written back.
    expect((await deck()).cards[0]).toMatchObject({ id: 'heart1', schedule: good });
    expect(JSON.parse(await read('.doku/cards.json')).cards).toEqual({ heart1: good });
    const names = await fs.readdir(join(root, '.doku'));
    expect(names.some((name) => name.startsWith('cards.json.bad-'))).toBe(true);
  });

  it('leaves a cards.json from a newer Doku alone', async () => {
    const newer = JSON.stringify({ version: 2, cards: { heart1: { future: true } } });
    await write('.doku/cards.json', newer);
    expect((await deck()).cards.every((card) => card.schedule === null)).toBe(true);
    await expect(service.reviewCard({ id: 'heart1', grade: 'good' })).rejects.toThrow();
    expect(await read('.doku/cards.json')).toBe(newer);
    // An older file put back while the vault is open is used again.
    await write('.doku/cards.json', JSON.stringify({ version: 1, cards: {}, archived: {} }));
    expect(await service.reviewCard({ id: 'heart1', grade: 'good' })).toMatchObject({ repetitions: 1 });
  });

  it('sets a broken cards.json aside and starts over', async () => {
    await write('.doku/cards.json', '{ not json');
    expect((await deck()).cards.every((card) => card.schedule === null)).toBe(true);
    await service.reviewCard({ id: 'heart1', grade: 'good' });
    const names = await fs.readdir(join(root, '.doku'));
    expect(names.some((name) => name.startsWith('cards.json.bad-'))).toBe(true);
    expect(JSON.parse(await read('.doku/cards.json')).cards.heart1.repetitions).toBe(1);
  });
});
