import type {
  DocumentAssetImportRequest,
  DocumentAssetImportResult,
  DocumentOperationResult,
  DocumentSaveRequest,
  DocumentSession,
  DocumentSummary,
  WorkspaceCreateEntryResult,
  WorkspaceNode,
  ImageExportRequest,
  ImageExportResult,
  PdfExportRequest,
  PdfExportResult,
  Settings,
  SettingsPatch,
} from '@doku/schemas';
import type { IndexBridge, VaultBridge } from './vault.js';
import type { ScriptsBridge } from './scripts.js';
import type { ImportsBridge } from './imports.js';
import type { VaultExportBridge } from './vaultExport.js';
import type { AssistantsBridge } from './assistants.js';

export type Platform =
  | 'aix'
  | 'android'
  | 'darwin'
  | 'freebsd'
  | 'haiku'
  | 'linux'
  | 'openbsd'
  | 'sunos'
  | 'win32'
  | 'cygwin'
  | 'netbsd';

export interface SettingsBridge {
  get: () => Promise<Settings>;
  set: (patch: SettingsPatch) => Promise<Settings>;
}

export interface SystemBridge {
  platform: Platform;
  safeMode: boolean;
  appInfo: () => Promise<{
    name: string;
    version: string;
  }>;
  prefersDark: () => Promise<boolean>;
  openExternal: (url: string) => Promise<void>;
  listFonts: () => Promise<string[]>;
  openDefaultAppsPreferences: () => Promise<void>;
  diagnostics: () => Promise<{
    sessionId: string;
    startedAt: string;
    logFilePath: string;
    logPreview: string;
    appDataDir: string;
    electronUserDataDir: string;
  }>;
  logEvent: (event: string, context?: Record<string, unknown>) => Promise<void>;
  prepareForUninstall: () => Promise<{ scheduled: true; deletedPaths: string[] }>;
  /**
   * Calls `listener` when the window is about to close, which waits for the answer: false keeps it
   * open. Missing outside Electron. Returns the unsubscribe function.
   */
  onWindowClosing?: (listener: () => Promise<boolean>) => () => void;
}

export interface DocumentsBridge {
  openMarkdownFile: () => Promise<DocumentOperationResult | null>;
  openDocumentAtPath: (filePath: string) => Promise<DocumentOperationResult | null>;
  loadDocument: (summary: DocumentSummary) => Promise<DocumentSession | null>;
  saveDocument: (input: DocumentSaveRequest) => Promise<DocumentOperationResult>;
  importAsset: (input: DocumentAssetImportRequest) => Promise<DocumentAssetImportResult>;
  listWorkspaceTree: (documentPath: string) => Promise<WorkspaceNode[]>;
  createWorkspaceFile: (documentPath: string, name: string) => Promise<WorkspaceCreateEntryResult>;
  createWorkspaceFolder: (documentPath: string, name: string) => Promise<WorkspaceCreateEntryResult>;
  watchWorkspaceTree: (documentPath: string, onChange: () => void) => () => void;
  onOpenFileRequest: (onOpenFile: (filePath: string) => void) => () => void;
}

export interface ExportsBridge {
  exportPdf: (input: PdfExportRequest) => Promise<PdfExportResult>;
  /** Asks where to save a PNG or SVG and writes it there. */
  exportImage: (input: ImageExportRequest) => Promise<ImageExportResult>;
}

export interface DokuBridge {
  settings: SettingsBridge;
  system: SystemBridge;
  documents: DocumentsBridge;
  exports: ExportsBridge;
  vault: VaultBridge;
  index: IndexBridge;
  /** The vault's automations; absent in a window without them (tests, older preloads). */
  scripts?: ScriptsBridge;
  /** Import from other apps; absent in a window without it (tests, older preloads). */
  imports?: ImportsBridge;
  /** Export of the vault as Markdown or a website; absent in a window without it. */
  vaultExport?: VaultExportBridge;
  /** AI assistants on this computer; absent in a window without them (tests, older preloads). */
  assistants?: AssistantsBridge;
}

declare global {
  interface Window {
    doku: DokuBridge;
  }
}
