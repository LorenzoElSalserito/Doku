import { createHash, randomUUID } from 'node:crypto';
import { watch as watchDirectory, type FSWatcher } from 'node:fs';
import { promises as fs } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, parse, relative, resolve } from 'node:path';
import { BrowserWindow, dialog, ipcMain, type OpenDialogOptions, type SaveDialogOptions } from 'electron';
import {
  type DocumentAssetImportRequest,
  DocumentAssetImportRequestSchema,
  DocumentSaveRequestSchema,
  DocumentSummarySchema,
  type DocumentAssetImportResult,
  type DocumentOperationResult,
  type DocumentSaveRequest,
  type DocumentSession,
  type DocumentSummary,
  type LauncherState,
  type Settings,
  type WorkspaceCreateEntryResult,
  WorkspaceCreateEntryRequestSchema,
  type WorkspaceNode,
  WorkspaceListingRequestSchema,
  WorkspaceWatchRequestSchema,
  readCanvasFile,
} from '@doku/schemas';
import { isCanvasPath, mergeTexts } from '@doku/domain';
import type { SessionLogger } from '../logging/sessionLogger.js';
import type { SettingsRepository } from '../settings/settingsRepository.js';
import { IPC_CHANNELS } from './channels.js';
import { WORKSPACE_TREE_MAX_DEPTH, readWorkspaceDirectory } from './workspaceTree.js';

const MARKDOWN_EXTENSIONS = ['md', 'markdown', 'mdown'];
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp']);
const MAX_SNIPPET_LENGTH = 220;
const MAX_RECENTS = 6;
const IMAGE_IMPORT_ERRORS = {
  unsupportedFormat: 'documents:image-import:unsupported-format',
  documentMissing: 'documents:image-import:document-missing',
  sourceMissing: 'documents:image-import:source-missing',
  allocationFailed: 'documents:image-import:allocation-failed',
} as const;
const WORKSPACE_ERRORS = {
  invalidName: 'documents:workspace-entry:invalid-name',
  alreadyExists: 'documents:workspace-entry:already-exists',
  creationFailed: 'documents:workspace-entry:creation-failed',
} as const;

interface DocumentsChannelOptions {
  userDataDir: string;
  logger?: SessionLogger;
  /** Keeps what a file says now, as a version of the note or a copy beside the canvas; false outside the open vault. */
  keepVersion?: (filePath: string) => Promise<boolean>;
}

interface WorkspaceWatcherRegistration {
  watchId: string;
  rootDir: string;
  watchers: FSWatcher[];
  debounceTimer: NodeJS.Timeout | null;
  rebuilding: boolean;
  closed: boolean;
  webContents: Electron.WebContents;
}

