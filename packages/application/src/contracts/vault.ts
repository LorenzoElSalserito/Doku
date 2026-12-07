/**
 * Vault and index contracts (PRD V2.3, V2.4; PLAN K1.3).
 *
 * The renderer never touches the disk: everything here travels through the
 * preload bridge (`window.doku.vault`, `window.doku.index`) and is validated
 * in the main process with the schemas in `@doku/schemas`. Paths inside a
 * vault are vault-relative with `/` separators.
 */
import type {
  BlockSearchRequest,
  IndexSearchRequest,
  LinkMentionRequest,
  LinkResolveRequest,
  NoteExcerptRequest,
  NoteListFilter,
  NoteRenameRequest,
  VaultCreateEntryRequest,
  VaultInfo,
  VaultSettings,
  WorkspaceNode,
} from '@doku/schemas';

export type {
  BlockSearchRequest,
  IndexSearchRequest,
  LinkMentionRequest,
  LinkResolveRequest,
  NoteExcerptRequest,
  NoteListFilter,
  NoteRenameRequest,
  VaultCreateEntryRequest,
  VaultInfo,
  VaultSettings,
};

/** Lifecycle of the index of the open vault. */
export type IndexState = 'idle' | 'loading-cache' | 'indexing' | 'ready' | 'error';

/** Snapshot pushed to the renderer on every change of the index. */
export interface IndexStatus {
  state: IndexState;
  /** Notes processed in the current pass (equals `totalNotes` when ready). */
  indexedNotes: number;
  totalNotes: number;
  counts: {
    notes: number;
    tags: number;
    openTasks: number;
    /** Notes indexed with a warning (malformed front matter). */
    warnings: number;
  };
  /** Readable, already-localizable error code, or null. */
  error: VaultErrorCode | null;
  /** Duration of the last full pass in ms, or null while running. */
  lastPassMs: number | null;
  /** Where the last pass came from. */
  source: 'scan' | 'cache' | null;
}

const VAULT_ERROR_CODES = [
  'not-found',
  'not-a-directory',
  'permission-denied',
  'outside-vault',
  'no-vault-open',
  'already-exists',
  'invalid-name',
  'invalid-request',
  'index-failed',
  'stale-content',
] as const;

/** Error codes the renderer maps to dictionary strings. */
export type VaultErrorCode = (typeof VAULT_ERROR_CODES)[number];

/** One note as listed by the index. */
export interface NoteSummary {
  path: string;
  title: string;
  aliases: string[];
  tags: string[];
  openTasks: number;
  mtimeMs: number;
  size: number;
}

/** Full detail of one indexed note. */
export interface NoteDetail extends NoteSummary {
  headings: { level: number; text: string; slug: string; line: number }[];
  properties: { key: string; value: unknown; type: string; source: string; line: number }[];
  links: {
    kind: string;
    target: string;
    heading: string | null;
    blockId: string | null;
    alias: string | null;
    line: number;
  }[];
  blockCount: number;
  warnings: { code: string; line: number; message: string }[];
}

/** A note that links to the queried one. */
export interface BacklinkHit {
  sourcePath: string;
  sourceTitle: string;
  line: number;
  /** Text of the block that holds the link (whitespace collapsed, shortened). */
  context?: string;
}

/** A mention of the queried note's title or alias that is not a link (PRD V2.5.2). */
export interface UnlinkedHit {
  sourcePath: string;
  sourceTitle: string;
  line: number;
  start: number;
  end: number;
  /** The mention as written. */
  text: string;
  /** The line around the mention. */
  context: string;
}

/** Where a link goes (mirror of the domain `LinkResolution`). */
export type LinkResolution =
  | { status: 'resolved'; path: string }
  | { status: 'ambiguous'; candidates: string[] }
  | { status: 'missing' };

