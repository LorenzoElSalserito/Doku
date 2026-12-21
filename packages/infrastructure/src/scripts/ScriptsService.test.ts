import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import type { ScriptsState } from '@doku/schemas';
import { VaultError } from '../vault/VaultService.js';
import { scriptHash, ScriptsService, type ScriptUi, type ScriptVault } from './ScriptsService.js';
import { ScriptWorkerClient } from './ScriptWorkerClient.js';
import { bundleScriptWorker } from './workerBundle.testkit.js';

let workerPath = '';
let removeWorker = () => {};
let root = '';

beforeAll(async () => {
  ({ path: workerPath, remove: removeWorker } = await bundleScriptWorker());
  root = realpathSync(mkdtempSync(join(tmpdir(), 'doku-scripts-vault-')));
}, 60_000);

afterAll(() => {
  removeWorker();
  rmSync(root, { recursive: true, force: true });
});

const services: ScriptsService[] = [];
afterEach(async () => {
  await Promise.all(services.splice(0).map((service) => service.dispose()));
});

function setUp(scripts: Record<string, string | null>, options: { confirm?: boolean; prompt?: string | null; promptMs?: number } = {}) {
  const notes = new Map<string, string>([['A.md', '# A']]);
  const events: string[] = [];
  const states: ScriptsState[] = [];
  const asked: string[] = [];
  const vault: ScriptVault = {
    root: async () => root,
    scripts: async () => Object.entries(scripts).map(([file, source]) => ({ file, source, size: source?.length ?? 999_999 })),
    notes: async () => [...notes.keys()].map((path) => ({ path, title: path.replace(/\.md$/, '') })),
    read: async (path) => {
      const text = notes.get(path);
      if (text === undefined) throw new VaultError('not-found');
      return text;
    },
    target: async (path) => {
      const normalized = posix.normalize(path);
      if (normalized.startsWith('.doku/') || normalized.startsWith('..')) throw new VaultError('invalid-request');
      return { path: normalized, exists: notes.has(normalized) };
    },
    write: async (path, content) => {
      if (path.startsWith('.doku/')) throw new VaultError('invalid-request');
      const created = !notes.has(path);
      notes.set(path, content);
      return { created };
    },
    query: async (text) => ({ rows: [text] }),
    render: async (name, vars) => `${name}:${JSON.stringify(vars)}`,
  };
  const ui: ScriptUi = {
    state: (state) => states.push(state),
    notify: (file, text) => events.push(`notify ${file} ${text}`),
    error: (file, error) => events.push(`error ${file} ${error.kind}: ${error.message}`),
    prompt: async (file, label) => {
      asked.push(`prompt ${file} ${label}`);
      if (options.promptMs) await new Promise((resolve) => setTimeout(resolve, options.promptMs));
      return options.prompt ?? null;
    },
    confirmWrite: async (file, path, creates) => {
      asked.push(`write ${file} ${path} ${creates ? 'new' : 'existing'}`);
      return options.confirm ?? false;
    },
  };
  const logged: string[] = [];
  const logger = { info: (event: string) => logged.push(event), warn: (event: string) => logged.push(event) };
  const service = new ScriptsService({ vault, ui, logger, engine: (answer, onStopped) => new ScriptWorkerClient(workerPath, answer, onStopped) });
  services.push(service);
  const allow = (file: string, writes: 'ask' | 'allow' = 'ask') => ({ file, hash: scriptHash(scripts[file] ?? ''), writes });
  return { service, notes, events, states, asked, allow, logged };
}

