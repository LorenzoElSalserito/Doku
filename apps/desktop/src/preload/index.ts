import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../../../../packages/infrastructure/src/ipc/channels.js';
import type { DokuBridge, Platform } from '@doku/application';

const SAFE_MODE_ARG_PREFIX = '--doku-safe-mode=';
const safeMode = process.argv.some((arg) => arg === `${SAFE_MODE_ARG_PREFIX}1`);

const pendingOpenFileRequests: string[] = [];
const openFileRequestListeners = new Set<(filePath: string) => void>();

const handleOpenFileRequest = (_event: Electron.IpcRendererEvent, payload: { filePath?: string }) => {
  if (!payload.filePath) {
    return;
  }

  if (openFileRequestListeners.size === 0) {
    pendingOpenFileRequests.push(payload.filePath);
    return;
  }

  for (const listener of openFileRequestListeners) {
    listener(payload.filePath);
  }
};

ipcRenderer.on(IPC_CHANNELS.documentsOpenFileRequest, handleOpenFileRequest);

let beforeClosing: (() => Promise<boolean>) | null = null;
ipcRenderer.on(IPC_CHANNELS.systemWindowClosing, () => {
  // Without anyone to ask there is nothing to save; an error must not close the window on unsaved text.
  void (beforeClosing?.() ?? Promise.resolve(true))
    .catch(() => false)
    .then((mayClose) => ipcRenderer.send(IPC_CHANNELS.systemWindowClosingAnswer, mayClose));
});

