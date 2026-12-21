import { BrowserWindow, dialog, ipcMain, shell, type IpcMainInvokeEvent } from 'electron';
import {
  MarkdownExportRequestSchema,
  SiteExportRequestSchema,
  type VaultExportProgress,
  type VaultExportResult,
} from '@doku/schemas';
import { IPC_CHANNELS } from './channels.js';
import type { SessionLogger } from '../logging/sessionLogger.js';
import type { VaultHost } from '../vault/vaultHost.js';
import { exportMarkdownVault, listVaultFiles, SiteExportService, VaultExportFailure, type SiteExportOptions } from '../export/vaultExport.js';
import { PickedPaths } from './pickedPaths.js';

/**
 * The window's side of the vault export (PRD V2.18): the folder dialog, the
 * Markdown and website exports of the vault the main process has open, their
 * progress, and showing the folder written. One export at a time; failures
 * come back as codes the window words.
 */
export function registerVaultExportChannel(host: VaultHost, site: SiteExportOptions, logger?: SessionLogger): () => void {
  const service = new SiteExportService(site);
  let busy = false;
  let last: string | null = null;
  const picked = new PickedPaths<'destination'>();

  const exclusive = async (
    event: IpcMainInvokeEvent,
    kind: string,
    task: (root: string, onProgress: (progress: VaultExportProgress) => void) => Promise<{ destination: string; pages: number; files: number }>,
  ): Promise<VaultExportResult> => {
    if (busy) return { ok: false, error: 'busy' };
    const sender = event.sender;
    busy = true;
    try {
      const vault = await host.call('current').catch(() => null);
      if (!vault) return { ok: false, error: 'no-vault' };
      const result = await task(vault.rootPath, (progress) => {
        if (!sender.isDestroyed()) sender.send(IPC_CHANNELS.vaultExportProgress, progress);
      });
      last = result.destination;
      logger?.info('vault-export:done', { kind, pages: result.pages, files: result.files });
      return { ok: true, ...result };
    } catch (error) {
      const code = error instanceof VaultExportFailure ? error.code : 'write-failed';
      logger?.warn('vault-export:failed', { kind, code, reason: error instanceof Error ? error.name : 'unknown' });
      return { ok: false, error: code };
    } finally {
      busy = false;
    }
  };

  ipcMain.handle(IPC_CHANNELS.vaultExportPickFolder, async (event) => {
    const owner = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    const options = { properties: ['openDirectory', 'createDirectory'] as Array<'openDirectory' | 'createDirectory'> };
    const result = owner ? await dialog.showOpenDialog(owner, options) : await dialog.showOpenDialog(options);
    return picked.remember(event.sender, 'destination', result.canceled ? null : (result.filePaths[0] ?? null));
  });
  // The files of the open vault (paths only), so a book finds a picture by its name.
  ipcMain.handle(IPC_CHANNELS.vaultExportFiles, async () => {
    const vault = await host.call('current').catch(() => null);
    return vault ? (await listVaultFiles(vault.rootPath)).map((file) => file.path) : [];
  });
  ipcMain.handle(IPC_CHANNELS.vaultExportMarkdown, async (event, raw: unknown) => {
    const request = MarkdownExportRequestSchema.parse(raw);
    if (!picked.has(event.sender, 'destination', request.destination)) return { ok: false, error: 'write-failed' } satisfies VaultExportResult;
    return exclusive(event, 'markdown', (root, onProgress) => exportMarkdownVault(root, request.destination, request.linkStyle, onProgress));
  });
  ipcMain.handle(IPC_CHANNELS.vaultExportSite, async (event, raw: unknown) => {
    const request = SiteExportRequestSchema.parse(raw);
    if (!picked.has(event.sender, 'destination', request.destination)) return { ok: false, error: 'write-failed' } satisfies VaultExportResult;
    return exclusive(event, 'site', (root, onProgress) => service.run(root, request, onProgress));
  });
  // Only the folder an export has just written, never a path the window names.
  ipcMain.handle(IPC_CHANNELS.vaultExportReveal, async () => {
    if (last) await shell.openPath(last);
  });

  return () => {
    for (const channel of [
      IPC_CHANNELS.vaultExportPickFolder,
      IPC_CHANNELS.vaultExportFiles,
      IPC_CHANNELS.vaultExportMarkdown,
      IPC_CHANNELS.vaultExportSite,
      IPC_CHANNELS.vaultExportReveal,
    ]) {
      ipcMain.removeHandler(channel);
    }
  };
}