export function registerDocumentsChannel(
  repo: SettingsRepository,
  options: DocumentsChannelOptions,
): () => void {
  const autosaveDir = join(options.userDataDir, 'autosave-documents');
  const logger = options.logger;
  const workspaceWatchers = new Map<string, WorkspaceWatcherRegistration>();

  const openMarkdownFileHandler = async (
    event: Electron.IpcMainInvokeEvent,
  ): Promise<DocumentOperationResult | null> => {
    const ownerWindow = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    const dialogOptions: OpenDialogOptions = {
      properties: ['openFile'],
      filters: [
        { name: 'Markdown', extensions: MARKDOWN_EXTENSIONS },
        { name: 'All files', extensions: ['*'] },
      ],
    };
    const result = ownerWindow
      ? await dialog.showOpenDialog(ownerWindow, dialogOptions)
      : await dialog.showOpenDialog(dialogOptions);

    if (result.canceled || result.filePaths.length === 0) {
      logger?.info('documents:open-markdown-file-cancelled');
      return null;
    }

    const filePath = result.filePaths[0];
    if (!filePath) {
      return null;
    }

    const document = await loadFileDocument(filePath, autosaveDir, logger);
    const launcher = await persistOpenedDocument(repo, document);
    logger?.info('documents:opened-markdown-file', summarizeDocument(document));
    return { document, launcher };
  };

  const loadDocumentHandler = async (
    _event: Electron.IpcMainInvokeEvent,
    raw: unknown,
  ): Promise<DocumentSession | null> => {
    const summary = DocumentSummarySchema.parse(raw);
    logger?.info('documents:load-requested', summarizeSummary(summary));
    if (summary.kind === 'file' && summary.path) {
      try {
        const document = await loadFileDocument(summary.path, autosaveDir, logger);
        logger?.info('documents:loaded-file', summarizeDocument(document));
        return document;
      } catch (error: unknown) {
        if (isMissingFileError(error)) {
          logger?.warn('documents:load-missing-file', summarizeSummary(summary));
          return null;
        }
        throw error;
      }
    }

    const document = await loadDraftDocument(summary, autosaveDir, logger);
    if (document) {
      logger?.info('documents:loaded-draft', summarizeDocument(document));
    } else {
      logger?.warn('documents:load-missing-draft', summarizeSummary(summary));
    }
    return document;
  };

  const openDocumentAtPathHandler = async (
    _event: Electron.IpcMainInvokeEvent,
    raw: unknown,
  ): Promise<DocumentOperationResult | null> => {
    const filePath = typeof raw === 'string' ? raw : '';
    if (!filePath) {
      return null;
    }

    const document = await loadFileDocument(filePath, autosaveDir, logger);
    const launcher = await persistOpenedDocument(repo, document);
    logger?.info('documents:opened-workspace-file', summarizeDocument(document));
    return { document, launcher };
  };

  const saveDocumentHandler = async (
    event: Electron.IpcMainInvokeEvent,
    raw: unknown,
  ): Promise<DocumentOperationResult> => {
    const input = DocumentSaveRequestSchema.parse(raw);
    const ownerWindow = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    logger?.info('documents:save-requested', {
      id: input.id,
      kind: input.kind,
      mode: input.mode,
      title: input.title,
      path: input.path,
      contentLength: input.content.length,
    });
    const { document, outsideEdit } = await oneAtATime(input.path ?? input.id, () =>
      saveDocument(input, autosaveDir, ownerWindow, options.keepVersion),
    );
    const launcher = await persistOpenedDocument(repo, document);
    logger?.info('documents:saved', { ...summarizeDocument(document), outsideEdit });
    return { document, launcher, ...(outsideEdit ? { outsideEdit } : {}) };
  };

  const importAssetHandler = async (
    _event: Electron.IpcMainInvokeEvent,
    raw: unknown,
  ): Promise<DocumentAssetImportResult> => {
    const input = DocumentAssetImportRequestSchema.parse(raw);
    logger?.info('documents:asset-import-requested', {
      documentPath: input.documentPath,
      sourcePath: input.sourcePath,
      strategy: input.strategy,
    });
    const result = await importAsset(input);
    logger?.info('documents:asset-imported', { assetPath: result.assetPath });
    return result;
  };

  const listWorkspaceTreeHandler = async (
    _event: Electron.IpcMainInvokeEvent,
    raw: unknown,
  ): Promise<WorkspaceNode[]> => {
    const input = WorkspaceListingRequestSchema.parse({ documentPath: raw });
    const tree = await listWorkspaceTree(input.documentPath);
    logger?.info('documents:workspace-tree-listed', {
      documentPath: input.documentPath,
      rootItems: tree.length,
    });
    return tree;
  };

  const createWorkspaceEntryHandler = async (
    _event: Electron.IpcMainInvokeEvent,
    raw: unknown,
  ): Promise<WorkspaceCreateEntryResult> => {
    const input = WorkspaceCreateEntryRequestSchema.parse(raw);
    logger?.info('documents:workspace-entry-create-requested', { documentPath: input.documentPath, kind: input.kind });
    const result = await createWorkspaceEntry(input.documentPath, input.name, input.kind);
    logger?.info('documents:workspace-entry-created', result);
    return result;
  };

  const watchWorkspaceTreeHandler = async (
    event: Electron.IpcMainInvokeEvent,
    raw: unknown,
  ): Promise<void> => {
    const input = WorkspaceWatchRequestSchema.parse(raw);
    logger?.info('documents:workspace-watch-started', {
      watchId: input.watchId,
      documentPath: input.documentPath,
    });
    closeWorkspaceWatcher(workspaceWatchers.get(input.watchId));

    await ensureExistingFile(input.documentPath, IMAGE_IMPORT_ERRORS.documentMissing);
    const rootDir = dirname(input.documentPath);
    workspaceWatchers.set(
      input.watchId,
      await createWorkspaceWatcher(input.watchId, rootDir, event.sender),
    );
  };

  const unwatchWorkspaceTreeHandler = (
    _event: Electron.IpcMainInvokeEvent,
    raw: unknown,
  ): void => {
    const watchId = typeof raw === 'string' ? raw : '';
    logger?.info('documents:workspace-watch-stopped', { watchId });
    closeWorkspaceWatcher(workspaceWatchers.get(watchId));
    workspaceWatchers.delete(watchId);
  };

  ipcMain.handle(IPC_CHANNELS.documentsOpenMarkdownFile, openMarkdownFileHandler);
  ipcMain.handle(IPC_CHANNELS.documentsOpenDocumentAtPath, openDocumentAtPathHandler);
  ipcMain.handle(IPC_CHANNELS.documentsLoad, loadDocumentHandler);
  ipcMain.handle(IPC_CHANNELS.documentsSave, saveDocumentHandler);
  ipcMain.handle(IPC_CHANNELS.documentsImportAsset, importAssetHandler);
  ipcMain.handle(IPC_CHANNELS.documentsListWorkspaceTree, listWorkspaceTreeHandler);
  ipcMain.handle(IPC_CHANNELS.documentsCreateWorkspaceEntry, createWorkspaceEntryHandler);
  ipcMain.handle(IPC_CHANNELS.documentsWatchWorkspaceTree, watchWorkspaceTreeHandler);
  ipcMain.handle(IPC_CHANNELS.documentsUnwatchWorkspaceTree, unwatchWorkspaceTreeHandler);

  return () => {
    for (const watcher of workspaceWatchers.values()) {
      closeWorkspaceWatcher(watcher);
    }
    workspaceWatchers.clear();
    ipcMain.removeHandler(IPC_CHANNELS.documentsOpenMarkdownFile);
    ipcMain.removeHandler(IPC_CHANNELS.documentsOpenDocumentAtPath);
    ipcMain.removeHandler(IPC_CHANNELS.documentsLoad);
    ipcMain.removeHandler(IPC_CHANNELS.documentsSave);
    ipcMain.removeHandler(IPC_CHANNELS.documentsImportAsset);
    ipcMain.removeHandler(IPC_CHANNELS.documentsListWorkspaceTree);
    ipcMain.removeHandler(IPC_CHANNELS.documentsCreateWorkspaceEntry);
    ipcMain.removeHandler(IPC_CHANNELS.documentsWatchWorkspaceTree);
    ipcMain.removeHandler(IPC_CHANNELS.documentsUnwatchWorkspaceTree);
  };
}

