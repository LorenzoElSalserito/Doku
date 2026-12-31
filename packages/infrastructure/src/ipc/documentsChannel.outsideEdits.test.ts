import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type DocumentOperationResult, type Settings, type SettingsPatch } from '@doku/schemas';
import type { SettingsRepository } from '../settings/settingsRepository.js';
import { VaultService } from '../vault/VaultService.js';
import { dispatchVaultRequest, keepNoteVersion, type VaultHost } from '../vault/vaultHost.js';
import { IPC_CHANNELS } from './channels.js';
import { registerDocumentsChannel } from './documentsChannel.js';

const electronMock = vi.hoisted(() => {
  const handlers = new Map<string, (event: unknown, raw?: unknown) => unknown>();
  return {
    handlers,
    dialog: { showOpenDialog: vi.fn(), showSaveDialog: vi.fn() },
    ipcMain: {
      handle: (channel: string, handler: (event: unknown, raw?: unknown) => unknown) => void handlers.set(channel, handler),
      removeHandler: (channel: string) => void handlers.delete(channel),
    },
  };
});

vi.mock('electron', () => ({
  BrowserWindow: { fromWebContents: () => undefined },
  dialog: electronMock.dialog,
  ipcMain: electronMock.ipcMain,
}));

const BASE = '# Plan\n\nFirst line\nSecond line\n';

