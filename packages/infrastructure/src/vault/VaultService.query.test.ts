import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultService } from './VaultService.js';

/** Queries, saved views and the writes of query views (PRD V2.10; PLAN K7). */
describe('VaultService queries', () => {
  let root: string;
  let service: VaultService;

  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };
  const read = (path: string) => fs.readFile(join(root, path), 'utf-8');
  const reopen = async () => {
    await service.close();
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  };

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-query-'));
    await write('Projects/Atlas.md', '---\ntags: [project]\nstatus: open\ndue: 2026-12-20\nowner: "[[Alice]]"\n---\n# Atlas\n\n![cover](atlas.png)\n');
    await write('Projects/Borea.md', '---\ntags: [project]\nstatus: closed\n---\n');
    await write('People/Alice.md', '---\naliases: [Ali]\n---\n- Met about [[Atlas]] #meeting\n- TODO [#A] Send the plan to [[Ali]]\n  SCHEDULED: <2026-12-18 Fri>\n');
    await write('Views/Open projects.md', '# Open projects\n\n```doku-query\nwhere: status = open\nview: table\n```\n');
    await write('journals/2026-12-15.md', '- DONE Wrote the brief\n');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('runs a doku-query on note properties and returns its shape', async () => {
    const response = await service.query({ syntax: 'doku', text: 'where: tags contains project\nsort: [title desc]\nview: kanban\ngroup: status', weekStart: 1 });
    expect(response.ok).toBe(true);
    if (!response.ok) return;
    expect(response.query).toMatchObject({ from: 'notes', view: 'kanban', group: 'status' });
    expect(response.rows.map((row) => [row.title, row.values.status])).toEqual([
      ['Borea', 'closed'],
      ['Atlas', 'open'],
    ]);
    expect(response.rows[1]!.image).toBe('atlas.png');
    expect(response.total).toBe(2);
  });

  it('runs a Logseq query on blocks, through aliases, with the task line to write back', async () => {
    const response = await service.query({ syntax: 'simple', text: '(and (task TODO) [[Alice]])', weekStart: 1 });
    expect(response.ok && response.rows.map((row) => [row.text, row.line, row.lineText, row.date])).toEqual([
      ['Send the plan to [[Ali]]', 4, '- TODO [#A] Send the plan to [[Ali]]', '2026-12-18'],
    ]);
    const refs = await service.query({ syntax: 'simple', text: '[[Atlas]]', weekStart: 1 });
    expect(refs.ok && refs.rows.map((row) => row.title)).toEqual(['Alice']);
    const journal = await service.query({ syntax: 'simple', text: '(between [[2026-12-15]] [[2026-12-15]])', weekStart: 1 });
    expect(journal.ok && journal.rows.map((row) => row.text)).toEqual(['Wrote the brief']);
  });

  it('returns errors as values with line and column', async () => {
    expect(await service.query({ syntax: 'doku', text: 'view: table\nwhere: due ~ today', weekStart: 1 })).toEqual({
      ok: false,
      error: { code: 'unknown-operator', detail: '~', line: 2, column: 12 },
    });
  });

  it('sees a changed note at the next query', async () => {
    const before = await service.query({ syntax: 'doku', text: 'where: status = open', weekStart: 1 });
    expect(before.ok && before.rows.map((row) => row.title)).toEqual(['Atlas']);
    await write('Projects/Borea.md', '---\ntags: [project]\nstatus: open\n---\n');
    await reopen();
    const after = await service.query({ syntax: 'doku', text: 'where: status = open', weekStart: 1 });
    expect(after.ok && after.rows.map((row) => row.title)).toEqual(['Atlas', 'Borea']);
  });

  it('lists notes made of one query as saved views', () => {
    expect(service.views()).toEqual([{ path: 'Views/Open projects.md', title: 'Open projects' }]);
  });

  it('writes a property after a copy in the history, keeping the rest of the note', async () => {
    const { content } = await service.setProperty({ path: 'Projects/Atlas.md', key: 'status', value: 'done', type: 'text' });
    expect(content).toBe('---\ntags: [project]\nstatus: done\ndue: 2026-12-20\nowner: "[[Alice]]"\n---\n# Atlas\n\n![cover](atlas.png)\n');
    expect(await read('Projects/Atlas.md')).toBe(content);
    const history = await fs.readdir(join(root, '.doku', 'history'));
    expect(history.some((name) => name.endsWith('-property'))).toBe(true);
    await service.setProperty({ path: 'Projects/Borea.md', key: 'rating', value: 4, type: 'number' });
    expect(await read('Projects/Borea.md')).toBe('---\ntags: [project]\nstatus: closed\nrating: 4\n---\n');
  });

  it('refuses a value that does not fit its type, and notes outside the index', async () => {
    await expect(service.setProperty({ path: 'Projects/Atlas.md', key: 'due', value: 'soon', type: 'date' })).rejects.toMatchObject({ code: 'invalid-request' });
    await expect(service.setProperty({ path: 'Projects/Atlas.md', key: 'n', value: '4', type: 'number' })).rejects.toMatchObject({ code: 'invalid-request' });
    await expect(service.setProperty({ path: 'Missing.md', key: 'a', value: 'b', type: 'text' })).rejects.toMatchObject({ code: 'not-found' });
  });

  it('moves the date of a task and refuses a stale line', async () => {
    const { content } = await service.setPlanning({ path: 'People/Alice.md', line: 4, text: '- TODO [#A] Send the plan to [[Ali]]', kind: 'SCHEDULED', date: '2026-12-21' });
    expect(content).toBe('---\naliases: [Ali]\n---\n- Met about [[Atlas]] #meeting\n- TODO [#A] Send the plan to [[Ali]]\n  SCHEDULED: <2026-12-21 Mon>\n');
    expect(await read('People/Alice.md')).toBe(content);
    await expect(
      service.setPlanning({ path: 'People/Alice.md', line: 4, text: '- TODO something else', kind: 'SCHEDULED', date: null }),
    ).rejects.toMatchObject({ code: 'stale-content' });
  });
});