async function loadFileDocument(
  filePath: string,
  autosaveDir: string,
  logger?: SessionLogger,
): Promise<DocumentSession> {
  const content = await fs.readFile(filePath, 'utf-8');
  // The autosave snapshot is written after the file, so it never holds text the
  // disk lacks: the disk wins (it has any later link rename, restored version or
  // outside edit), and the snapshot only lends its save time while it matches.
  const autosave = await readAutosaveForDocument(filePath, autosaveDir, logger);
  const savedAt = autosave?.content === content ? autosave.lastSavedAt : null;
  const title = resolveDocumentTitle(content, filePath, basename(filePath).replace(/\.[^.]+$/, '') || basename(filePath));

  return {
    id: filePath,
    kind: 'file',
    title,
    path: filePath,
    content,
    snippet: extractSnippet(content),
    lastOpenedAt: new Date().toISOString(),
    lastSavedAt: savedAt ?? new Date().toISOString(),
    savedContent: content,
  };
}

async function loadDraftDocument(
  summary: DocumentSummary,
  autosaveDir: string,
  logger?: SessionLogger,
): Promise<DocumentSession | null> {
  const autosave = await readAutosaveForDocument(summary.id, autosaveDir, logger);
  if (!autosave) {
    return null;
  }

  return {
    id: summary.id,
    kind: 'draft',
    title: resolveDocumentTitle(autosave.content, undefined, autosave.title || summary.title),
    content: autosave.content,
    snippet: extractSnippet(autosave.content),
    lastOpenedAt: new Date().toISOString(),
    lastSavedAt: autosave.lastSavedAt,
  };
}

