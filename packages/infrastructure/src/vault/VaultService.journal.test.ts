import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultService } from './VaultService.js';

/** Daily notes, open tasks and task completion (PRD V2.7, V2.8.3; PLAN K6). */
describe('VaultService journal and tasks', () => {
  let root: string;
  let service: VaultService;

  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };
  const read = (path: string) => fs.readFile(join(root, path), 'utf-8');

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-journal-'));
    await write('journals/2026-12-16.md', '- TODO [#A] Call Acme #work\n  DEADLINE: <2026-12-18 Fri>\n- DONE Old\n');
    await write('journals/2026_12_10.md', '- Logseq name\n');
    await write('Project.md', '---\ntags: [plan]\n---\n- [ ] Draft\r\n- LATER Review\r\n  SCHEDULED: <2026-12-20 Sun>\r\n');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('lists open tasks with dates, priority and the tags of block and note', () => {
    const tasks = service.tasks().sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : a.line - b.line));
    expect(tasks).toEqual([
      expect.objectContaining({ path: 'Project.md', line: 3, lineText: '- [ ] Draft', text: 'Draft', marker: 'TODO', tags: ['plan'] }),
      expect.objectContaining({ path: 'Project.md', line: 4, marker: 'LATER', scheduled: '2026-12-20', deadline: null }),
      expect.objectContaining({
        path: 'journals/2026-12-16.md',
        title: '2026-12-16',
        text: 'Call Acme #work',
        priority: 'A',
        deadline: '2026-12-18',
        tags: ['work'],
      }),
    ]);
  });

  it('lists daily notes newest first, Logseq names included', async () => {
    expect(await service.journals()).toEqual([
      { date: '2026-12-16', path: 'journals/2026-12-16.md' },
      { date: '2026-12-10', path: 'journals/2026_12_10.md' },
    ]);
  });

  it('opens an existing journal under any recognised name', async () => {
    const result = await service.openJournal('2026-12-10');
    expect(result).toEqual({ path: join(root, 'journals', '2026_12_10.md'), created: false });
  });

  it('creates a journal from the template, with the vault format', async () => {
    await write('templates/Journal.md', '- Gratitude\n- Plan\n');
    await write('.doku/config.json', '{"journal":{"format":"yyyy_MM_dd"}}');
    const result = await service.openJournal('2026-12-17');
    expect(result).toEqual({ path: join(root, 'journals', '2026_12_17.md'), created: true });
    expect(await read('journals/2026_12_17.md')).toBe('- Gratitude\n- Plan\n');
    expect((await service.journals()).map((entry) => entry.date)).toContain('2026-12-17');
    await expect(service.openJournal('2026-02-30')).rejects.toMatchObject({ code: 'invalid-request' });
  });

  it('marks a task done in the file, keeping line endings', async () => {
    const result = await service.setTask({ path: 'Project.md', line: 4, text: '- LATER Review', done: true });
    expect(result.content).toBe('---\ntags: [plan]\n---\n- [ ] Draft\r\n- DONE Review\r\n  SCHEDULED: <2026-12-20 Sun>\r\n');
    expect(await read('Project.md')).toBe(result.content);
    expect(service.tasks().map((task) => task.text)).not.toContain('Review');
  });

  it('reopens with the vault workflow and refuses a stale line', async () => {
    await write('.doku/config.json', '{"tasks":{"workflow":"now"}}');
    await service.setTask({ path: 'journals/2026-12-16.md', line: 2, text: '- DONE Old', done: false });
    expect(await read('journals/2026-12-16.md')).toContain('- LATER Old');
    await expect(
      service.setTask({ path: 'Project.md', line: 3, text: '- [ ] Something else', done: true }),
    ).rejects.toMatchObject({ code: 'stale-content' });
    await expect(
      service.setTask({ path: 'Project.md', line: 1, text: 'tags: [plan]', done: true }),
    ).rejects.toMatchObject({ code: 'invalid-request' });
  });

  it('completes the first task of a note with a byte-order mark, and of old Mac line endings', async () => {
    await write('Bom.md', '\uFEFF- TODO First\n- TODO Second\n');
    await write('Mac.md', '- Intro\r- TODO Mac task\r');
    await service.close();
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
    const bom = service.tasks().find((task) => task.path === 'Bom.md' && task.line === 0);
    expect(bom?.lineText).toBe('- TODO First');
    await service.setTask({ path: 'Bom.md', line: 0, text: bom!.lineText, done: true });
    expect(await read('Bom.md')).toBe('\uFEFF- DONE First\n- TODO Second\n');
    const mac = service.tasks().find((task) => task.path === 'Mac.md');
    await service.setTask({ path: 'Mac.md', line: mac!.line, text: mac!.lineText, done: true });
    expect(await read('Mac.md')).toBe('- Intro\r- DONE Mac task\r');
  });

  it('reads a whole note for the journal view', async () => {
    expect(await service.read('journals/2026_12_10.md')).toEqual({
      path: 'journals/2026_12_10.md',
      title: '2026_12_10',
      content: '- Logseq name\n',
    });
    await expect(service.read('Missing.md')).rejects.toMatchObject({ code: 'not-found' });
  });

  it('reads the journal format and task workflow from the config', async () => {
    expect(await service.config()).toEqual({ defaultMode: null, journalFormat: 'yyyy-MM-dd', taskWorkflow: 'todo' });
    await write('.doku/config.json', '{"defaultMode":"outline","journal":{"format":"dd.MM.yyyy"},"tasks":{"workflow":"now"}}');
    expect(await service.config()).toEqual({ defaultMode: 'outline', journalFormat: 'dd.MM.yyyy', taskWorkflow: 'now' });
  });
});
