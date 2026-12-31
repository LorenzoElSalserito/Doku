import { EventEmitter } from 'node:events';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { IPC_CHANNELS } from './channels.js';
import { SessionLogger } from '../logging/sessionLogger.js';
import { registerSystemChannel } from './systemChannel.js';

const electronMock = vi.hoisted(() => ({
  handlers: new Map<string, (...args: unknown[]) => unknown>(),
  app: null as unknown,
  window: { destroy: vi.fn(), close: vi.fn() },
}));

vi.mock('electron', () => ({
  get app() {
    return electronMock.app;
  },
  BrowserWindow: { getAllWindows: () => [electronMock.window] },
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => electronMock.handlers.set(channel, handler),
    removeHandler: (channel: string) => electronMock.handlers.delete(channel),
  },
  nativeTheme: {},
  shell: {},
}));

let folder = '';
afterEach(() => fs.rm(folder, { recursive: true, force: true }));

it('ends Doku only after its folders are gone, and no page writes in between', async () => {
  folder = await fs.mkdtemp(join(tmpdir(), 'doku-uninstall-'));
  const data = join(folder, 'Doku');
  await fs.mkdir(data);
  await fs.writeFile(join(data, 'settings.json'), '{}');
  const there = () => fs.access(data).then(() => true, () => false);

  const app = new EventEmitter() as EventEmitter & { quit: () => void; exit: () => void };
  const ended = new Promise<boolean>((resolve) => {
    app.exit = () => resolve(there());
    app.quit = () => {
      let stopped = false;
      app.emit('will-quit', { preventDefault: () => (stopped = true) });
      if (!stopped) app.exit();
    };
  });
  electronMock.app = app;
  // Electron asks to quit as soon as the last window is gone.
  electronMock.window.destroy.mockImplementation(() => app.quit());

  registerSystemChannel({ cleanupDirs: [data] } as never);
  await electronMock.handlers.get(IPC_CHANNELS.systemPrepareForUninstall)?.();

  expect(await ended).toBe(false);
  expect(electronMock.window.close).not.toHaveBeenCalled();
});

it('leaves no log behind, whatever is logged while Doku ends', async () => {
  folder = await fs.mkdtemp(join(tmpdir(), 'doku-uninstall-'));
  const data = join(folder, 'Doku');
  const logger = new SessionLogger({ logsDir: join(data, 'logs') });
  logger.info('app:started');
  const app = new EventEmitter() as EventEmitter & { exit: () => void };
  const ended = new Promise<void>((resolve) => (app.exit = resolve));
  electronMock.app = app;
  // The index stops with the windows, and says so a little later.
  electronMock.window.destroy.mockImplementation(() => setTimeout(() => logger.warn('vault:index-process-exited'), 0));

  registerSystemChannel({ cleanupDirs: [data], logger } as never);
  await electronMock.handlers.get(IPC_CHANNELS.systemPrepareForUninstall)?.();
  await ended;
  await new Promise((resolve) => setTimeout(resolve, 20));
  await logger.flush();

  expect(await fs.readdir(folder)).toEqual([]);
});