const savesByFile = new Map<string, Promise<unknown>>();

/** Saves of one file run one after the other: none reads what another is halfway through writing. */
async function oneAtATime<T>(file: string, save: () => Promise<T>): Promise<T> {
  const run = (savesByFile.get(file) ?? Promise.resolve()).then(save);
  const ended = run.catch(() => undefined);
  savesByFile.set(file, ended);
  void ended.then(() => {
    if (savesByFile.get(file) === ended) savesByFile.delete(file);
  });
  return run;
}

/**
 * What `path` says, `expected` when it is gone. Other text is read again until it stays the same, and
 * the beginning of the expected one, or an `unfinished` one, for half a second: another program may be
 * halfway through writing it.
 */
async function readSettled(path: string, expected: string, unfinished: (text: string) => boolean): Promise<string> {
  const read = () =>
    fs.readFile(path, 'utf-8').catch((error: unknown) => {
      if (isMissingFileError(error)) return unfinished(expected) ? '' : expected;
      throw error;
    });
  let text = await read();
  for (let tries = 10; tries > 0 && (text !== expected || unfinished(text)); tries -= 1) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    const again = await read();
    if (again === text && !expected.startsWith(text) && !unfinished(text)) break;
    text = again;
  }
  return text;
}

/** Whether the board can show `text`: JSON Canvas, or nothing at all. */
function readsAsCanvas(text: string): boolean {
  try {
    return !text.trim() || readCanvasFile(JSON.parse(text)) !== null;
  } catch {
    return false;
  }
}

/**
 * What to write when the file changed since the text being saved was taken from it (`base`): both
 * edits, or on the same lines those of the person, with the other text kept in the history.
 */
async function joinOutsideEdits(
  { base, content }: DocumentSaveRequest,
  path: string,
  keepVersion: DocumentsChannelOptions['keepVersion'],
): Promise<{ content: string; outsideEdit?: DocumentOperationResult['outsideEdit'] }> {
  if (base === undefined) return { content };
  const broken = (text: string) => isCanvasPath(path) && !readsAsCanvas(text);
  const disk = await readSettled(path, base, broken);
  // A canvas that cannot be read is never written over without a copy of it.
  if (broken(disk)) return { content, outsideEdit: (await keepVersion?.(path).catch(() => false)) ? undefined : 'replaced' };
  // Nothing to join from a file that was emptied, and nothing of the note goes with it.
  if (disk === base || disk === content || disk === '') return { content };
  // The lines of a canvas are JSON: two edits that fit line by line may not fit as a drawing. It has no history to look in.
  if (isCanvasPath(path)) return { content, outsideEdit: 'replaced' };
  // A text that is only cut short may still be on its way: its missing end is not a deletion to join.
  const merged = base.startsWith(disk) ? null : mergeTexts(base, content, disk);
  if (merged !== null) return { content: merged, outsideEdit: 'merged' };
  return { content, outsideEdit: (await keepVersion?.(path).catch(() => false)) ? 'kept' : 'replaced' };
}

