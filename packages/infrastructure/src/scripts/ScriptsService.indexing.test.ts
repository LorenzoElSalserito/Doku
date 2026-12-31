import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { scriptHash, ScriptsService, type ScriptUi, type ScriptVault } from './ScriptsService.js';
import { ScriptWorkerClient } from './ScriptWorkerClient.js';
import { bundleScriptWorker } from './workerBundle.testkit.js';

// Lists the notes as soon as it starts, like a script that prepares its commands from them.
const SOURCE = `const first = doku.vault.list().length;
const count = () => first + ' then ' + doku.vault.list().length + ' notes, ' + doku.index.query('x').rows.length + ' found';
doku.events.on('vault:opened', () => doku.ui.notify('opened: ' + count()));
doku.commands.register('write', 'Write', () => {
  try { doku.notes.write('New.md', 'text'); doku.ui.notify('written'); } catch (error) { doku.ui.notify(error.message); }
});`;

describe('a script while the vault is being indexed', () => {
  let workerPath = '';
  let removeWorker = () => {};
  let root = '';

  beforeAll(async () => {
    ({ path: workerPath, remove: removeWorker } = await bundleScriptWorker());
    root = realpathSync(mkdtempSync(join(tmpdir(), 'doku-scripts-indexing-')));
  }, 60_000);

  afterAll(() => {
    removeWorker();
    rmSync(root, { recursive: true, force: true });
  });

  function start() {
    const told: string[] = [];
    const written: string[] = [];
    const now = { root: root as string | null, indexed: false };
    const listeners = new Set<() => void>();
    let onStatus = () => {};
    const all = ['A.md', 'B.md', 'C.md'];
    const vault = {
      root: async () => now.root,
      scripts: async () => [{ file: 'count.js', source: SOURCE, size: SOURCE.length }],
      indexed: async () => {
        const { indexed } = now;
        onStatus();
        return indexed;
      },
      onIndexed: (listener: () => void) => {
        listeners.add(listener);
        return () => void listeners.delete(listener);
      },
      notes: async () => (now.indexed ? all : all.slice(0, 1)).map((path) => ({ path, title: path })),
      query: async () => ({ rows: now.indexed ? all : [] }),
      target: async (path: string) => ({ path, exists: false }),
      write: async (path: string) => void written.push(path),
    } as unknown as ScriptVault;
    const ui = {
      state: () => undefined,
      notify: (_file: string, text: string) => told.push(text),
      error: (_file: string, error: { kind: string }) => told.push(error.kind),
    } as unknown as ScriptUi;
    const service = new ScriptsService({ vault, ui, engine: (answer, onStopped) => new ScriptWorkerClient(workerPath, answer, onStopped) });
    const allowed = [{ file: 'count.js', hash: scriptHash(SOURCE), writes: 'allow' as const }];
    const finish = () => {
      now.indexed = true;
      listeners.forEach((listener) => listener());
    };
    return { service, told, written, now, listeners, finish, atStatus: (run: () => void) => (onStatus = run), open: () => service.configure({ root, allowed }) };
  }

  const WHOLE = 'opened: 3 then 3 notes, 3 found';

  it('starts, and hears `vault:opened` once, when the vault is fully indexed', async () => {
    const { service, told, finish, open } = start();
    try {
      await open();
      expect((await open()).scripts[0]).toMatchObject({ status: 'waiting', commands: [] });
      expect(told).toEqual([]);
      finish();
      await vi.waitFor(() => expect(told).toEqual([WHOLE]));
      expect((await open()).scripts[0]).toMatchObject({ status: 'running', commands: [{ id: 'write' }] });
      expect(told).toEqual([WHOLE]);
    } finally {
      await service.dispose();
    }
  }, 30_000);

  it('starts also when the same vault is closed and opened again meanwhile', async () => {
    const { service, told, now, finish, open } = start();
    try {
      await open();
      now.root = null;
      finish();
      await vi.waitFor(() => expect(service.state().root).toBeNull());
      Object.assign(now, { root, indexed: false });
      finish();
      await vi.waitFor(() => expect(told).toEqual([WHOLE]));
    } finally {
      await service.dispose();
    }
  }, 30_000);

  it('does not start for a vault closed before it was indexed, nor after the service ended', async () => {
    const { service, told, now, listeners, finish, open } = start();
    await open();
    now.root = join(root, 'another');
    finish();
    await service.configure({ root: null, allowed: [] });
    expect(told).toEqual([]);
    await service.dispose();
    expect(listeners.size).toBe(0);
  }, 30_000);

  // The status is asked before a script starts, at each of its lists and queries, and around the event.
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9])('starts, and hears `vault:opened` once, when the same vault is opened again at look %i', async (nth) => {
    const { service, told, now, finish, atStatus, open } = start();
    try {
      let looks = 0;
      now.indexed = true;
      atStatus(() => {
        looks += 1;
        // Opened again: this look still sees the old index, the next one an index being built, the one after a complete one.
        if (looks === nth) now.indexed = false;
        else if (looks === nth + 1) finish();
      });
      await open();
      await vi.waitFor(() => expect(told).toEqual([WHOLE]));
      expect((await open()).scripts[0]).toMatchObject({ status: 'running', error: null, commands: [{ id: 'write' }] });
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(told).toEqual([WHOLE]);
    } finally {
      await service.dispose();
    }
  }, 30_000);

  it('writes nothing in the vault opened after its own', async () => {
    const { service, told, written, now, finish, open } = start();
    try {
      await open();
      finish();
      await vi.waitFor(() => expect(told).toEqual([WHOLE]));
      await service.run({ file: 'count.js', command: 'write' });
      now.root = join(root, 'another');
      await service.run({ file: 'count.js', command: 'write' });
      expect(told.slice(1)).toEqual(['written', 'another vault is open']);
      expect(written).toEqual(['New.md']);
    } finally {
      await service.dispose();
    }
  }, 30_000);
});
