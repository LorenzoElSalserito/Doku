import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IndexStatus } from '@doku/application';
import { IPC_CHANNELS } from './channels.js';
import { registerVaultChannel } from './vaultChannel.js';
import type { VaultHost } from '../vault/vaultHost.js';

const sent = vi.hoisted(() => [] as { channel: string; payload: unknown }[]);
vi.mock('electron', () => ({
  BrowserWindow: {
    getAllWindows: () => [
      { isDestroyed: () => false, webContents: { send: (channel: string, payload: unknown) => sent.push({ channel, payload }) } },
    ],
  },
  ipcMain: { handle: vi.fn(), removeHandler: vi.fn() },
  dialog: {},
  shell: {},
}));

describe('the windows and the index', () => {
  afterEach(() => void (sent.length = 0));

  it('are told to read again, once, when the index is complete', () => {
    let tell: (status: IndexStatus) => void = () => undefined;
    const host = {
      onStatus: (listener: typeof tell) => ((tell = listener), () => undefined),
      onChange: () => () => undefined,
    } as unknown as VaultHost;
    const dispose = registerVaultChannel({} as never, host);
    const say = (...states: string[]) => states.forEach((state) => tell({ state } as IndexStatus));
    const { vaultChanged, indexStatusChanged } = IPC_CHANNELS;

    say('loading-cache', 'indexing', 'indexing');
    expect(sent.map(({ channel }) => channel)).toEqual([indexStatusChanged, indexStatusChanged, indexStatusChanged]);
    sent.length = 0;
    say('ready', 'ready');
    expect(sent.map(({ channel }) => channel)).toEqual([vaultChanged, indexStatusChanged, indexStatusChanged]);
    expect(sent[0]!.payload).toEqual({ added: [], changed: [], removed: [] });
    sent.length = 0;
    say('idle', 'indexing', 'ready');
    expect(sent.filter(({ channel }) => channel === vaultChanged)).toHaveLength(1);
    dispose();
  });
});