async function saveDocument(
  input: DocumentSaveRequest,
  autosaveDir: string,
  ownerWindow?: BrowserWindow,
  keepVersion?: DocumentsChannelOptions['keepVersion'],
): Promise<Pick<DocumentOperationResult, 'document' | 'outsideEdit'>> {
  const suggestedTitle = resolveDocumentTitle(input.content, input.path);

  if (input.mode === 'autosave') {
    if (input.kind !== 'file' || !input.path) {
      const draft = createSessionFromInput(input, input.path, null);
      await writeAutosaveSnapshot(draft, autosaveDir);
      return { document: draft };
    }

    await fs.mkdir(dirname(input.path), { recursive: true });
    const { content, outsideEdit } = await joinOutsideEdits(input, input.path, keepVersion);
    await fs.writeFile(input.path, content, 'utf-8');
    const document = {
      ...createSessionFromInput({ ...input, content }, input.path, new Date().toISOString()),
      savedContent: content,
    };
    await writeAutosaveSnapshot(document, autosaveDir);
    return { document, outsideEdit };
  }

  const savePath =
    input.mode === 'saveAs'
      ? await requestSavePath(ownerWindow, suggestedTitle, input.path)
      : input.path ?? (await requestSavePath(ownerWindow, suggestedTitle, input.path));

  if (!savePath) {
    throw new Error('Save operation canceled.');
  }

  await fs.mkdir(dirname(savePath), { recursive: true });
  // Another file chosen in the dialog is replaced, as the dialog says.
  const { content, outsideEdit } =
    savePath === input.path ? await joinOutsideEdits(input, savePath, keepVersion) : { content: input.content };
  await fs.writeFile(savePath, content, 'utf-8');

  const title = resolveDocumentTitle(
    content,
    savePath,
    basename(savePath).replace(/\.[^.]+$/, '') || basename(savePath),
  );
  const lastSavedAt = new Date().toISOString();
  const document: DocumentSession = {
    id: savePath,
    kind: 'file',
    title,
    path: savePath,
    content,
    snippet: extractSnippet(content),
    lastOpenedAt: lastSavedAt,
    lastSavedAt,
    savedContent: content,
  };

  await writeAutosaveSnapshot(document, autosaveDir);
  return { document, outsideEdit };
}

async function importAsset(input: DocumentAssetImportRequest): Promise<DocumentAssetImportResult> {
  const extension = extname(input.sourcePath).toLowerCase();
  if (!IMAGE_EXTENSIONS.has(extension)) {
    throw new Error(IMAGE_IMPORT_ERRORS.unsupportedFormat);
  }

  await ensureExistingFile(input.documentPath, IMAGE_IMPORT_ERRORS.documentMissing);
  await ensureExistingFile(input.sourcePath, IMAGE_IMPORT_ERRORS.sourceMissing);

  const documentDir = dirname(input.documentPath);
  const sourceFileName = basename(input.sourcePath);
  const targetDir =
    input.strategy === 'project-assets' ? join(documentDir, 'assets') : documentDir;

  await fs.mkdir(targetDir, { recursive: true });
  const targetPath = await createUniqueTargetPath(targetDir, sourceFileName);

  if (targetPath !== input.sourcePath) {
    await fs.copyFile(input.sourcePath, targetPath);
  }

  return {
    fileName: basename(targetPath),
    assetPath: targetPath,
    relativePath: normalizeRelativePath(relative(documentDir, targetPath)),
  };
}

async function listWorkspaceTree(documentPath: string): Promise<WorkspaceNode[]> {
  await ensureExistingFile(documentPath, IMAGE_IMPORT_ERRORS.documentMissing);
  const rootDir = dirname(documentPath);
  return readWorkspaceDirectory(rootDir, 0);
}

async function createWorkspaceEntry(
  documentPath: string,
  rawName: string,
  kind: 'markdown' | 'directory',
): Promise<WorkspaceCreateEntryResult> {
  await ensureExistingFile(documentPath, IMAGE_IMPORT_ERRORS.documentMissing);
  const rootDir = dirname(documentPath);
  const targetPath = resolveWorkspaceTarget(rootDir, rawName, kind);

  try {
    await fs.access(targetPath);
    throw new Error(WORKSPACE_ERRORS.alreadyExists);
  } catch (error: unknown) {
    if (!(isNodeError(error) && error.code === 'ENOENT')) {
      throw error;
    }
  }

  try {
    if (kind === 'directory') {
      await fs.mkdir(targetPath, { recursive: false });
      return { path: targetPath, kind };
    }

    await fs.mkdir(dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, '', { encoding: 'utf-8', flag: 'wx' });
    return { path: targetPath, kind };
  } catch (error: unknown) {
    if (isNodeError(error) && error.code === 'EEXIST') {
      throw new Error(WORKSPACE_ERRORS.alreadyExists);
    }
    throw new Error(WORKSPACE_ERRORS.creationFailed);
  }
}