const bridge: DokuBridge = {
  settings: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.settingsGet),
    set: (patch) => ipcRenderer.invoke(IPC_CHANNELS.settingsSet, patch),
  },
  system: {
    platform: process.platform as Platform,
    safeMode,
    appInfo: () => ipcRenderer.invoke(IPC_CHANNELS.systemAppInfo),
    prefersDark: () => ipcRenderer.invoke(IPC_CHANNELS.systemPrefersDark),
    openExternal: (url) => ipcRenderer.invoke(IPC_CHANNELS.systemOpenExternal, url),
    listFonts: () => ipcRenderer.invoke(IPC_CHANNELS.systemListFonts),
    openDefaultAppsPreferences: () =>
      ipcRenderer.invoke(IPC_CHANNELS.systemOpenDefaultAppsPreferences),
    diagnostics: () => ipcRenderer.invoke(IPC_CHANNELS.systemDiagnostics),
    logEvent: (event, context) =>
      ipcRenderer.invoke(IPC_CHANNELS.systemLogEvent, { event, context }),
    prepareForUninstall: () => ipcRenderer.invoke(IPC_CHANNELS.systemPrepareForUninstall),
    onWindowClosing: (listener) => {
      beforeClosing = listener;
      return () => {
        if (beforeClosing === listener) beforeClosing = null;
      };
    },
  },
  documents: {
    openMarkdownFile: () => ipcRenderer.invoke(IPC_CHANNELS.documentsOpenMarkdownFile),
    openDocumentAtPath: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.documentsOpenDocumentAtPath, filePath),
    loadDocument: (summary) => ipcRenderer.invoke(IPC_CHANNELS.documentsLoad, summary),
    saveDocument: (input) => ipcRenderer.invoke(IPC_CHANNELS.documentsSave, input),
    importAsset: (input) => ipcRenderer.invoke(IPC_CHANNELS.documentsImportAsset, input),
    listWorkspaceTree: (documentPath) => ipcRenderer.invoke(IPC_CHANNELS.documentsListWorkspaceTree, documentPath),
    createWorkspaceFile: (documentPath, name) =>
      ipcRenderer.invoke(IPC_CHANNELS.documentsCreateWorkspaceEntry, {
        documentPath,
        name,
        kind: 'markdown',
      }),
    createWorkspaceFolder: (documentPath, name) =>
      ipcRenderer.invoke(IPC_CHANNELS.documentsCreateWorkspaceEntry, {
        documentPath,
        name,
        kind: 'directory',
      }),
    watchWorkspaceTree: (documentPath, onChange) => {
      const watchId = `workspace:${Date.now()}:${Math.random().toString(36).slice(2)}`;
      const handler = (_event: Electron.IpcRendererEvent, payload: { watchId?: string }) => {
        if (payload.watchId === watchId) {
          onChange();
        }
      };

      ipcRenderer.on(IPC_CHANNELS.documentsWorkspaceTreeChanged, handler);
      void ipcRenderer.invoke(IPC_CHANNELS.documentsWatchWorkspaceTree, { watchId, documentPath });

      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.documentsWorkspaceTreeChanged, handler);
        void ipcRenderer.invoke(IPC_CHANNELS.documentsUnwatchWorkspaceTree, watchId);
      };
    },
    onOpenFileRequest: (onOpenFile) => {
      openFileRequestListeners.add(onOpenFile);
      const pending = pendingOpenFileRequests.splice(0);
      for (const filePath of pending) {
        onOpenFile(filePath);
      }

      return () => {
        openFileRequestListeners.delete(onOpenFile);
      };
    },
  },
  exports: {
    exportPdf: (input) => ipcRenderer.invoke(IPC_CHANNELS.exportsPdf, input),
    exportImage: (input) => ipcRenderer.invoke(IPC_CHANNELS.exportsImage, input),
  },
  vault: {
    open: (rootPath) => ipcRenderer.invoke(IPC_CHANNELS.vaultOpen, rootPath),
    openWithDialog: () => ipcRenderer.invoke(IPC_CHANNELS.vaultOpenDialog),
    close: () => ipcRenderer.invoke(IPC_CHANNELS.vaultClose),
    current: () => ipcRenderer.invoke(IPC_CHANNELS.vaultCurrent),
    recent: () => ipcRenderer.invoke(IPC_CHANNELS.vaultRecent),
    tree: () => ipcRenderer.invoke(IPC_CHANNELS.vaultTree),
    config: () => ipcRenderer.invoke(IPC_CHANNELS.vaultConfig),
    createEntry: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultCreateEntry, request),
    planRename: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultPlanRename, request),
    rename: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultRename, request),
    planReplace: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultPlanReplace, request),
    replace: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultReplace, request),
    linkMention: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultLinkMention, request),
    read: (path) => ipcRenderer.invoke(IPC_CHANNELS.vaultRead, path),
    openJournal: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultOpenJournal, request),
    setTask: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultSetTask, request),
    setProperty: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultSetProperty, request),
    setPlanning: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultSetPlanning, request),
    assignBlockId: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultAssignBlockId, request),
    setAside: (path) => ipcRenderer.invoke(IPC_CHANNELS.vaultSetAside, path),
    readPdf: (path) => ipcRenderer.invoke(IPC_CHANNELS.vaultReadPdf, path),
    pdfHighlights: (path) => ipcRenderer.invoke(IPC_CHANNELS.vaultPdfHighlights, path),
    addPdfHighlight: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultAddPdfHighlight, request),
    removePdfHighlight: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultRemovePdfHighlight, request),
    historyEnable: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultHistoryEnable, request),
    historyRecord: (path) => ipcRenderer.invoke(IPC_CHANNELS.vaultHistoryRecord, path),
    historyList: (path) => ipcRenderer.invoke(IPC_CHANNELS.vaultHistoryList, path),
    historyRead: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultHistoryRead, request),
    historyRestore: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultHistoryRestore, request),
    trashPut: (path) => ipcRenderer.invoke(IPC_CHANNELS.vaultTrashPut, path),
    trashList: () => ipcRenderer.invoke(IPC_CHANNELS.vaultTrashList),
    trashRestore: (id) => ipcRenderer.invoke(IPC_CHANNELS.vaultTrashRestore, id),
    trashPurge: (id) => ipcRenderer.invoke(IPC_CHANNELS.vaultTrashPurge, id),
    reviewCard: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultReviewCard, request),
    onChange: (listener) => subscribe(IPC_CHANNELS.vaultChanged, listener),
  },
  index: {
    status: () => ipcRenderer.invoke(IPC_CHANNELS.indexStatus),
    getNote: (path) => ipcRenderer.invoke(IPC_CHANNELS.indexGetNote, path),
    listNotes: (filter) => ipcRenderer.invoke(IPC_CHANNELS.indexListNotes, filter ?? {}),
    backlinks: (path) => ipcRenderer.invoke(IPC_CHANNELS.indexBacklinks, path),
    unlinked: (path) => ipcRenderer.invoke(IPC_CHANNELS.indexUnlinked, path),
    excerpt: (request) => ipcRenderer.invoke(IPC_CHANNELS.indexExcerpt, request),
    transclude: (request) => ipcRenderer.invoke(IPC_CHANNELS.indexTransclude, request),
    vocabulary: () => ipcRenderer.invoke(IPC_CHANNELS.indexVocabulary),
    blocks: (request) => ipcRenderer.invoke(IPC_CHANNELS.indexBlocks, request),
    resolveLinks: (request) => ipcRenderer.invoke(IPC_CHANNELS.indexResolveLinks, request),
    search: (request) => ipcRenderer.invoke(IPC_CHANNELS.indexSearch, request),
    tags: () => ipcRenderer.invoke(IPC_CHANNELS.indexTags),
    tagged: (request) => ipcRenderer.invoke(IPC_CHANNELS.indexTagged, request),
    properties: () => ipcRenderer.invoke(IPC_CHANNELS.indexProperties),
    warnings: () => ipcRenderer.invoke(IPC_CHANNELS.indexWarnings),
    tasks: () => ipcRenderer.invoke(IPC_CHANNELS.indexTasks),
    graph: () => ipcRenderer.invoke(IPC_CHANNELS.indexGraph),
    cards: (request) => ipcRenderer.invoke(IPC_CHANNELS.indexCards, request),
    journals: () => ipcRenderer.invoke(IPC_CHANNELS.indexJournals),
    query: (request) => ipcRenderer.invoke(IPC_CHANNELS.indexQuery, request),
    views: () => ipcRenderer.invoke(IPC_CHANNELS.indexViews),
    onStatus: (listener) => subscribe(IPC_CHANNELS.indexStatusChanged, listener),
  },
  scripts: {
    configure: (request) => ipcRenderer.invoke(IPC_CHANNELS.scriptsConfigure, request),
    emit: (request) => ipcRenderer.invoke(IPC_CHANNELS.scriptsEmit, request),
    run: (request) => ipcRenderer.invoke(IPC_CHANNELS.scriptsRun, request),
    answer: (answer) => ipcRenderer.invoke(IPC_CHANNELS.scriptsAnswer, answer),
    onPush: (listener) => subscribe(IPC_CHANNELS.scriptsPush, listener),
  },
  imports: {
    pickSource: (request) => ipcRenderer.invoke(IPC_CHANNELS.importPickSource, request),
    pickDestination: () => ipcRenderer.invoke(IPC_CHANNELS.importPickDestination),
    preview: (request) => ipcRenderer.invoke(IPC_CHANNELS.importPreview, request),
    run: (request) => ipcRenderer.invoke(IPC_CHANNELS.importRun, request),
    onProgress: (listener) => subscribe(IPC_CHANNELS.importProgress, listener),
  },
  vaultExport: {
    pickFolder: () => ipcRenderer.invoke(IPC_CHANNELS.vaultExportPickFolder),
    files: () => ipcRenderer.invoke(IPC_CHANNELS.vaultExportFiles),
    markdown: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultExportMarkdown, request),
    site: (request) => ipcRenderer.invoke(IPC_CHANNELS.vaultExportSite, request),
    reveal: () => ipcRenderer.invoke(IPC_CHANNELS.vaultExportReveal),
    onProgress: (listener) => subscribe(IPC_CHANNELS.vaultExportProgress, listener),
  },
  assistants: {
    launch: (rootPath) => ipcRenderer.invoke(IPC_CHANNELS.assistantsLaunch, rootPath),
  },
};

/** Forwards one main -> renderer event channel to `listener`; returns the unsubscribe. */
function subscribe<T>(channel: string, listener: (payload: T) => void): () => void {
  const handler = (_event: Electron.IpcRendererEvent, payload: T) => listener(payload);
  ipcRenderer.on(channel, handler);
  return () => {
    ipcRenderer.removeListener(channel, handler);
  };
}

contextBridge.exposeInMainWorld('doku', bridge);
