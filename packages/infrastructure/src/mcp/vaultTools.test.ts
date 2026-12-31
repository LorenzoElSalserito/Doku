import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AssistantAccess } from '@doku/schemas';
import { VaultService } from '../vault/VaultService.js';
import { readAssistantAccess } from './access.js';
import { assistantLaunch, ownAppImage } from './launch.js';
import { ToolError } from './protocol.js';
import { VaultTools } from './vaultTools.js';

const symlinks = process.platform !== 'win32';

describe('vault tools for assistants', () => {
  let root: string;
  let outside: string;
  let service: VaultService;
  let tools: VaultTools;

  const write = async (path: string, content: string | Buffer) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content);
  };
  const read = (path: string) => fs.readFile(join(root, path), 'utf-8');
  const call = async (name: string, args: Record<string, unknown> = {}, access: AssistantAccess = 'write') => {
    const tool = tools.list(access).find((item) => item.name === name);
    if (!tool) throw new Error(`no tool ${name}`);
    return tool.run(args);
  };
  const data = async (name: string, args: Record<string, unknown> = {}) => JSON.parse((await call(name, args))[0]!);
  const refusal = (name: string, args: Record<string, unknown> = {}) =>
    call(name, args).then(
      () => 'accepted',
      (error: unknown) => (error instanceof ToolError ? error.message : `unexpected: ${String(error)}`),
    );
  const versions = async (path: string) => {
    const { versions: list } = await service.historyList(path);
    return Promise.all(list.map(async (item) => (await service.historyRead({ path, ref: { source: 'snapshot', id: item.id } })).content));
  };

  beforeEach(async () => {
    root = await fs.realpath(await fs.mkdtemp(join(tmpdir(), 'doku-mcp-')));
    outside = await fs.realpath(await fs.mkdtemp(join(tmpdir(), 'doku-mcp-out-')));
    await write('Projects/Plan.md', '---\ntags: [work]\nstatus: open\n---\n# Plan\n\nThe lighthouse opens in spring. See [[Diary]].\n\n- TODO Call the keeper\n  DEADLINE: <2026-12-20 Sun>\n- TODO Paint the door #home\n');
    await write('Diary.md', '# Diary\n\nNothing about towers.\n');
    await write('journals/2026_12_29.md', '- A quiet day\n');
    await write('.doku/secret.md', '# Hidden lighthouse\n');
    await fs.writeFile(join(outside, 'private.md'), '# Private lighthouse\n');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
    tools = new VaultTools(service, root, () => new Date(2026, 11, 29, 9));
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
    await fs.rm(outside, { recursive: true, force: true });
  });

  it('offers nothing when the vault is not shared, and writing only with its permission', () => {
    const names = (access: AssistantAccess | null) => tools.list(access).map((tool) => tool.name);
    const reading = ['search_notes', 'read_note', 'list_notes', 'run_query', 'list_tasks', 'get_backlinks', 'list_tags', 'read_daily_note'];
    expect(names(null)).toEqual([]);
    expect(names('read')).toEqual(reading);
    expect(names('write')).toEqual([...reading, 'create_note', 'append_to_note', 'set_property', 'set_task_state']);
    for (const tool of tools.list('write')) {
      expect(tool.annotations.readOnlyHint, tool.name).toBe(reading.includes(tool.name));
      expect(tool.annotations.destructiveHint, tool.name).toBe(false);
      expect(tool.inputSchema.additionalProperties).toBe(false);
    }
  });

  it('searches, reads and lists the notes with lines counted from 1', async () => {
    const hits = await data('search_notes', { query: 'lighthouse' });
    expect(hits).toEqual([
      expect.objectContaining({ path: 'Projects/Plan.md', title: 'Plan', matchCount: 1, matches: [expect.objectContaining({ line: 7 })] }),
    ]);
    expect((await call('read_note', { path: 'Diary' }))[0]).toBe('# Diary\n\nNothing about towers.\n');
    expect((await call('read_note', { path: 'Diary.md', startLine: 3 }))[0]).toBe('Nothing about towers.\n');
    expect((await data('list_notes', { folder: 'Projects' })).map((note: { path: string }) => note.path)).toEqual(['Projects/Plan.md']);
    expect((await data('list_notes', { tag: 'work' })).map((note: { path: string }) => note.path)).toEqual(['Projects/Plan.md']);
    expect(await data('get_backlinks', { path: 'Diary.md' })).toEqual([expect.objectContaining({ path: 'Projects/Plan.md', line: 7 })]);
    expect((await data('list_tags')).map((tag: { name: string }) => tag.name).sort()).toEqual(['home', 'work']);
  });

  it('gives a long note in parts that together are the note', async () => {
    const lines = Array.from({ length: 3_000 }, (_, index) => `Line ${index + 1} ${'x'.repeat(80)}`);
    await write('Long.md', lines.join('\n'));
    await service.notifyChanged(['Long.md']);
    const parts: string[] = [];
    let start = 1;
    for (;;) {
      const [body, more] = await call('read_note', { path: 'Long.md', startLine: start });
      parts.push(body!);
      const next = /startLine (\d+)/.exec(more ?? '');
      if (!next) break;
      start = Number(next[1]);
    }
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.join('\n')).toBe(lines.join('\n'));
  });

  it('lists the open tasks, late ones included, and runs both kinds of query', async () => {
    const all = await data('list_tasks');
    expect(all.total).toBe(2);
    const late = await data('list_tasks', { dueBy: '2026-12-29' });
    expect(late.tasks).toEqual([expect.objectContaining({ path: 'Projects/Plan.md', line: 9, lineText: '- TODO Call the keeper', deadline: '2026-12-20' })]);
    // As in the agenda, a task has the tags of its note too.
    await write('Garden.md', '- TODO Water the roses #garden/roses\n');
    await service.notifyChanged(['Garden.md']);
    expect((await data('list_tasks', { tag: '#garden' })).tasks).toEqual([expect.objectContaining({ path: 'Garden.md', line: 1 })]);
    expect((await data('list_tasks', { tag: 'work' })).total).toBe(2);
    await fs.rm(join(root, 'Garden.md'));
    await service.notifyChanged(['Garden.md']);

    const simple = await data('run_query', { query: '(task TODO)' });
    expect(simple.total).toBe(2);
    expect(simple.rows[0]).toMatchObject({ kind: 'block', path: 'Projects/Plan.md', line: 9 });
    expect((await data('run_query', { query: 'from: notes\nwhere:\n  - tags contains "work"\nsort: [title asc]' })).total).toBe(1);
    expect(await refusal('run_query', { query: '(and (task' })).toMatch(/^Query error at line 1, column \d+/);
  });

  it('reads the daily note of a day without ever creating one', async () => {
    expect(await call('read_daily_note')).toEqual(['Path: journals/2026_12_29.md', '- A quiet day\n']);
    expect(await refusal('read_daily_note', { date: '2026-12-30' })).toBe('There is no daily note for 2026-12-30.');
    expect(await refusal('read_daily_note', { date: '2026-02-31' })).toContain('YYYY-MM-DD');
    expect(await fs.readdir(join(root, 'journals'))).toEqual(['2026_12_29.md']);
  });

  it('never reads outside the vault or in the hidden folders', async () => {
    const paths = ['../private.md', '/etc/passwd', join(outside, 'private.md'), 'a/../../private.md', '.doku/secret.md', '..\\private.md'];
    for (const path of paths) {
      const answer = await refusal('read_note', { path });
      expect(answer, path).not.toBe('accepted');
      expect(answer, path).not.toMatch(/unexpected|Private|Hidden/);
      expect(await refusal('create_note', { path, content: 'x' }), path).not.toBe('accepted');
      expect(await refusal('append_to_note', { path, text: 'x' }), path).not.toBe('accepted');
    }
    expect(await data('search_notes', { query: 'Hidden' })).toEqual([]);
    expect(await fs.readFile(join(outside, 'private.md'), 'utf-8')).toBe('# Private lighthouse\n');
  });

  it.skipIf(!symlinks)('does not follow links that lead out of the vault, not even new ones', async () => {
    await fs.symlink(join(outside, 'private.md'), join(root, 'Linked.md'));
    await fs.symlink(outside, join(root, 'folder'));
    await service.notifyChanged(['Linked.md', 'folder', 'folder/private.md']);
    expect(await data('search_notes', { query: 'Private' })).toEqual([]);
    expect((await data('list_notes')).map((note: { path: string }) => note.path)).not.toContain('Linked.md');
    for (const path of ['Linked.md', 'folder/private.md']) {
      expect(await refusal('read_note', { path }), path).not.toBe('accepted');
      expect(await refusal('append_to_note', { path, text: 'x' }), path).not.toBe('accepted');
    }
    expect(await refusal('create_note', { path: 'folder/New.md', content: 'x' })).not.toBe('accepted');
    expect(await fs.readdir(outside)).toEqual(['private.md']);
  });

  it('creates a note once and keeps what it wrote in the history', async () => {
    expect(await data('create_note', { path: 'Ideas/New idea', content: '# New\n' })).toEqual({ path: 'Ideas/New idea.md', created: true });
    expect(await read('Ideas/New idea.md')).toBe('# New\n');
    expect(await versions('Ideas/New idea.md')).toEqual(['# New\n']);
    expect(await refusal('create_note', { path: 'Ideas/New idea.md', content: 'other' })).toBe('A note with that path already exists.');
    expect(await read('Ideas/New idea.md')).toBe('# New\n');
    expect((await data('search_notes', { query: 'New' }))[0].path).toBe('Ideas/New idea.md');
  });

  it('adds text at the end, in the line endings of the note, with the text before and after in the history', async () => {
    await write('Windows.md', '# W\r\n\r\nlast');
    await service.notifyChanged(['Windows.md']);
    await call('append_to_note', { path: 'Windows.md', text: 'one\ntwo' });
    expect(await read('Windows.md')).toBe('# W\r\n\r\nlast\r\none\r\ntwo\r\n');
    expect(await versions('Windows.md')).toEqual(['# W\r\n\r\nlast\r\none\r\ntwo\r\n', '# W\r\n\r\nlast']);
  });

  it('never shortens a very large note nor spoils one that is not UTF-8', async () => {
    const large = `${'word '.repeat(420_000)}\n`;
    await write('Large.md', large);
    await write('Latin.md', Buffer.from([0x23, 0x20, 0xe8, 0x0a]));
    await service.notifyChanged(['Large.md', 'Latin.md']);
    await call('append_to_note', { path: 'Large.md', text: 'end' });
    expect(await read('Large.md')).toBe(`${large}end\n`);
    expect(await refusal('append_to_note', { path: 'Latin.md', text: 'end' })).toBe('The note is not UTF-8 text.');
    expect([...(await fs.readFile(join(root, 'Latin.md')))]).toEqual([0x23, 0x20, 0xe8, 0x0a]);
  });

  it('sets and empties one property, leaving the rest of the note as it was', async () => {
    const before = await read('Projects/Plan.md');
    await call('set_property', { path: 'Projects/Plan.md', key: 'status', value: 'done' });
    expect(await read('Projects/Plan.md')).toBe(before.replace('status: open', 'status: done'));
    await call('set_property', { path: 'Projects/Plan.md', key: 'due', value: '2027-01-10' });
    await call('set_property', { path: 'Projects/Plan.md', key: 'effort', value: 3 });
    expect(await read('Projects/Plan.md')).toMatch(/due: 2027-01-10\neffort: 3\n/);
    await call('set_property', { path: 'Projects/Plan.md', key: 'due', value: null });
    expect(await read('Projects/Plan.md')).toMatch(/due: *\neffort: 3\n/);
    expect((await versions('Projects/Plan.md')).at(-1)).toBe(before);
    expect(await refusal('set_property', { path: 'Projects/Plan.md', key: 'a: b\nc', value: 'x' })).toContain('valid property name');
  });

  it('completes and reopens a task only while its line is the one that was read', async () => {
    const [task] = (await data('list_tasks')).tasks;
    const target = { path: task.path, line: task.line, lineText: task.lineText };
    await call('set_task_state', { ...target, done: true });
    expect(await read('Projects/Plan.md')).toContain('- DONE Call the keeper');
    expect(await refusal('set_task_state', { ...target, done: true })).toContain('changed since it was read');
    await call('set_task_state', { ...target, lineText: '- DONE Call the keeper', done: false });
    expect(await read('Projects/Plan.md')).toContain('- TODO Call the keeper');
  });

  it('keeps the text of the person that a write replaces, also after a hundred writes', async () => {
    await service.historyEnable(true, false, root);
    await write('Diary.md', '# Diary\n\nOpened.\n');
    await service.historyRecord('Diary.md');
    await write('Diary.md', '# Diary\n\nOpened, then typed by the person.\n');
    await call('append_to_note', { path: 'Diary.md', text: 'one' });
    await write('Diary.md', '# Diary\n\nTyped between two writes.\n');
    for (let count = 1; count <= 105; count += 1) await call('append_to_note', { path: 'Diary.md', text: `line ${count}` });
    await call('set_property', { path: 'Diary.md', key: 'mood', value: 'calm' });
    const texts = await versions('Diary.md');
    expect(texts).toContain('# Diary\n\nOpened, then typed by the person.\n');
    expect(texts).toContain('# Diary\n\nTyped between two writes.\n');
    expect(texts[0]).toBe(await read('Diary.md'));
  });

  it('adds to what the note says at that moment, and never over a note that appears meanwhile', async () => {
    const scriptWrite = service.scriptWrite.bind(service);
    let saves = 0;
    // The person saves right after the tool has read the note, twice.
    service.scriptWrite = async (...args) => {
      if (saves < 2) await write('Diary.md', `# Diary\n\nSaved ${(saves += 1)}\n`);
      return scriptWrite(...args);
    };
    await call('append_to_note', { path: 'Diary.md', text: 'added' });
    expect(saves).toBe(2);
    expect(await read('Diary.md')).toBe('# Diary\n\nSaved 2\nadded\n');

    await write('Fresh.md', 'by the person\n');
    await expect(service.scriptWrite('Fresh.md', 'by the assistant\n', null)).rejects.toMatchObject({ code: 'already-exists' });
    await expect(service.scriptWrite('Fresh.md', 'by the assistant\n', 'older\n')).rejects.toMatchObject({ code: 'stale-content' });
    expect(await read('Fresh.md')).toBe('by the person\n');
    await expect(service.scriptWrite('Gone.md', 'by the assistant\n', 'older\n')).rejects.toMatchObject({ code: 'not-found' });
    await expect(fs.stat(join(root, 'Gone.md'))).rejects.toThrow();
  });

  it('does not lose what the person saves while a property or a task is being written', async () => {
    const readFile = fs.readFile.bind(fs);
    const file = join(root, 'Projects/Plan.md');
    let reads = 0;
    // The person saves between the first time the note is read for the change and the write.
    const spy = vi.spyOn(fs, 'readFile').mockImplementation((async (...args: Parameters<typeof fs.readFile>) => {
      const content = await readFile(...args);
      if (args[0] === file && args[1] === 'utf-8' && (reads += 1) === 1) await fs.appendFile(file, 'Saved by the person\n');
      return content;
    }) as typeof fs.readFile);
    try {
      await service.setProperty({ path: 'Projects/Plan.md', key: 'status', value: 'done', type: 'text' });
      expect(await read('Projects/Plan.md')).toMatch(/status: done[\s\S]*Saved by the person\n$/);
      reads = 0;
      await service.setTask({ path: 'Projects/Plan.md', line: 8, text: '- TODO Call the keeper', done: true });
      expect(await read('Projects/Plan.md')).toMatch(/- DONE Call the keeper[\s\S]*Saved by the person\nSaved by the person\n$/);
    } finally {
      spy.mockRestore();
    }
  });

  it('treats the folders of other programs as if they were not there', async () => {
    const paths = ['.git/notes.md', '.claude/agent.md', '.obsidian/a.md', 'node_modules/pkg/readme.md', 'Projects/.doku/x.md', 'Projects/.hidden.md'];
    for (const path of paths) {
      await write(path, '# Kept away\n');
      expect(await refusal('read_note', { path }), path).not.toBe('accepted');
      expect(await refusal('append_to_note', { path, text: 'x' }), path).not.toBe('accepted');
      expect(await read(path), path).toBe('# Kept away\n');
      const created = path.replace(/[^/]+\.md$/, '.new.md');
      expect(await refusal('create_note', { path: created, content: 'x' }), created).not.toBe('accepted');
      await expect(fs.stat(join(root, created)), created).rejects.toThrow();
    }
    expect(await refusal('create_note', { path: '.git/hooks/new.md', content: 'x' })).not.toBe('accepted');
  });

  it('says when a line is too long to give whole', async () => {
    await write('Line.md', `${'y'.repeat(150_000)}\nend\n`);
    await service.notifyChanged(['Line.md']);
    const [body, note] = await call('read_note', { path: 'Line.md' });
    expect(body!.length).toBeLessThan(150_000);
    expect(note).toBe(`Line 1 has 150000 characters: only the first ${body!.length} are here. Lines 1-1 of 3. Continue with startLine 2.`);
  });

  it('says what is wrong with the arguments', async () => {
    for (const value of [['a', { b: 1 }], [['a']], [null]]) {
      expect(await refusal('set_property', { path: 'Diary.md', key: 'tags', value })).toMatch(/^Every item of value must be of type /);
    }
    expect(await read('Diary.md')).toBe('# Diary\n\nNothing about towers.\n');

    expect(await refusal('search_notes')).toBe('Missing argument: query');
    expect(await refusal('search_notes', { query: 3 })).toBe('query must be of type string');
    expect(await refusal('search_notes', { query: 'a', limit: 500 })).toBe('limit must be between 1 and 50');
    expect(await refusal('search_notes', { query: 'a', force: true })).toBe('Unknown argument: force');
    expect(await refusal('read_note', { path: 'Missing.md' })).toContain('no such note');
  });

  it('reads the app’s index without ever writing it', async () => {
    const second = new VaultService({ watch: false, useCache: 'read-only' });
    await (await second.open(root)).ready;
    await write('Later.md', '# Later\n');
    await second.notifyChanged(['Later.md']);
    await second.close();
    await expect(fs.stat(join(root, '.doku', 'index'))).rejects.toThrow();
  });
});