describe('documents channel: a file that something else changes while it is open', () => {
  let root: string;
  let note: string;
  let service: VaultService;
  let cleanup: () => void;

  const invoke = (channel: string, input: unknown) =>
    electronMock.handlers.get(channel)!({ sender: 'window' }, input) as Promise<DocumentOperationResult>;
  const save = (content: string, base: string | undefined, mode: 'save' | 'autosave' | 'saveAs' = 'autosave', path = note) =>
    invoke(IPC_CHANNELS.documentsSave, { id: path, kind: 'file', path, title: 'Plan', content, mode, base });
  const versions = async (path: string) => {
    const { versions: list } = await service.historyList(path);
    return Promise.all(list.map(async ({ id }) => (await service.historyRead({ path, ref: { source: 'snapshot', id } })).content));
  };

  beforeEach(async () => {
    root = await fs.realpath(await fs.mkdtemp(join(tmpdir(), 'doku-outside-edits-')));
    note = join(root, 'vault', 'Plan.md');
    await fs.mkdir(join(root, 'vault'));
    await fs.writeFile(note, BASE);
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(join(root, 'vault'))).ready;
    const host = { call: (method: never, ...args: unknown[]) => dispatchVaultRequest(service, method, args) } as unknown as VaultHost;
    let settings: Settings = DEFAULT_SETTINGS;
    const repo = {
      read: async () => settings,
      update: async (patch: SettingsPatch) => (settings = { ...settings, ...patch }),
    };
    cleanup = registerDocumentsChannel(repo as unknown as SettingsRepository, {
      userDataDir: join(root, 'user'),
      keepVersion: (path) => keepNoteVersion(host, path),
    });
  });

  afterEach(async () => {
    cleanup();
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it.each(['save', 'autosave'] as const)('joins them on %s when the lines differ', async (mode) => {
    const opened = await invoke(IPC_CHANNELS.documentsOpenDocumentAtPath, note);
    expect(opened.document.savedContent).toBe(BASE);
    await fs.appendFile(note, 'Added by an assistant\n');
    const saved = await save(BASE.replace('First', 'My first'), opened.document.savedContent, mode);
    const both = '# Plan\n\nMy first line\nSecond line\nAdded by an assistant\n';
    expect(await fs.readFile(note, 'utf-8')).toBe(both);
    expect(saved).toMatchObject({ outsideEdit: 'merged', document: { content: both, savedContent: both } });
    // From there on, an ordinary save.
    expect((await save(`${both}more\n`, saved.document.savedContent, mode)).outsideEdit).toBeUndefined();
    expect(await fs.readFile(note, 'utf-8')).toBe(`${both}more\n`);
  });

  it('writes the text of the person when the lines are the same, with the other one in the history', async () => {
    await fs.writeFile(note, BASE.replace('First', 'Their first'));
    const mine = BASE.replace('First', 'My first');
    expect((await save(mine, BASE)).outsideEdit).toBe('kept');
    expect(await fs.readFile(note, 'utf-8')).toBe(mine);
    expect(await versions('Plan.md')).toContain(BASE.replace('First', 'Their first'));
  });

  it('says so when the other text could not be kept', async () => {
    const loose = join(root, 'Loose.md');
    await fs.writeFile(loose, 'theirs\n');
    expect((await save('mine\n', 'base\n', 'autosave', loose)).outsideEdit).toBe('replaced');
    expect(await fs.readFile(loose, 'utf-8')).toBe('mine\n');
  });

  it('never joins the lines of a canvas, which are not text', async () => {
    const canvas = join(root, 'vault', 'Board.canvas');
    await fs.writeFile(canvas, '{\n  "nodes": [],\n  "edges": [],\n  "a": 1\n}\n');
    const mine = '{\n  "nodes": [],\n  "edges": []\n}\n';
    const saved = await save(mine, '{\n  "nodes": [\n  ],\n  "edges": []\n}\n', 'autosave', canvas);
    expect(saved.outsideEdit).toBe('replaced');
    expect(await fs.readFile(canvas, 'utf-8')).toBe(mine);
  });

  describe('a canvas left halfway by another program', () => {
    const theirs = '{"nodes":[{"id":"a","type":"text","text":"theirs","x":0,"y":0,"width":260,"height":140}],"edges":[]}';
    const half = theirs.slice(0, 40);
    const mine = theirs.replace('theirs', 'mine');
    const inVault = (name: string) => join(root, 'vault', name);

    it('is copied beside it before the text of the person is written', async () => {
      await fs.writeFile(inVault('Board.canvas'), half);
      expect((await save(mine, half, 'autosave', inVault('Board.canvas'))).outsideEdit).toBeUndefined();
      expect(await fs.readFile(inVault('Board.canvas'), 'utf-8')).toBe(mine);
      expect(await fs.readFile(inVault('Board.canvas.bak'), 'utf-8')).toBe(half);
      // From there on, an ordinary save.
      await save(theirs, mine, 'autosave', inVault('Board.canvas'));
      expect((await fs.readdir(join(root, 'vault'))).filter((name) => name.endsWith('.bak'))).toEqual(['Board.canvas.bak']);
    });

    it('gets the time to be finished, and then counts as any other version', async () => {
      await fs.writeFile(inVault('Board.canvas'), half);
      const saving = save(mine, half, 'autosave', inVault('Board.canvas'));
      await new Promise((resolve) => setTimeout(resolve, 80));
      await fs.writeFile(inVault('Board.canvas'), theirs);
      expect((await saving).outsideEdit).toBe('replaced');
      await expect(fs.access(inVault('Board.canvas.bak'))).rejects.toThrow();
    });

    it('is written over with a word about it when no copy can be made, and without when it is gone', async () => {
      const loose = join(root, 'Loose.canvas');
      await fs.writeFile(loose, half);
      expect((await save(mine, half, 'autosave', loose)).outsideEdit).toBe('replaced');
      expect((await save(mine, half, 'autosave', inVault('Gone.canvas'))).outsideEdit).toBeUndefined();
      expect(await fs.readFile(inVault('Gone.canvas'), 'utf-8')).toBe(mine);
    });
  });

  it.each([4_000, 400_000])('loses nothing of a note of %i characters when two saves overlap', async (length) => {
    const long = `# Plan\n\n${'A line of the note.\n'.repeat(length / 20)}`;
    await fs.writeFile(note, long);
    for (let round = 1; round <= 10; round += 1) {
      const base = await fs.readFile(note, 'utf-8');
      const [first, second] = await Promise.all([save(`${base}${round} typed\n`, base), save(`${base}${round} typed more\n`, base, 'save')]);
      expect(first.outsideEdit).toBeUndefined();
      expect(second.document.content.startsWith(long)).toBe(true);
      expect(await fs.readFile(note, 'utf-8')).toBe(second.document.content);
      await fs.writeFile(note, long);
    }
  });

  it('waits for the end of what another program is writing', async () => {
    const theirs = `${BASE}Added by an assistant\n`;
    await fs.writeFile(note, theirs.slice(0, 12));
    const saving = save(BASE.replace('First', 'My first'), BASE);
    await new Promise((resolve) => setTimeout(resolve, 20));
    await fs.writeFile(note, theirs);
    expect(await saving).toMatchObject({ outsideEdit: 'merged', document: { content: theirs.replace('First', 'My first') } });
  });

  it('takes no deletion from a text that is only cut short', async () => {
    const cut = BASE.slice(0, BASE.indexOf('Second'));
    const mine = BASE.replace('First', 'My first');
    await fs.writeFile(note, cut);
    expect(await save(mine, BASE)).toMatchObject({ outsideEdit: 'kept', document: { content: mine } });
    expect(await versions('Plan.md')).toContain(cut);
  });

  it('takes no deletion from a file that something else emptied', async () => {
    await fs.writeFile(note, '');
    expect(await save(`${BASE}typed\n`, BASE)).toMatchObject({ document: { content: `${BASE}typed\n` } });
    expect(await fs.readFile(note, 'utf-8')).toBe(`${BASE}typed\n`);
  });

  it('writes the text as it is when the file is gone, unchanged, or another one is chosen', async () => {
    await fs.rm(note);
    expect((await save('again\n', BASE)).outsideEdit).toBeUndefined();
    expect((await save('again and again\n', 'again\n')).outsideEdit).toBeUndefined();
    const other = join(root, 'vault', 'Other.md');
    await fs.writeFile(other, 'other\n');
    electronMock.dialog.showSaveDialog.mockResolvedValue({ canceled: false, filePath: other });
    expect((await save('mine\n', 'again and again\n', 'saveAs')).outsideEdit).toBeUndefined();
    expect(await fs.readFile(other, 'utf-8')).toBe('mine\n');
  });
});
