import { EventEmitter } from 'node:events';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { IPC_CHANNELS } from './channels.js';
import { registerScriptsChannel } from './scriptsChannel.js';
import { scriptHash } from '../scripts/ScriptsService.js';
import { bundleScriptWorker } from '../scripts/workerBundle.testkit.js';
import type { VaultHost } from '../vault/vaultHost.js';

const electronMock = vi.hoisted(() => {
  const handlers = new Map<string, (event: unknown, raw?: unknown) => unknown>();
  return {
    handlers,
    ipcMain: {
      handle: vi.fn((channel: string, handler: (event: unknown, raw?: unknown) => unknown) => {
        handlers.set(channel, handler);
      }),
      removeHandler: vi.fn((channel: string) => {
        handlers.delete(channel);
      }),
    },
  };
});

vi.mock('electron', () => ({ ipcMain: electronMock.ipcMain }));

/** A window: what it was sent, and the events Electron would raise on it. */
class FakeWindow extends EventEmitter {
  sent: { kind: string; id?: number; text?: string }[] = [];
  destroyed = false;
  send(_channel: string, message: { kind: string; id?: number; text?: string }) {
    this.sent.push(message);
  }
  isDestroyed() {
    return this.destroyed;
  }
}

const SCRIPT = `doku.commands.register('ask', 'Ask', () => { doku.ui.notify('said ' + doku.ui.prompt('Name?')); });`;

let workerPath = '';
let removeWorker = () => {};
beforeAll(async () => {
  ({ path: workerPath, remove: removeWorker } = await bundleScriptWorker());
}, 60_000);
afterAll(() => removeWorker());

/** What scripts can reach of the open window and its vault, through the channel. */
describe('scripts channel: questions nobody will answer', () => {
  let root: string;
  let close: (() => Promise<void>) | null = null;
  const allowed = [{ file: 'ask.js', hash: scriptHash(SCRIPT), writes: 'ask' as const }];

  const call = (window: FakeWindow, channel: string, raw: unknown) => {
    const handler = electronMock.handlers.get(channel);
    if (!handler) throw new Error(`${channel} was not registered`);
    return handler({ sender: window }, raw) as Promise<unknown>;
  };
  const configure = (window: FakeWindow, request: Record<string, unknown> = {}) =>
    call(window, IPC_CHANNELS.scriptsConfigure, { root, allowed, locale: 'en', ...request });
  /** Runs the command, and waits for its question. */
  const asked = async (window: FakeWindow) => {
    const before = window.sent.filter((message) => message.kind === 'prompt').length;
    await call(window, IPC_CHANNELS.scriptsRun, { file: 'ask.js', command: 'ask' });
    await vi.waitFor(() => expect(window.sent.filter((message) => message.kind === 'prompt')).toHaveLength(before + 1));
  };
  const notices = (window: FakeWindow) => window.sent.filter((message) => message.kind === 'notify').map((message) => message.text);

  beforeEach(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), 'doku-scripts-channel-')));
    const host = {
      call: async (method: string) => {
        if (method === 'current') return { rootPath: root };
        if (method === 'scripts') return [{ file: 'ask.js', source: SCRIPT, size: SCRIPT.length }];
        throw new Error(`unexpected ${method}`);
      },
    } as unknown as VaultHost;
    close = registerScriptsChannel(host, workerPath);
  });

  afterEach(async () => {
    await close?.();
    rmSync(root, { recursive: true, force: true });
  });

  it('answers no when what may run changes, not when the same request comes again', async () => {
    const window = new FakeWindow();
    await configure(window);
    await asked(window);
    // The same consents again (a page reading the state): the question stays open, the request waits its turn.
    const same = configure(window);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(notices(window)).toEqual([]);
    // The script is turned off: its question ends with no, and the change goes through.
    await configure(window, { allowed: [] });
    await vi.waitFor(() => expect(notices(window)).toEqual(['said null']));
    await same;
  }, 30_000);

  it('answers no when the window reloads, crashes or closes, and after a reload for what was asked in between', async () => {
    const window = new FakeWindow();
    await configure(window);
    await asked(window);
    window.emit('render-process-gone');
    await vi.waitFor(() => expect(notices(window)).toEqual(['said null']));

    await asked(window);
    window.emit('did-start-loading');
    await vi.waitFor(() => expect(notices(window)).toHaveLength(2));
    // Asked while the new page was loading: its first configuration ends it, though the request is the same.
    await asked(window);
    await configure(window);
    await vi.waitFor(() => expect(notices(window)).toHaveLength(3));

    await asked(window);
    window.destroyed = true;
    window.emit('destroyed');
    // A closed window is sent nothing more; the question still ended.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(notices(window)).toHaveLength(3);
    const next = new FakeWindow();
    await configure(next);
    await asked(next);
  }, 30_000);

  it('takes answers, runs and events only from the window that configured the scripts', async () => {
    const window = new FakeWindow();
    const other = new FakeWindow();
    await configure(window);
    await call(other, IPC_CHANNELS.scriptsRun, { file: 'ask.js', command: 'ask' });
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(window.sent.some((message) => message.kind === 'prompt')).toBe(false);

    await asked(window);
    const question = window.sent.find((message) => message.kind === 'prompt')!;
    await call(other, IPC_CHANNELS.scriptsAnswer, { id: question.id, value: 'Mallory' });
    await call(window, IPC_CHANNELS.scriptsAnswer, { id: question.id, value: 'Ada' });
    await vi.waitFor(() => expect(notices(window)).toEqual(['said Ada']));
  }, 30_000);
});