describe('sharing', () => {
  let folder: string;
  beforeEach(async () => {
    folder = await fs.realpath(await fs.mkdtemp(join(tmpdir(), 'doku-mcp-share-')));
  });
  afterEach(() => fs.rm(folder, { recursive: true, force: true }));

  it('shares only the vaults listed in the settings, and nothing when they cannot be read', async () => {
    const vault = join(folder, 'Vault');
    await fs.mkdir(vault);
    const settings = (value: unknown) => fs.writeFile(join(folder, 'settings.json'), typeof value === 'string' ? value : JSON.stringify(value));
    expect(await readAssistantAccess(folder, vault)).toBeNull();
    await settings({ language: 'it' });
    expect(await readAssistantAccess(folder, vault)).toBeNull();
    await settings({ assistants: { vaults: [{ rootPath: vault, access: 'read' }] } });
    expect(await readAssistantAccess(folder, vault)).toBe('read');
    expect(await readAssistantAccess(folder, folder)).toBeNull();
    await settings({ assistants: { vaults: [{ rootPath: vault, access: 'everything' }] } });
    expect(await readAssistantAccess(folder, vault)).toBeNull();
    await settings('{ half');
    expect(await readAssistantAccess(folder, vault)).toBeNull();
  });

  it('does not take the AppImage of another program that started Doku for its own', () => {
    const env = { APPDIR: '/tmp/.mount_ab', APPIMAGE: '/home/p/Doku.AppImage' };
    expect(ownAppImage({ env, execPath: '/tmp/.mount_ab/doku' })).toBe('/home/p/Doku.AppImage');
    expect(ownAppImage({ env, execPath: '/opt/Doku/doku' })).toBeUndefined();
    expect(ownAppImage({ env: {}, execPath: '/opt/Doku/doku' })).toBeUndefined();
  });

  it.skipIf(!symlinks)('finds its own AppImage when the temporary folder is a link', async () => {
    const real = await fs.realpath(folder);
    await fs.mkdir(join(real, 'mount'));
    await fs.symlink(join(real, 'mount'), join(real, 'link'));
    const env = { APPDIR: join(real, 'link'), APPIMAGE: '/home/p/Doku.AppImage' };
    expect(ownAppImage({ env, execPath: join(real, 'mount', 'doku') })).toBe('/home/p/Doku.AppImage');
  });

  it('starts the server from a fixed place, with the AppImage itself when there is one, and updates it', async () => {
    const source = join(folder, 'packaged.cjs');
    await fs.writeFile(source, '// 1\n');
    const options = { source, userDataDir: join(folder, 'data'), dataDir: join(folder, 'documents'), execPath: '/tmp/.mount_x/doku', appImage: '/home/p/Doku.AppImage' };
    const launch = await assistantLaunch(options, '/home/p/Vault');
    const server = join(folder, 'data', 'mcp', 'doku-mcp.cjs');
    expect(launch).toEqual({
      command: '/home/p/Doku.AppImage',
      args: [server, '--vault', '/home/p/Vault', '--no-sandbox'],
      env: { ELECTRON_RUN_AS_NODE: '1', DOKU_DATA_DIR: join(folder, 'documents') },
    });
    await fs.writeFile(source, '// 2\n');
    const installed = await assistantLaunch({ ...options, appImage: undefined }, '/v');
    expect([installed.command, ...installed.args]).toEqual(['/tmp/.mount_x/doku', server, '--vault', '/v']);
    expect(await fs.readFile(server, 'utf-8')).toBe('// 2\n');
    expect(await fs.readdir(join(folder, 'data', 'mcp'))).toEqual(['doku-mcp.cjs']);
  });
});