describe('ScriptsService', () => {
  it('runs only the scripts allowed on this computer with the text they were allowed with', async () => {
    const scripts = {
      'allowed.js': `/** Says hi. */ doku.events.on('vault:opened', (vault) => doku.ui.notify('hi ' + vault.name));`,
      'changed.js': `doku.ui.notify('should not run');`,
      'off.js': `doku.ui.notify('should not run either');`,
      'big.js': null,
    };
    const { service, events, allow } = setUp(scripts);
    const state = await service.configure({
      root,
      allowed: [allow('allowed.js'), { file: 'changed.js', hash: '0'.repeat(64), writes: 'ask' }],
    });
    expect(state.scripts.map((script) => [script.file, script.status, script.description])).toEqual([
      ['allowed.js', 'running', 'Says hi.'],
      ['changed.js', 'changed', ''],
      ['off.js', 'off', ''],
      ['big.js', 'too-large', ''],
    ]);
    // `vault:opened` runs once the window has the state.
    await vi.waitFor(() => expect(events).toEqual([`notify allowed.js hi ${root.split('/').pop()}`]));
    // Configured again for the same vault: no second `vault:opened`.
    await service.configure({ root, allowed: [allow('allowed.js')] });
    expect(events).toHaveLength(1);
  }, 30_000);

  it('runs nothing for a vault other than the one open', async () => {
    const { service, events, allow } = setUp({ 'a.js': `doku.ui.notify('ran');` });
    const state = await service.configure({ root: tmpdir(), allowed: [allow('a.js')] });
    expect(state).toEqual({ root: null, scripts: [], activity: [] });
    expect(events).toEqual([]);
  }, 30_000);

  it('asks before a script writes, and records each write it makes', async () => {
    const source = `doku.commands.register('log', 'Log', () => {
      try { doku.notes.write('Log.md', 'from ' + doku.notes.read('A.md')); doku.ui.notify('written'); }
      catch (error) { doku.ui.notify(error.message); }
    });`;
    const refused = setUp({ 'w.js': source }, { confirm: false });
    await refused.service.configure({ root, allowed: [refused.allow('w.js')] });
    await refused.service.run({ file: 'w.js', command: 'log' });
    expect(refused.asked).toEqual(['write w.js Log.md new']);
    expect(refused.events).toEqual(['notify w.js the write was not allowed']);
    expect(refused.notes.has('Log.md')).toBe(false);
    expect(refused.service.state().activity).toEqual([]);

    const allowed = setUp({ 'w.js': source }, { confirm: true });
    await allowed.service.configure({ root, allowed: [allowed.allow('w.js')] });
    await allowed.service.run({ file: 'w.js', command: 'log' });
    expect(allowed.notes.get('Log.md')).toBe('from # A');
    expect(allowed.service.state().activity).toEqual([{ time: expect.any(Number), file: 'w.js', path: 'Log.md' }]);

    // Told not to ask for this script: it writes straight away, still recorded.
    const trusted = setUp({ 'w.js': source }, { confirm: false });
    await trusted.service.configure({ root, allowed: [trusted.allow('w.js', 'allow')] });
    await trusted.service.run({ file: 'w.js', command: 'log' });
    expect(trusted.asked).toEqual([]);
    expect(trusted.notes.get('Log.md')).toBe('from # A');
    expect(trusted.service.state().activity).toHaveLength(1);
  }, 30_000);

  it('lists the commands scripts register and runs only those', async () => {
    const { service, events, allow } = setUp({
      'c.js': `doku.commands.register('one', 'First command', () => doku.ui.notify('one ran'));`,
    });
    const state = await service.configure({ root, allowed: [allow('c.js')] });
    expect(state.scripts[0]!.commands).toEqual([{ id: 'one', name: 'First command' }]);
    await service.run({ file: 'c.js', command: 'one' });
    await service.run({ file: 'c.js', command: 'other' });
    expect(events).toEqual(['notify c.js one ran']);
  }, 30_000);

  it('shows an error without stopping the script, and stops one out of memory', async () => {
    const { service, events, allow } = setUp({
      'e.js': `doku.events.on('note:saved', (note) => { if (note.path === 'bad.md') throw new Error('cannot handle ' + note.path); doku.ui.notify('saved ' + note.path); });`,
      'm.js': `doku.events.on('note:saved', () => { const kept = []; let text = 'x'; while (true) { text += text; kept.push(text); } });`,
    });
    await service.configure({ root, allowed: [allow('e.js'), allow('m.js')] });
    await service.emit({ event: 'note:saved', payload: { path: 'bad.md', auto: false } });
    await service.emit({ event: 'note:saved', payload: { path: 'good.md', auto: false } });
    expect(events).toEqual([
      'error e.js error: cannot handle bad.md',
      expect.stringMatching(/^error m\.js memory: /),
      'notify e.js saved good.md',
    ]);
    const statuses = Object.fromEntries(service.state().scripts.map((script) => [script.file, script.status]));
    expect(statuses).toEqual({ 'e.js': 'running', 'm.js': 'failed' });
    // A failed script stays stopped when the settings are applied again, until it is allowed anew.
    await service.configure({ root, allowed: [allow('e.js'), allow('m.js')] });
    expect(service.state().scripts.find((script) => script.file === 'm.js')!.status).toBe('failed');
    await service.configure({ root, allowed: [allow('e.js')] });
    expect(service.state().scripts.find((script) => script.file === 'm.js')!.status).toBe('off');
  }, 30_000);

  it('gives a script the vault’s refusals in plain words, never a host path', async () => {
    const { service, events, allow } = setUp(
      {
        'r.js': `doku.commands.register('go', 'Go', () => {
          for (const step of [() => doku.notes.read('Missing.md'), () => doku.notes.write('.doku/x.md', 'x')]) {
            try { step(); } catch (error) { doku.ui.notify(error.message); }
          }
          doku.ui.notify(doku.templates.render('Meeting', { title: 'Weekly' }));
          doku.ui.notify(JSON.stringify(doku.index.query('(task TODO)')));
          doku.ui.notify(String(doku.ui.prompt('Name?')));
        });`,
      },
      { confirm: true, prompt: 'Ada' },
    );
    await service.configure({ root, allowed: [allow('r.js', 'allow')] });
    await service.run({ file: 'r.js', command: 'go' });
    expect(events).toEqual([
      'notify r.js there is no such note',
      'notify r.js that is not a Markdown note Doku can write',
      'notify r.js Meeting:{"title":"Weekly"}',
      'notify r.js {"rows":["(task TODO)"]}',
      'notify r.js Ada',
    ]);
  }, 30_000);

  it('stops every script when the vault closes', async () => {
    const { service, events, allow } = setUp({ 'a.js': `doku.commands.register('x', 'X', () => doku.ui.notify('ran'));` });
    await service.configure({ root, allowed: [allow('a.js')] });
    expect((await service.configure({ root: null, allowed: [] })).scripts).toEqual([]);
    await service.run({ file: 'a.js', command: 'x' });
    expect(events).toEqual([]);
  }, 30_000);
  it('asks a few questions per invocation at most, and none after a no', async () => {
    const { service, events, asked, allow } = setUp(
      {
        'p.js': `doku.commands.register('loop', 'Loop', () => {
          let answer = null;
          for (let i = 0; i < 50 && answer === null; i++) {
            try { answer = doku.ui.prompt('Title?'); } catch (error) { doku.ui.notify(error.message); break; }
          }
          for (let i = 0; i < 3; i++) {
            try { doku.notes.write('W.md', 'x'); } catch (error) { doku.ui.notify(error.message); }
          }
        });`,
      },
      { prompt: null, confirm: false },
    );
    await service.configure({ root, allowed: [allow('p.js')] });
    await service.run({ file: 'p.js', command: 'loop' });
    // Cancelled once: the next question fails at once, the loop ends.
    expect(asked).toEqual(['prompt p.js Title?']);
    expect(events).toEqual([
      'notify p.js the person already said no',
      'notify p.js the person already said no',
      'notify p.js the person already said no',
      'notify p.js the person already said no',
    ]);
    // The next invocation may ask again.
    await service.run({ file: 'p.js', command: 'loop' });
    expect(asked).toHaveLength(2);

    const many = setUp(
      { 'q.js': `doku.commands.register('ask', 'Ask', () => { for (let i = 0; i < 9; i++) { try { doku.ui.prompt('n' + i); } catch (error) { doku.ui.notify(error.message); break; } } });` },
      { prompt: 'yes' },
    );
    await many.service.configure({ root, allowed: [many.allow('q.js')] });
    await many.service.run({ file: 'q.js', command: 'ask' });
    expect(many.asked).toHaveLength(5);
    expect(many.events).toEqual(['notify q.js too many questions']);
  }, 30_000);

  it('gives the person’s time back to the script, and counts the vault’s', async () => {
    const { service, events, allow } = setUp(
      { 't.js': `doku.commands.register('slow', 'Slow', () => { const name = doku.ui.prompt('Name?'); doku.ui.notify('hello ' + name); });` },
      { prompt: 'Ada', promptMs: 2_500 },
    );
    await service.configure({ root, allowed: [allow('t.js')] });
    await service.run({ file: 't.js', command: 'slow' });
    expect(events).toEqual(['notify t.js hello Ada']);
  }, 30_000);

  it('shows a few messages per invocation and keeps the log small', async () => {
    const { service, events, logged, allow } = setUp({
      'n.js': `doku.commands.register('spam', 'Spam', () => { for (let i = 0; i < 1000; i++) { doku.ui.notify('m' + i); console.log('line ' + i); } });`,
    });
    await service.configure({ root, allowed: [allow('n.js')] });
    await service.run({ file: 'n.js', command: 'spam' });
    expect(events).toEqual(['notify n.js m0', 'notify n.js m1', 'notify n.js m2', 'notify n.js m3', 'notify n.js m4']);
    expect(logged.filter((event) => event === 'scripts:console')).toHaveLength(100);
  }, 30_000);

  it('asks about the note as the vault names it', async () => {
    const { service, asked, notes, allow } = setUp(
      { 'w.js': `doku.commands.register('w', 'W', () => doku.notes.write('Scratch/../A.md', 'new text'));` },
      { confirm: true },
    );
    await service.configure({ root, allowed: [allow('w.js')] });
    await service.run({ file: 'w.js', command: 'w' });
    expect(asked).toEqual(['write w.js A.md existing']);
    expect(notes.get('A.md')).toBe('new text');
    expect(service.state().activity).toEqual([{ time: expect.any(Number), file: 'w.js', path: 'A.md' }]);
  }, 30_000);

  it('runs at most 16 scripts at once, and starts a stopped one again when asked', async () => {
    const scripts = Object.fromEntries(Array.from({ length: 18 }, (_, i) => [`s${String(i).padStart(2, '0')}.js`, `// ${i}`]));
    const { service, allow } = setUp({ ...scripts, 'm.js': `doku.commands.register('m', 'M', () => { let t = 'x'; const k = []; for (;;) { t += t; k.push(t); } });` });
    const all = [...Object.keys(scripts), 'm.js'].map((file) => allow(file));
    const state = await service.configure({ root, allowed: all });
    expect(state.scripts.filter((script) => script.status === 'running')).toHaveLength(16);
    expect(state.scripts.filter((script) => script.status === 'off').map((script) => script.file)).toEqual(['s16.js', 's17.js', 'm.js']);

    const one = setUp({ 'm.js': `doku.commands.register('m', 'M', () => { let t = 'x'; const k = []; for (;;) { t += t; k.push(t); } });` });
    await one.service.configure({ root, allowed: [one.allow('m.js')] });
    await one.service.run({ file: 'm.js', command: 'm' });
    expect(one.service.state().scripts[0]!.status).toBe('failed');
    const again = await one.service.configure({ root, allowed: [one.allow('m.js')], retry: ['m.js'] });
    expect(again.scripts[0]).toMatchObject({ status: 'running', error: null });
  }, 60_000);

  it('forgets the writes and states of the last vault when another opens', async () => {
    const other = realpathSync(mkdtempSync(join(tmpdir(), 'doku-scripts-other-')));
    let open = root;
    const { service, allow } = setUp({ 'w.js': `doku.commands.register('w', 'W', () => doku.notes.write('B.md', 'x'));` });
    (service as unknown as { vault: ScriptVault }).vault.root = async () => open;
    await service.configure({ root, allowed: [allow('w.js', 'allow')] });
    await service.run({ file: 'w.js', command: 'w' });
    expect(service.state().activity).toHaveLength(1);
    open = other;
    const next = await service.configure({ root: other, allowed: [] });
    expect(next.activity).toEqual([]);
    rmSync(other, { recursive: true, force: true });
  }, 30_000);
  it('sends the window one update per run, however much the script changes', async () => {
    const { service, states, notes, allow } = setUp({
      'f.js': `doku.commands.register('go', 'Go', () => {
        for (let i = 0; i < 2000; i++) doku.commands.register('x', 'name ' + i, () => {});
        for (let i = 0; i < 20; i++) doku.notes.write('F' + i + '.md', 'x');
      });`,
    });
    await service.configure({ root, allowed: [allow('f.js', 'allow')] });
    const before = states.length;
    await service.run({ file: 'f.js', command: 'go' });
    expect(states.length - before).toBe(1);
    expect(states.at(-1)!.scripts[0]!.commands).toEqual([
      { id: 'go', name: 'Go' },
      { id: 'x', name: 'name 1999' },
    ]);
    expect(states.at(-1)!.activity).toHaveLength(20);
    expect(notes.get('F19.md')).toBe('x');
  }, 30_000);
});
