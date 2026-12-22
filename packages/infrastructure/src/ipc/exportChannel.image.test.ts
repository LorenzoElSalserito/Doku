import { mkdtemp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IPC_CHANNELS } from './channels.js';
import { registerExportChannel } from './exportChannel.js';

const electronMock = vi.hoisted(() => {
  const handlers = new Map<string, (event: unknown, raw?: unknown) => unknown>();
  return {
    handlers,
    BrowserWindow: { fromWebContents: vi.fn(() => null) },
    dialog: { showSaveDialog: vi.fn() },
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

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('exports:image', () => {
  let dir: string;
  let unregister: () => void;
  const save = (raw: unknown) => electronMock.handlers.get(IPC_CHANNELS.exportsImage)!({ sender: {} }, raw);

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'doku-image-export-'));
    unregister = registerExportChannel({ lualatex: {} as never, weasy: {} as never });
  });

  afterEach(() => {
    unregister();
    vi.clearAllMocks();
  });

  it('writes a PNG from base64 where the user picks, offering a safe name', async () => {
    const target = join(dir, 'Graph.png');
    electronMock.dialog.showSaveDialog.mockResolvedValue({ canceled: false, filePath: target });
    await expect(save({ format: 'png', name: 'Graph: all/notes', data: PNG_BYTES.toString('base64') })).resolves.toEqual({
      outputPath: target,
    });
    expect(await readFile(target)).toEqual(PNG_BYTES);
    const options = electronMock.dialog.showSaveDialog.mock.calls[0]![0] as { defaultPath: string; filters: unknown };
    expect(options.defaultPath).toMatch(/\.png$/);
    expect(options.defaultPath).not.toContain('/');
    expect(options.filters).toEqual([{ name: 'PNG', extensions: ['png'] }]);
  });

  it('writes an SVG as text', async () => {
    const target = join(dir, 'Graph.svg');
    electronMock.dialog.showSaveDialog.mockResolvedValue({ canceled: false, filePath: target });
    await save({ format: 'svg', name: 'Graph', data: '<svg>è</svg>' });
    expect(await readFile(target, 'utf-8')).toBe('<svg>è</svg>');
  });

  it('writes nothing when the dialog is cancelled', async () => {
    electronMock.dialog.showSaveDialog.mockResolvedValue({ canceled: true, filePath: '' });
    await expect(save({ format: 'svg', name: 'Graph', data: '<svg/>' })).resolves.toEqual({ outputPath: null });
  });

  it('rejects a request outside the schema before any dialog', async () => {
    await expect(save({ format: 'gif', name: 'Graph', data: 'x' })).rejects.toThrow();
    await expect(save({ format: 'png', name: '', data: 'x' })).rejects.toThrow();
    expect(electronMock.dialog.showSaveDialog).not.toHaveBeenCalled();
  });
});

describe('exports:pdf on a system the export programs cannot run on', () => {
  afterEach(() => vi.clearAllMocks());

  it('says why before asking where to save, and asks the system once', async () => {
    const exportPdf = vi.fn();
    const runtimeProblem = vi.fn(
      () => 'PDF export needs glibc 2.35 or newer; this system has glibc 2.31.',
    );
    const unregister = registerExportChannel(
      { lualatex: { exportPdf } as never, weasy: { exportPdf } as never },
      undefined,
      { runtimeProblem },
    );
    try {
      const request = { engine: 'lualatex', title: 'Note', content: '# Note' };
      const exportPdfRequest = () =>
        electronMock.handlers.get(IPC_CHANNELS.exportsPdf)!({ sender: {} }, request);
      await expect(exportPdfRequest()).rejects.toThrow('PDF export needs glibc 2.35 or newer');
      await expect(exportPdfRequest()).rejects.toThrow('PDF export needs glibc 2.35 or newer');
      expect(runtimeProblem).toHaveBeenCalledTimes(1);
      expect(electronMock.dialog.showSaveDialog).not.toHaveBeenCalled();
      expect(exportPdf).not.toHaveBeenCalled();
    } finally {
      unregister();
    }
  });
});
