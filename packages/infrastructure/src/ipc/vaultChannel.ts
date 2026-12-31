/**
 * IPC for the vault and its index (PRD V2.3, V2.4, V2.23; PLAN K1.3).
 *
 * Owns: validation of every renderer payload with `@doku/schemas`, the native
 * folder picker, the recent-vaults list in settings, and forwarding of index
 * status and vault changes to every window.
 * Does not: read notes or touch the vault itself; that is the VaultHost's job.
 * Rejections carry a `VaultErrorCode` as message.
 */
import {
  BrowserWindow,
  dialog,
  ipcMain,
  type IpcMainInvokeEvent,
  type OpenDialogOptions,
} from 'electron';
import {
  BlockSearchRequestSchema,
  IndexSearchRequestSchema,
  JournalOpenRequestSchema,
  LinkMentionRequestSchema,
  LinkResolveRequestSchema,
  MAX_RECENT_VAULTS,
  NoteExcerptRequestSchema,
  NoteListFilterSchema,
  NoteRenameRequestSchema,
  TagPageRequestSchema,
  TaskSetRequestSchema,
  PlanningSetRequestSchema,
  BlockIdAssignRequestSchema,
  CardReviewRequestSchema,
  PdfHighlightAddRequestSchema,
  PdfHighlightRemoveRequestSchema,
  HistoryEnableSchema,
  HistoryVersionRequestSchema,
  TrashIdSchema,
  TrashPurgeRequestSchema,
  CardsRequestSchema,
  PropertySetRequestSchema,
  QueryRequestSchema,
  VaultReplaceRequestSchema,
  VaultCreateEntryRequestSchema,
  VaultOpenRequestSchema,
  VaultRelativePathSchema,
  type VaultInfo,
} from '@doku/schemas';
import type { SessionLogger } from '../logging/sessionLogger.js';
import type { SettingsRepository } from '../settings/settingsRepository.js';
import { VaultError } from '../vault/VaultService.js';
import type { VaultHost } from '../vault/vaultHost.js';
import { IPC_CHANNELS } from './channels.js';

const HANDLED_CHANNELS = [
  IPC_CHANNELS.vaultOpen,
  IPC_CHANNELS.vaultOpenDialog,
  IPC_CHANNELS.vaultClose,
  IPC_CHANNELS.vaultCurrent,
  IPC_CHANNELS.vaultRecent,
  IPC_CHANNELS.vaultTree,
  IPC_CHANNELS.vaultConfig,
  IPC_CHANNELS.vaultCreateEntry,
  IPC_CHANNELS.vaultPlanRename,
  IPC_CHANNELS.vaultRename,
  IPC_CHANNELS.vaultPlanReplace,
  IPC_CHANNELS.vaultReplace,
  IPC_CHANNELS.vaultLinkMention,
  IPC_CHANNELS.vaultRead,
  IPC_CHANNELS.vaultOpenJournal,
  IPC_CHANNELS.vaultSetTask,
  IPC_CHANNELS.vaultSetProperty,
  IPC_CHANNELS.vaultSetPlanning,
  IPC_CHANNELS.indexStatus,
  IPC_CHANNELS.indexGetNote,
  IPC_CHANNELS.indexListNotes,
  IPC_CHANNELS.indexBacklinks,
  IPC_CHANNELS.indexUnlinked,
  IPC_CHANNELS.indexExcerpt,
  IPC_CHANNELS.indexTransclude,
  IPC_CHANNELS.indexVocabulary,
  IPC_CHANNELS.indexBlocks,
  IPC_CHANNELS.indexResolveLinks,
  IPC_CHANNELS.indexSearch,
  IPC_CHANNELS.indexTags,
  IPC_CHANNELS.indexTagged,
  IPC_CHANNELS.indexProperties,
  IPC_CHANNELS.indexWarnings,
  IPC_CHANNELS.indexTasks,
  IPC_CHANNELS.indexJournals,
  IPC_CHANNELS.indexQuery,
  IPC_CHANNELS.indexViews,
  IPC_CHANNELS.indexGraph,
  IPC_CHANNELS.indexCards,
  IPC_CHANNELS.vaultReviewCard,
  IPC_CHANNELS.vaultAssignBlockId,
  IPC_CHANNELS.vaultSetAside,
  IPC_CHANNELS.vaultReadPdf,
  IPC_CHANNELS.vaultPdfHighlights,
  IPC_CHANNELS.vaultAddPdfHighlight,
  IPC_CHANNELS.vaultRemovePdfHighlight,
  IPC_CHANNELS.vaultHistoryEnable,
  IPC_CHANNELS.vaultHistoryRecord,
  IPC_CHANNELS.vaultHistoryList,
  IPC_CHANNELS.vaultHistoryRead,
  IPC_CHANNELS.vaultHistoryRestore,
  IPC_CHANNELS.vaultTrashPut,
  IPC_CHANNELS.vaultTrashList,
  IPC_CHANNELS.vaultTrashRestore,
  IPC_CHANNELS.vaultTrashPurge,
] as const;

