import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { VaultHost } from '../vault/vaultHost.js';
import { IPC_CHANNELS } from './channels.js';

const electronMock = vi.hoisted(() => ({ handlers: new Map<string, (event: unknown, raw: unknown) => unknown>() }));
vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (event: unknown, raw: unknown) => unknown) => electronMock.handlers.set(channel, handler),
    removeHandler: (channel: string) => electronMock.handlers.delete(channel),
  },
}));

const { registerScriptsChannel } = await import('./scriptsChannel.js');

let root: string;
beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'doku-scripts-index-')));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** The status of the index, as the vault host tells it: `ready` comes again at every change of a note. */
it('applies the scripts again at the end of a pass over the vault, not at every change of a note', async () => {
  let state = 'indexing';
  const listeners = new Set<(status: { state: string }) => void>();
  const asked: string[] = [];
  const host = {
    call: async (method: string) => {
      asked.push(method);
      if (method === 'current') return { rootPath: root };
      if (method === 'status') return { state };
      return [];
    },
    onStatus: (listener: (status: { state: string }) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  } as unknown as VaultHost;
  const close = registerScriptsChannel(host, '/unused.cjs');
  const reads = () => asked.filter((method) => method === 'scripts').length;
  const tell = (next: string) => {
    state = next;
    listeners.forEach((listener) => listener({ state }));
  };
  const sender = { isDestroyed: () => false, send: () => undefined, on: () => undefined, once: () => undefined };
  await electronMock.handlers.get(IPC_CHANNELS.scriptsConfigure)!({ sender }, { root, allowed: [], locale: 'en' });
  expect(reads()).toBe(1);

  tell('ready');
  await vi.waitFor(() => expect(reads()).toBe(2));
  tell('ready');
  tell('idle');
  tell('indexing');
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(reads()).toBe(2);
  tell('ready');
  await vi.waitFor(() => expect(reads()).toBe(3));

  await close();
  expect(listeners.size).toBe(0);
});
