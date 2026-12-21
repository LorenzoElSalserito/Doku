import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent, type OpenDialogOptions } from 'electron';
import {
  ImportPickSourceRequestSchema,
  ImportRequestSchema,
  ImportRunRequestSchema,
  type ImportErrorId,
  type ImportResult,
} from '@doku/schemas';
import { IPC_CHANNELS } from './channels.js';
import type { SessionLogger } from '../logging/sessionLogger.js';
import { ImportError, ImportService } from '../import/ImportService.js';
import { PickedPaths } from './pickedPaths.js';

/**
 * The window's side of imports (PRD V2.19): system dialogs for the source and the destination,
 * a preview of the report, the import itself with its progress. One import at a time; the
 * answers are results, not thrown errors, so the window gets a code it can word.
 */
export function registerImportChannel(options: { tempDir: string; logger?: SessionLogger }): () => void {
  const service = new ImportService({ tempDir: options.tempDir });
  // Parts left by an import the app could not finish (a crash, a kill): one import runs at a time, none is running yet.
  void clearScratch(options.tempDir);
  const logger = options.logger;
  let busy = false;
  const picked = new PickedPaths<'source' | 'destination'>();

  const pick = async (event: IpcMainInvokeEvent, dialogOptions: OpenDialogOptions): Promise<string | null> => {
    const owner = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    const result = owner ? await dialog.showOpenDialog(owner, dialogOptions) : await dialog.showOpenDialog(dialogOptions);
    return result.canceled ? null : (result.filePaths[0] ?? null);
  };

  /** Runs `task` alone; a known failure becomes its code, anything else `write-failed`. */
  const exclusive = async (channel: string, task: () => Promise<ImportResult>): Promise<ImportResult> => {
    if (busy) return { ok: false, error: 'busy' };
    busy = true;
    try {
      return await task();
    } catch (error) {
      const code: ImportErrorId = error instanceof ImportError ? error.code : 'write-failed';
      logger?.warn('import:failed', { channel, code, reason: error instanceof Error ? error.name : 'unknown' });
      return { ok: false, error: code };
    } finally {
      busy = false;
    }
  };

  ipcMain.handle(IPC_CHANNELS.importPickSource, async (event, raw: unknown) => {
    const request = ImportPickSourceRequestSchema.parse(raw);
    const path = await pick(
      event,
      request.kind === 'notion'
        ? { properties: ['openFile'], filters: [{ name: request.archiveLabel, extensions: ['zip'] }] }
        : { properties: ['openDirectory'] },
    );
    return picked.remember(event.sender, 'source', path);
  });
  ipcMain.handle(IPC_CHANNELS.importPickDestination, async (event) =>
    picked.remember(event.sender, 'destination', await pick(event, { properties: ['openDirectory', 'createDirectory'] })),
  );
  ipcMain.handle(IPC_CHANNELS.importPreview, async (event, raw: unknown) => {
    const request = ImportRequestSchema.parse(raw);
    if (!picked.has(event.sender, 'source', request.source)) return { ok: false, error: 'source-not-found' } satisfies ImportResult;
    return exclusive(IPC_CHANNELS.importPreview, async () => ({ ok: true, report: await service.preview(request) }));
  });
  ipcMain.handle(IPC_CHANNELS.importRun, async (event, raw: unknown) => {
    const { destination, ...request } = ImportRunRequestSchema.parse(raw);
    const sender = event.sender;
    if (!picked.has(sender, 'source', request.source) || !picked.has(sender, 'destination', destination)) {
      return { ok: false, error: 'write-failed' } satisfies ImportResult;
    }
    return exclusive(IPC_CHANNELS.importRun, async () => {
      const report = await service.run(request, destination, (progress) => {
        if (!sender.isDestroyed()) sender.send(IPC_CHANNELS.importProgress, progress);
      });
      logger?.info('import:done', { kind: request.kind, notes: report.notes, attachments: report.attachments, skipped: report.skipped.length });
      return { ok: true, report };
    });
  });

  return () => {
    for (const channel of [IPC_CHANNELS.importPickSource, IPC_CHANNELS.importPickDestination, IPC_CHANNELS.importPreview, IPC_CHANNELS.importRun]) {
      ipcMain.removeHandler(channel);
    }
  };
}

async function clearScratch(folder: string): Promise<void> {
  const names = await fs.readdir(folder).catch(() => [] as string[]);
  await Promise.all(names.filter((name) => name.startsWith('doku-import-')).map((name) => fs.rm(join(folder, name), { recursive: true, force: true }).catch(() => {})));
}