export function registerVaultChannel(
  repo: SettingsRepository,
  host: VaultHost,
  logger?: SessionLogger,
): () => void {
  const broadcast = (channel: string, payload: unknown) => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) window.webContents.send(channel, payload);
    }
  };
  let indexed = false;
  const disposeStatus = host.onStatus((status) => {
    const ready = status.state === 'ready';
    // What a window read from the index while it was being built may be incomplete: it reads it again, as after a change.
    if (ready && !indexed) broadcast(IPC_CHANNELS.vaultChanged, { added: [], changed: [], removed: [] });
    indexed = ready;
    broadcast(IPC_CHANNELS.indexStatusChanged, status);
  });
  const disposeChange = host.onChange((change) => broadcast(IPC_CHANNELS.vaultChanged, change));

  /** Validates input, runs `task`, and turns any failure into a `VaultErrorCode`. */
  const handle = <T>(channel: string, task: (raw: unknown, event: IpcMainInvokeEvent) => Promise<T>) => {
    ipcMain.handle(channel, async (event, raw: unknown) => {
      try {
        return await task(raw, event);
      } catch (error) {
        const code = error instanceof VaultError ? error.code : invalidInputOrFailure(error);
        logger?.warn('vault:request-failed', { channel, code });
        throw new Error(code);
      }
    });
  };

  const open = async (rootPath: string): Promise<VaultInfo> => {
    const startedAt = Date.now();
    const opened = await host.call('open', rootPath);
    const info: VaultInfo = {
      rootPath: opened.rootPath,
      name: opened.name,
      lastOpenedAt: new Date().toISOString(),
    };
    const settings = await repo.read();
    const recent = [info, ...settings.vault.recent.filter((item) => item.rootPath !== info.rootPath)]
      .slice(0, MAX_RECENT_VAULTS);
    await repo.update({ vault: { ...settings.vault, recent, lastOpenedPath: info.rootPath } });
    logger?.info('vault:opened', { elapsedMs: Date.now() - startedAt, recentCount: recent.length });
    return info;
  };

  handle(IPC_CHANNELS.vaultOpen, (raw) => open(VaultOpenRequestSchema.parse(raw)));

  handle(IPC_CHANNELS.vaultOpenDialog, async (_raw, event) => {
    const owner = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    const options: OpenDialogOptions = { properties: ['openDirectory', 'createDirectory'] };
    const result = owner ? await dialog.showOpenDialog(owner, options) : await dialog.showOpenDialog(options);
    const folder = result.canceled ? undefined : result.filePaths[0];
    return folder ? open(folder) : null;
  });

  handle(IPC_CHANNELS.vaultClose, async () => {
    await host.call('close');
    const settings = await repo.read();
    // An explicit close means "do not reopen it at the next start".
    await repo.update({ vault: { ...settings.vault, lastOpenedPath: null } });
    logger?.info('vault:closed');
  });

  handle(IPC_CHANNELS.vaultCurrent, async () => {
    const current = await host.call('current');
    if (!current) return null;
    const settings = await repo.read();
    return (
      settings.vault.recent.find((item) => item.rootPath === current.rootPath) ?? {
        ...current,
        lastOpenedAt: new Date().toISOString(),
      }
    );
  });

  handle(IPC_CHANNELS.vaultRecent, async () => (await repo.read()).vault.recent);
  handle(IPC_CHANNELS.vaultTree, () => host.call('tree'));
  handle(IPC_CHANNELS.vaultConfig, () => host.call('config'));
  handle(IPC_CHANNELS.vaultCreateEntry, async (raw) => {
    const request = VaultCreateEntryRequestSchema.parse(raw);
    return { path: await host.call('createEntry', request.parent, request.name, request.kind, request.content, request.locale) };
  });

  handle(IPC_CHANNELS.vaultPlanRename, (raw) => {
    const request = NoteRenameRequestSchema.parse(raw);
    return host.call('planRename', request.from, request.to);
  });
  handle(IPC_CHANNELS.vaultRename, async (raw) => {
    const request = NoteRenameRequestSchema.parse(raw);
    const result = await host.call('rename', request.from, request.to);
    logger?.info('vault:renamed', { updated: result.updated.length });
    return result;
  });
  handle(IPC_CHANNELS.vaultPlanReplace, (raw) => {
    const request = VaultReplaceRequestSchema.parse(raw);
    return host.call('planReplace', request.query, request.replacement);
  });
  handle(IPC_CHANNELS.vaultReplace, async (raw) => {
    const request = VaultReplaceRequestSchema.parse(raw);
    const result = await host.call('replace', request.query, request.replacement, request.paths ?? null);
    logger?.info('vault:replaced', { updated: result.updated.length, count: result.count });
    return result;
  });
  handle(IPC_CHANNELS.vaultLinkMention, (raw) => host.call('linkMention', LinkMentionRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultRead, (raw) => host.call('read', VaultRelativePathSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultOpenJournal, (raw) => {
    const request = JournalOpenRequestSchema.parse(raw);
    return host.call('openJournal', request.date, request.locale);
  });
  handle(IPC_CHANNELS.vaultSetTask, (raw) => host.call('setTask', TaskSetRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultSetProperty, (raw) => host.call('setProperty', PropertySetRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultSetPlanning, (raw) => host.call('setPlanning', PlanningSetRequestSchema.parse(raw)));

  handle(IPC_CHANNELS.indexStatus, () => host.call('status'));
  handle(IPC_CHANNELS.indexGetNote, (raw) => host.call('getNote', VaultRelativePathSchema.parse(raw)));
  handle(IPC_CHANNELS.indexListNotes, (raw) => {
    const filter = NoteListFilterSchema.parse(raw ?? {});
    return host.call('listNotes', filter);
  });
  handle(IPC_CHANNELS.indexBacklinks, (raw) => host.call('backlinks', VaultRelativePathSchema.parse(raw)));
  handle(IPC_CHANNELS.indexUnlinked, (raw) => host.call('unlinked', VaultRelativePathSchema.parse(raw)));
  handle(IPC_CHANNELS.indexVocabulary, () => host.call('vocabulary'));
  handle(IPC_CHANNELS.indexBlocks, (raw) => {
    const request = BlockSearchRequestSchema.parse(raw);
    return host.call('blocks', request.query, request.limit);
  });
  handle(IPC_CHANNELS.indexTransclude, (raw) => {
    const request = NoteExcerptRequestSchema.parse(raw);
    return host.call('transclude', request.path, { heading: request.heading, blockId: request.blockId });
  });
  handle(IPC_CHANNELS.indexExcerpt, (raw) => {
    const request = NoteExcerptRequestSchema.parse(raw);
    return host.call('excerpt', request.path, { heading: request.heading, blockId: request.blockId });
  });
  handle(IPC_CHANNELS.indexResolveLinks, (raw) => {
    const request = LinkResolveRequestSchema.parse(raw);
    return host.call('resolveLinks', request.from, request.links);
  });
  handle(IPC_CHANNELS.indexSearch, (raw) => {
    const request = IndexSearchRequestSchema.parse(raw);
    return host.call('search', request.query, request.limit);
  });
  handle(IPC_CHANNELS.indexTags, () => host.call('tags'));
  handle(IPC_CHANNELS.indexTagged, (raw) => host.call('tagged', TagPageRequestSchema.parse(raw).tag));
  handle(IPC_CHANNELS.indexProperties, () => host.call('properties'));
  handle(IPC_CHANNELS.indexWarnings, () => host.call('warnings'));
  handle(IPC_CHANNELS.indexTasks, () => host.call('tasks'));
  handle(IPC_CHANNELS.indexGraph, () => host.call('graph'));
  handle(IPC_CHANNELS.indexCards, (raw) => host.call('cards', CardsRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultReviewCard, (raw) => host.call('reviewCard', CardReviewRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultAssignBlockId, (raw) => host.call('assignBlockId', BlockIdAssignRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultSetAside, (raw) => host.call('setAside', VaultRelativePathSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultReadPdf, (raw) => host.call('readPdf', VaultRelativePathSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultPdfHighlights, (raw) => host.call('pdfHighlights', VaultRelativePathSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultAddPdfHighlight, (raw) => host.call('addPdfHighlight', PdfHighlightAddRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultRemovePdfHighlight, (raw) => host.call('removePdfHighlight', PdfHighlightRemoveRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultHistoryEnable, (raw) => host.call('historyEnable', HistoryEnableSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultHistoryRecord, (raw) => host.call('historyRecord', VaultRelativePathSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultHistoryList, (raw) => host.call('historyList', VaultRelativePathSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultHistoryRead, (raw) => host.call('historyRead', HistoryVersionRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultHistoryRestore, (raw) => host.call('historyRestore', HistoryVersionRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultTrashPut, (raw) => host.call('trashPut', VaultRelativePathSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultTrashList, () => host.call('trashList'));
  handle(IPC_CHANNELS.vaultTrashRestore, (raw) => host.call('trashRestore', TrashIdSchema.parse(raw)));
  handle(IPC_CHANNELS.vaultTrashPurge, (raw) => host.call('trashPurge', TrashPurgeRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.indexJournals, () => host.call('journals'));
  handle(IPC_CHANNELS.indexQuery, (raw) => host.call('query', QueryRequestSchema.parse(raw)));
  handle(IPC_CHANNELS.indexViews, () => host.call('views'));

  return () => {
    disposeStatus();
    disposeChange();
    for (const channel of HANDLED_CHANNELS) ipcMain.removeHandler(channel);
  };
}

function invalidInputOrFailure(error: unknown): string {
  return error instanceof Error && error.name === 'ZodError' ? 'invalid-request' : 'index-failed';
}
