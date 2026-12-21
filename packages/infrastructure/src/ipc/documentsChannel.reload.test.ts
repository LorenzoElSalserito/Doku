import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type Settings, type SettingsPatch } from '@doku/schemas';
import { IPC_CHANNELS } from './channels.js';
import { registerDocumentsChannel } from './documentsChannel.js';
import type { SettingsRepository } from '../settings/settingsRepository.js';

const electronMock = vi.hoisted(() => {
  const handlers = new Map<string, (event: unknown, raw?: unknown) => unknown>();
  return {
    handlers,
    BrowserWindow: { fromWebContents: vi.fn(() => undefined) },
    dialog: { showOpenDialog: vi.fn(), showSaveDialog: vi.fn() },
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

vi.mock('electron', () => ({
  BrowserWindow: electronMock.BrowserWindow,
  dialog: electronMock.dialog,
  ipcMain: electronMock.ipcMain,
}));

type Opened = { document: { content: string; lastSavedAt: string | null } };

function invoke<T>(channel: string, input: unknown): Promise<T> {
  const handler = electronMock.handlers.get(channel);
  if (!handler) throw new Error(`${channel} was not registered`);
  return handler({ sender: 'sender-web-contents' }, input) as Promise<T>;
}

describe('documents channel: a file changed after Doku saved it', () => {
  let root: string;
  let cleanup: (() => void) | null = null;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-documents-reload-'));
    let settings: Settings = DEFAULT_SETTINGS;
    const repo = {
      read: vi.fn(async () => settings),
      update: vi.fn(async (patch: SettingsPatch) => {
        settings = { ...settings, ...patch };
        return settings;
      }),
    };
    cleanup = registerDocumentsChannel(repo as unknown as SettingsRepository, { userDataDir: join(root, 'user') });
  });

  afterEach(async () => {
    cleanup?.();
    cleanup = null;
    electronMock.handlers.clear();
    await fs.rm(root, { recursive: true, force: true });
  });

  it.each(['save', 'autosave'] as const)('opens what is on disk, not the text of the last %s', async (mode) => {
    const note = join(root, 'Note.md');
    await fs.writeFile(note, '# Note\n', 'utf-8');
    const saved = await invoke<Opened>(IPC_CHANNELS.documentsSave, {
      id: note,
      kind: 'file',
      path: note,
      title: 'Note',
      content: '# Note\n\nEdited in Doku.\n',
      mode,
    });

    // Reopened unchanged: the text and the time of that save.
    const same = await invoke<Opened>(IPC_CHANNELS.documentsOpenDocumentAtPath, note);
    expect(same.document.content).toBe('# Note\n\nEdited in Doku.\n');
    expect(same.document.lastSavedAt).toBe(saved.document.lastSavedAt);

    // Rewritten elsewhere (a restored version, a link rename, another editor).
    await fs.writeFile(note, '# Note\n', 'utf-8');
    const reopened = await invoke<Opened>(IPC_CHANNELS.documentsOpenDocumentAtPath, note);
    expect(reopened.document.content).toBe('# Note\n');
  });
});