/** Files a rename or move would rewrite, before anything is written. */
export interface RenamePlan {
  from: string;
  to: string;
  /** One entry per note whose text changes (the moved note included when its own links change). */
  files: { path: string; title: string; links: number }[];
}

/** Outcome of a rename or move. */
export interface RenameResult {
  /** Absolute host path of the note after the operation. */
  path: string;
  /** Vault-relative paths of the rewritten notes. */
  updated: string[];
  /** Vault-relative folder where the copies taken before writing were stored. */
  snapshot: string | null;
}

export interface SearchHit {
  path: string;
  title: string;
  score: number;
}

/** Files changed on disk, pushed after the index has absorbed them. */
export interface VaultChange {
  added: string[];
  changed: string[];
  removed: string[];
}

export interface VaultBridge {
  /** Opens a folder as vault and starts indexing. Rejects with a `VaultErrorCode`. */
  open(rootPath: string): Promise<VaultInfo>;
  /** Native folder picker, then `open`. Null when the user cancels. */
  openWithDialog(): Promise<VaultInfo | null>;
  close(): Promise<void>;
  current(): Promise<VaultInfo | null>;
  recent(): Promise<VaultInfo[]>;
  /** Folder tree of the open vault (same shape as the v1 explorer). */
  tree(): Promise<WorkspaceNode[]>;
  /** Creates a note or folder inside the vault; returns its absolute path. */
  createEntry(request: VaultCreateEntryRequest): Promise<{ path: string }>;
  /** Files and link counts a rename or move would rewrite. */
  planRename(request: NoteRenameRequest): Promise<RenamePlan>;
  /** Copies the files it touches into `.doku/history/`, rewrites the links, then moves the note. */
  rename(request: NoteRenameRequest): Promise<RenameResult>;
  /** Rewrites one unlinked mention as a wikilink; rejects with `stale-content` when the text moved. */
  linkMention(request: LinkMentionRequest): Promise<void>;
  onChange(listener: (change: VaultChange) => void): () => void;
}

export interface IndexBridge {
  status(): Promise<IndexStatus>;
  getNote(path: string): Promise<NoteDetail | null>;
  listNotes(filter?: NoteListFilter): Promise<NoteSummary[]>;
  backlinks(path: string): Promise<BacklinkHit[]>;
  unlinked(path: string): Promise<UnlinkedHit[]>;
  /** Tags and property keys of the vault, most used first. */
  vocabulary(): Promise<{ tags: { name: string; count: number }[]; propertyKeys: { name: string; count: number }[] }>;
  /** Blocks with an id whose text or id contains the query. */
  blocks(request: BlockSearchRequest): Promise<{ id: string; path: string; title: string; text: string }[]>;
  /** Opening text of a note, of the section under `heading`, or of block `blockId`. */
  excerpt(request: NoteExcerptRequest): Promise<{ path: string; title: string; text: string }>;
  resolveLinks(request: LinkResolveRequest): Promise<LinkResolution[]>;
  search(request: IndexSearchRequest): Promise<SearchHit[]>;
  onStatus(listener: (status: IndexStatus) => void): () => void;
}

/** Error thrown across IPC: `message` carries the code. */
export function isVaultErrorCode(value: unknown): value is VaultErrorCode {
  return (VAULT_ERROR_CODES as readonly unknown[]).includes(value);
}

/** Pulls a `VaultErrorCode` out of an IPC rejection (`Error invoking remote method ...: Error: <code>`). */
export function vaultErrorCodeOf(error: unknown): VaultErrorCode {
  const message = error instanceof Error ? error.message : String(error);
  const code = message.split(/[:\s]/).reverse().find(isVaultErrorCode);
  return code ?? 'index-failed';
}

export const EMPTY_INDEX_STATUS: IndexStatus = {
  state: 'idle',
  indexedNotes: 0,
  totalNotes: 0,
  counts: { notes: 0, tags: 0, openTasks: 0, warnings: 0 },
  error: null,
  lastPassMs: null,
  source: null,
};