function createSessionFromInput(
  input: DocumentSaveRequest,
  filePath: string | undefined,
  lastSavedAt: string | null,
): DocumentSession {
  return {
    id: input.kind === 'file' && filePath ? filePath : input.id || `draft:${randomUUID()}`,
    kind: input.kind,
    title: resolveDocumentTitle(input.content, filePath, input.title),
    path: filePath,
    content: input.content,
    snippet: extractSnippet(input.content),
    lastOpenedAt: new Date().toISOString(),
    lastSavedAt,
  };
}

async function requestSavePath(
  ownerWindow: BrowserWindow | undefined,
  title: string,
  existingPath?: string,
): Promise<string | null> {
  const dialogOptions: SaveDialogOptions = {
    defaultPath: existingPath ?? `${sanitizeFileName(title || 'document')}.md`,
    filters: [{ name: 'Markdown', extensions: ['md'] }],
  };

  prepareWindowForModalDialog(ownerWindow);

  const result = ownerWindow
    ? await dialog.showSaveDialog(ownerWindow, dialogOptions)
    : await dialog.showSaveDialog(dialogOptions);

  return result.canceled ? null : (result.filePath ?? null);
}

function prepareWindowForModalDialog(ownerWindow: BrowserWindow | undefined): void {
  if (!ownerWindow || ownerWindow.isDestroyed()) {
    return;
  }

  if (ownerWindow.isMinimized()) {
    ownerWindow.restore();
  }

  ownerWindow.show();
  ownerWindow.focus();
}

async function persistOpenedDocument(
  repo: SettingsRepository,
  document: DocumentSession,
): Promise<LauncherState> {
  const settings = await repo.read();
  const summary: DocumentSummary = {
    id: document.id,
    kind: document.kind,
    title: document.title,
    path: document.path,
    snippet: document.snippet,
    lastOpenedAt: document.lastOpenedAt,
  };
  const launcher = mergeLauncherState(settings, summary);
  await repo.update({ launcher });
  return launcher;
}

function mergeLauncherState(settings: Settings, summary: DocumentSummary): Settings['launcher'] {
  const deduped = settings.launcher.recentDocuments.filter((document) => document.id !== summary.id);
  const recentDocuments = [summary, ...deduped].slice(0, MAX_RECENTS);

  return {
    recentDocuments,
    quickResumeId: summary.id,
  };
}

async function writeAutosaveSnapshot(document: DocumentSession, autosaveDir: string): Promise<void> {
  const filePath = autosaveFilePath(document.id, autosaveDir);
  const tmpPath = `${filePath}.tmp`;
  await fs.mkdir(autosaveDir, { recursive: true });
  const payload = JSON.stringify(
    {
      id: document.id,
      title: document.title,
      content: document.content,
      lastSavedAt: document.lastSavedAt,
    },
    null,
    2,
  );
  await fs.writeFile(tmpPath, payload, 'utf-8');
  await fs.rename(tmpPath, filePath);
}

async function readAutosaveForDocument(
  documentId: string,
  autosaveDir: string,
  logger?: SessionLogger,
): Promise<{ title: string; content: string; lastSavedAt: string | null } | null> {
  const filePath = autosaveFilePath(documentId, autosaveDir);
  const tmpPath = `${filePath}.tmp`;

  const tryRead = async (path: string) => {
    const raw = await fs.readFile(path, 'utf-8');
    const parsed = JSON.parse(raw) as {
      title?: string;
      content?: string;
      lastSavedAt?: string | null;
    };
    return {
      title: parsed.title ?? '',
      content: parsed.content ?? '',
      lastSavedAt: parsed.lastSavedAt ?? null,
    };
  };

  try {
    return await tryRead(filePath);
  } catch (error: unknown) {
    const isMissing = isNodeError(error) && error.code === 'ENOENT';
    if (!isMissing && !(error instanceof SyntaxError)) {
      throw error;
    }

    try {
      const recovered = await tryRead(tmpPath);
      logger?.warn('documents:autosave-recovered-from-tmp', {
        reason: isMissing ? 'main-missing' : 'main-corrupted',
      });
      return recovered;
    } catch (tmpError: unknown) {
      if (isNodeError(tmpError) && tmpError.code === 'ENOENT') {
        return isMissing ? null : (() => { throw error; })();
      }
      throw tmpError;
    }
  }
}

function autosaveFilePath(documentId: string, autosaveDir: string): string {
  const hash = createHash('sha256').update(documentId).digest('hex');
  return join(autosaveDir, `${hash}.json`);
}

function sanitizeFileName(value: string): string {
  return value
    .trim()
    .replace(/[<>:"/\\|?*]+/g, '-')
    .replace(/\s+/g, '-')
    .toLowerCase();
}

function resolveDocumentTitle(content: string, filePath?: string, fallback = ''): string {
  const markdownTitle = extractMarkdownTitle(content);
  if (markdownTitle) {
    return markdownTitle;
  }

  if (filePath) {
    return basename(filePath).replace(/\.[^.]+$/, '') || basename(filePath);
  }

  return fallback;
}

function extractMarkdownTitle(content: string): string | null {
  const normalized = content.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]?.trim();
    if (!line) {
      continue;
    }

    const atxHeading = line.match(/^#\s+(.+?)\s*#*$/);
    if (atxHeading?.[1]) {
      return atxHeading[1].trim();
    }

    const nextLine = lines[index + 1]?.trim();
    if (nextLine && (/^=+$/.test(nextLine) || /^-+$/.test(nextLine))) {
      return line;
    }

    return null;
  }

  return null;
}

async function ensureExistingFile(filePath: string, fallbackMessage: string): Promise<void> {
  try {
    await fs.access(filePath);
  } catch (error: unknown) {
    if (isMissingFileError(error) || (isNodeError(error) && error.code === 'ENOENT')) {
      throw new Error(fallbackMessage);
    }
    throw error;
  }
}

async function createUniqueTargetPath(targetDir: string, fileName: string): Promise<string> {
  const parsed = parse(fileName);
  const baseName = sanitizeImportedStem(parsed.name || 'image');
  const extension = parsed.ext || '.png';

  let attempt = 0;
  while (attempt < 500) {
    const suffix = attempt === 0 ? '' : `-${attempt + 1}`;
    const candidate = join(targetDir, `${baseName}${suffix}${extension}`);
    try {
      await fs.access(candidate);
      attempt += 1;
    } catch (error: unknown) {
      if (isNodeError(error) && error.code === 'ENOENT') {
        return candidate;
      }
      throw error;
    }
  }

  throw new Error(IMAGE_IMPORT_ERRORS.allocationFailed);
}

function sanitizeImportedStem(value: string): string {
  return (
    value
      .trim()
      .replace(/[<>:"/\\|?*]+/g, '-')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'image'
  );
}

function normalizeRelativePath(value: string): string {
  return value.split('\\').join('/');
}

function resolveWorkspaceTarget(
  rootDir: string,
  rawName: string,
  kind: 'markdown' | 'directory',
): string {
  const normalizedName = rawName.trim().replace(/\\/g, '/');
  if (
    !normalizedName ||
    isAbsolute(normalizedName) ||
    normalizedName.split('/').some((part) => part === '..' || part === '')
  ) {
    throw new Error(WORKSPACE_ERRORS.invalidName);
  }

  const name = kind === 'markdown' && !/\.(md|markdown|mdown)$/i.test(normalizedName)
    ? `${normalizedName}.md`
    : normalizedName;
  const targetPath = resolve(rootDir, name);
  const relativeTarget = relative(rootDir, targetPath);

  if (relativeTarget.startsWith('..') || isAbsolute(relativeTarget) || relativeTarget === '') {
    throw new Error(WORKSPACE_ERRORS.invalidName);
  }

  return targetPath;
}

async function createWorkspaceWatcher(
  watchId: string,
  rootDir: string,
  webContents: Electron.WebContents,
): Promise<WorkspaceWatcherRegistration> {
  const registration: WorkspaceWatcherRegistration = {
    watchId,
    rootDir,
    watchers: [],
    debounceTimer: null,
    rebuilding: false,
    closed: false,
    webContents,
  };

  await rebuildWorkspaceWatcher(registration);
  return registration;
}

async function rebuildWorkspaceWatcher(registration: WorkspaceWatcherRegistration): Promise<void> {
  if (registration.closed || registration.rebuilding) {
    return;
  }

  registration.rebuilding = true;

  for (const watcher of registration.watchers) {
    watcher.close();
  }
  registration.watchers = [];

  try {
    const directories = await readWorkspaceDirectories(registration.rootDir, 0);
    if (registration.closed) {
      return;
    }

    registration.watchers = directories.map((directoryPath) => {
      const watcher = watchDirectory(directoryPath, { persistent: false }, () =>
        scheduleWorkspaceTreeChanged(registration),
      );
      watcher.on('error', () => scheduleWorkspaceTreeChanged(registration));
      return watcher;
    });
  } catch {
    if (!registration.closed && !registration.webContents.isDestroyed()) {
      registration.webContents.send(IPC_CHANNELS.documentsWorkspaceTreeChanged, {
        watchId: registration.watchId,
      });
    }
  } finally {
    registration.rebuilding = false;
  }
}

function scheduleWorkspaceTreeChanged(registration: WorkspaceWatcherRegistration): void {
  if (registration.closed) {
    return;
  }

  if (registration.debounceTimer) {
    clearTimeout(registration.debounceTimer);
  }

  registration.debounceTimer = setTimeout(() => {
    if (registration.closed || registration.webContents.isDestroyed()) {
      return;
    }

    registration.webContents.send(IPC_CHANNELS.documentsWorkspaceTreeChanged, {
      watchId: registration.watchId,
    });
    void rebuildWorkspaceWatcher(registration);
  }, 140);
}

function closeWorkspaceWatcher(registration: WorkspaceWatcherRegistration | undefined): void {
  if (!registration) {
    return;
  }

  registration.closed = true;
  if (registration.debounceTimer) {
    clearTimeout(registration.debounceTimer);
  }
  for (const watcher of registration.watchers) {
    watcher.close();
  }
  registration.watchers = [];
}

async function readWorkspaceDirectories(directoryPath: string, depth: number): Promise<string[]> {
  if (depth > WORKSPACE_TREE_MAX_DEPTH) {
    return [];
  }

  const directories = [directoryPath];
  let entries: Array<{ name: string; isDirectory: () => boolean }>;
  try {
    entries = await fs.readdir(directoryPath, { withFileTypes: true });
  } catch {
    return directories;
  }

  for (const entry of entries.filter((item) => !item.name.startsWith('.') && item.isDirectory())) {
    directories.push(...(await readWorkspaceDirectories(join(directoryPath, entry.name), depth + 1)));
  }

  return directories;
}

function extractSnippet(content: string): string {
  const normalized = content
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ');

  if (!normalized) {
    return '';
  }

  if (normalized.length <= MAX_SNIPPET_LENGTH) {
    return normalized;
  }

  return `${normalized.slice(0, MAX_SNIPPET_LENGTH - 1).trimEnd()}…`;
}

function summarizeDocument(document: DocumentSession): Record<string, unknown> {
  return {
    id: document.id,
    kind: document.kind,
    title: document.title,
    path: document.path,
    contentLength: document.content.length,
    lastSavedAt: document.lastSavedAt,
    lastOpenedAt: document.lastOpenedAt,
  };
}

function summarizeSummary(summary: DocumentSummary): Record<string, unknown> {
  return {
    id: summary.id,
    kind: summary.kind,
    title: summary.title,
    path: summary.path,
    lastOpenedAt: summary.lastOpenedAt,
  };
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}

function isMissingFileError(error: unknown): error is NodeJS.ErrnoException {
  return isNodeError(error) && (error.code === 'ENOENT' || error.code === 'ENOTDIR');
}
