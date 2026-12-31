/**
 * Vault and index contracts (PRD V2.3, V2.4; PLAN K1.3).
 *
 * The renderer never touches the disk: everything here travels through the
 * preload bridge (`window.doku.vault`, `window.doku.index`) and is validated
 * in the main process with the schemas in `@doku/schemas`. Paths inside a
 * vault are vault-relative with `/` separators.
 */
import type {
  PdfHighlightAddRequest,
  PdfHighlightRemoveRequest,
  HistoryListResponse,
  HistoryVersionRequest,
  TrashEntryData,
  PdfHighlightsResponse,
  BlockIdAssignRequest,
  BlockSearchRequest,
  CardReviewRequest,
  CardsRequest,
  IndexSearchRequest,
  JournalOpenRequest,
  LinkMentionRequest,
  LinkResolveRequest,
  NoteExcerptRequest,
  NoteListFilter,
  NoteRenameRequest,
  PlanningSetRequest,
  PropertySetRequest,
  QueryRequest,
  TagPageRequest,
  TaskSetRequest,
  VaultCreateEntryRequest,
  VaultReplaceRequest,
  VaultInfo,
  VaultSettings,
  WorkspaceNode,
} from '@doku/schemas';

export type {
  PdfHighlightAddRequest,
  PdfHighlightRemoveRequest,
  HistoryListResponse,
  HistoryVersionRequest,
  TrashEntryData,
  PdfHighlightsResponse,
  BlockIdAssignRequest,
  BlockSearchRequest,
  CardReviewRequest,
  CardsRequest,
  IndexSearchRequest,
  JournalOpenRequest,
  LinkMentionRequest,
  LinkResolveRequest,
  NoteExcerptRequest,
  NoteListFilter,
  NoteRenameRequest,
  PlanningSetRequest,
  PropertySetRequest,
  QueryRequest,
  TagPageRequest,
  TaskSetRequest,
  VaultCreateEntryRequest,
  VaultReplaceRequest,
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
  /** Blocks of the queried note the links of that line point to, if any (`((id))`, `[[Note#^id]]`). */
  blockIds?: string[];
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

/** One line of a note that matches a search, with the ranges to highlight. */
export interface SearchMatch {
  /** 0-based line in the file. */
  line: number;
  /** The line, cut around the matches when long (`ranges` refer to this text). */
  text: string;
  ranges: [number, number][];
}

/** A note found by the vault search (PRD V2.9), with its matching lines. */
export interface NoteSearchResult extends SearchHit {
  matches: SearchMatch[];
  /** Matching lines in the note; `matches` holds the first few. */
  matchCount: number;
}

/** What a vault replace would change, per note; nothing is written yet. */
export interface ReplacePlan {
  files: {
    path: string;
    title: string;
    /** Occurrences in the note. */
    count: number;
    /** The first changed lines, before and after. */
    changes: { line: number; before: string; after: string }[];
  }[];
}

export interface ReplaceResult {
  updated: string[];
  count: number;
  /** Vault-relative folder holding the copies taken before writing. */
  snapshot: string | null;
}

/** Property value types (mirror of the domain `PropertyType`, PRD V2.3.3). */
export type PropertyValueType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'list'
  | 'link'
  | 'linkList';

/** A tag or tag ancestor with the notes that carry it or a descendant (PRD V2.8.2). */
export interface TagCount {
  name: string;
  count: number;
}

/** Markdown an embed shows, with its note (PRD V2.6.3). */
export interface Transclusion {
  path: string;
  title: string;
  markdown: string;
}

/** A note on a tag page: whether the note itself is tagged, and its tagged blocks. */
export interface TaggedNote {
  path: string;
  title: string;
  /** Tagged in front matter, or by a tag outside any block. */
  noteTagged: boolean;
  blocks: { line: number; text: string }[];
}

/** One property key of the vault, for the Properties pane (PRD V2.8.1). */
export interface PropertyKeyInfo {
  /** Normalized key (`Due Date` → `due-date`). */
  id: string;
  /** The key as most often written. */
  key: string;
  /** Type inferred over every value in the vault. */
  type: PropertyValueType;
  /** Notes that use the key. */
  count: number;
  /** Most used values, for completion. */
  values: { value: string; count: number }[];
}

/** Problem in the vault's `.doku/config.json` property schema. */
export type PropertySchemaProblem =
  | { code: 'invalid-json' }
  | { code: 'invalid-shape' }
  | { code: 'unknown-type'; key: string; type: string }
  | { code: 'invalid-entry'; key: string };

/** Property keys and the optional schema of the open vault. */
export interface PropertyCatalog {
  keys: PropertyKeyInfo[];
  /** Keys declared in `.doku/config.json`, by normalized key. */
  schema: { id: string; key: string; type: PropertyValueType; values: string[] | null }[];
  schemaProblems: PropertySchemaProblem[];
}

/** A note indexed with a warning (malformed front matter). */
export interface NoteWarning {
  path: string;
  title: string;
  line: number;
  code: string;
}

/** Files changed on disk, pushed after the index has absorbed them. */
export interface VaultChange {
  added: string[];
  changed: string[];
  removed: string[];
  /** Written, moved or gone, and not a note: a canvas, a PDF, a picture, a folder. Left out when there is none. */
  others?: string[];
}

/** What the vault's own `.doku/config.json` sets for every note. */
export interface VaultConfig {
  /** How notes open when they say nothing (PRD V2.6.1); null for the app default. */
  defaultMode: 'outline' | 'document' | null;
  /** File name pattern of daily notes (`journal.format`, PRD V2.7): `yyyy`, `MM`, `dd`. */
  journalFormat: string;
  /** Marker a plain block gets with Ctrl/Cmd+Enter: `TODO` (todo) or `LATER` (now). */
  taskWorkflow: 'todo' | 'now';
}

/** A note as the graph view shows it (PRD V2.13). Tags are normalized, without `#`. */
export interface GraphNoteData {
  path: string;
  title: string;
  tags: string[];
  /** A daily note of the journal. */
  journal: boolean;
}

/** Every note of the vault and the links between notes, resolved to paths. */
export interface GraphData {
  notes: GraphNoteData[];
  links: { from: string; to: string }[];
}

/** Where a card stands after its last review (SM-2, PRD V2.12). */
export interface CardScheduleData {
  repetitions: number;
  /** Days until the next review. */
  interval: number;
  ease: number;
  /** Next review day (ISO). */
  due: string;
  lastReviewed: string;
  lapses: number;
}

/** A flashcard: a block tagged `#card`, its children as the back. */
export interface CardItem {
  path: string;
  /** Title of the note. */
  title: string;
  /** Block id, null until the first review gives it one. */
  id: string | null;
  /** 0-based first line of the block and its text, sent back to give it an id. */
  line: number;
  lineText: string;
  /** Markdown of the front (without the card tag) and of the back (the child blocks). */
  front: string;
  back: string;
  /** Tags of the block and of the blocks above it, `card` aside. */
  tags: string[];
  /** Null for a card never reviewed. */
  schedule: CardScheduleData | null;
}

/** The deck: every card, or those a `{{cards …}}` query keeps; query errors come back as values. */
export type CardsResponse =
  | { ok: true; today: string; cards: CardItem[] }
  | { ok: false; error: QueryErrorInfo };

/** An open task of the vault (PRD V2.8.3), as the Agenda and the calendar show it. */
export interface TaskItem {
  path: string;
  title: string;
  /** 0-based first line of the block. */
  line: number;
  /** That line as written (sent back with `setTask`). */
  lineText: string;
  /** Block text without marker, priority and dates (cut at 200 characters). */
  text: string;
  marker: 'TODO' | 'DOING' | 'DONE' | 'LATER' | 'NOW' | 'WAITING' | 'IN-PROGRESS' | 'CANCELED' | 'CANCELLED';
  priority: 'A' | 'B' | 'C' | null;
  /** ISO dates (`YYYY-MM-DD`). */
  scheduled: string | null;
  deadline: string | null;
  /** Tags of the block and of its note. */
  tags: string[];
}

/** A property value as queries return it (mirror of the domain `PropertyValue`). */
export type QueryValue = string | number | boolean | null | QueryValue[];

/** One result of a query (PRD V2.10): a note, or a block with its breadcrumb. */
export interface QueryRowItem {
  kind: 'note' | 'block';
  path: string;
  title: string;
  /** 0-based line of the block, null for a note. */
  line: number | null;
  /** First line of a task block as written (sent back with `setTask` / `setPlanning`). */
  lineText: string | null;
  text: string | null;
  breadcrumb: string[];
  /** Properties plus `title`, `path`, `tags`, `created`, `modified`, `text`, `task`, `priority`, `scheduled`, `deadline`. */
  values: Record<string, QueryValue>;
  /** Day the row sits on in a calendar view (ISO). */
  date: string | null;
  /** First image of the note as written in it. */
  image: string | null;
}

/** How a query asks to be shown. */
export interface QueryShape {
  from: 'notes' | 'blocks' | 'tasks' | 'cards';
  view: 'list' | 'table' | 'kanban' | 'calendar' | 'gallery';
  group: string | null;
  columns: string[];
  title: string | null;
  dateField: string | null;
  sort: { field: string; dir: 'asc' | 'desc' }[];
}

/** A query's error: a code the renderer localizes, with line and column (1-based, in the query text). */
export interface QueryErrorInfo {
  code: string;
  detail: string | null;
  line: number;
  column: number;
}

export type QueryResponse =
  | { ok: true; query: QueryShape; rows: QueryRowItem[]; total: number }
  | { ok: false; error: QueryErrorInfo };

/** A saved view: a note made of one query (PRD V2.10.3). */
export interface SavedView {
  path: string;
  title: string;
}

/** A daily note: its date (ISO) and vault-relative path. */
export interface JournalEntry {
  date: string;
  path: string;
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
  /** The open vault's `.doku/config.json` settings. */
  config(): Promise<VaultConfig>;
  /** Creates a note or folder inside the vault; returns its absolute path. */
  createEntry(request: VaultCreateEntryRequest): Promise<{ path: string }>;
  /** Files and link counts a rename or move would rewrite. */
  planRename(request: NoteRenameRequest): Promise<RenamePlan>;
  /** Copies the files it touches into `.doku/history/`, rewrites the links, then moves the note. */
  rename(request: NoteRenameRequest): Promise<RenameResult>;
  /** Rewrites one unlinked mention as a wikilink; rejects with `stale-content` when the text moved. */
  linkMention(request: LinkMentionRequest): Promise<void>;
  /** Lines a replace would change, per note (front matter is never touched). */
  planReplace(request: VaultReplaceRequest): Promise<ReplacePlan>;
  /** Copies every note it touches into `.doku/history/`, then replaces. */
  replace(request: VaultReplaceRequest): Promise<ReplaceResult>;
  /** Text of a note of the vault (journal view), at most 2 MB. */
  read(path: string): Promise<{ path: string; title: string; content: string }>;
  /** The daily note of `date` (ISO), created from `templates/Journal.md` (or empty) when missing. */
  openJournal(request: JournalOpenRequest): Promise<{ path: string; created: boolean }>;
  /**
   * Marks the task on `line` done or open again in a note that is not being
   * edited; rejects with `stale-content` when the line is no longer `text`.
   * Returns the new text of the note.
   */
  setTask(request: TaskSetRequest): Promise<{ content: string }>;
  /** Writes one front matter property of a note (query views), after a copy in `.doku/history/`. Returns the new text. */
  setProperty(request: PropertySetRequest): Promise<{ content: string }>;
  /** Moves or removes the `SCHEDULED`/`DEADLINE` date of a task; rejects with `stale-content` when the line moved. */
  setPlanning(request: PlanningSetRequest): Promise<{ content: string }>;
  /**
   * Gives the block on `line` an id when it has none (` ^id`, or `id::`
   * after code); rejects with `stale-content` when the line is no longer
   * `text`. Returns the id and the new text of the note.
   */
  assignBlockId(request: BlockIdAssignRequest): Promise<{ id: string; content: string }>;
  /** Copies a file that could not be read (a broken canvas) next to it as `.bak`; returns the copy's path. */
  setAside(path: string): Promise<{ path: string }>;
  /** The bytes of a PDF of the vault (PRD V2.15); `invalid-request` for another file or one over 200 MB. */
  readPdf(path: string): Promise<Uint8Array>;
  /** The highlights of a PDF that its annotations note still lists. */
  pdfHighlights(path: string): Promise<PdfHighlightsResponse>;
  /** Adds a highlight and its block in the annotations note next to the PDF; returns its id and the note. */
  addPdfHighlight(request: PdfHighlightAddRequest): Promise<{ id: string; note: string }>;
  /** Removes a highlight and its block. */
  removePdfHighlight(request: PdfHighlightRemoveRequest): Promise<void>;
  /**
   * Keeps a version of a note each time it changes on disk (PRD V2.16), while on; `autoCommit`:
   * this computer allows the open vault's automatic Git commit.
   */
  historyEnable(request: { enabled: boolean; autoCommit: boolean; root: string | null }): Promise<void>;
  /** Keeps the text a note has now as a version (unless it is the newest already). */
  historyRecord(path: string): Promise<void>;
  /** The versions of a note, and its Git commits when the vault is in a repository. */
  historyList(path: string): Promise<HistoryListResponse>;
  /** The text of one version. */
  historyRead(request: HistoryVersionRequest): Promise<{ content: string }>;
  /** Writes a version back over the note (its current text is kept as a version first). */
  historyRestore(request: HistoryVersionRequest): Promise<{ content: string }>;
  /** Moves a file or folder of the vault to its trash. */
  trashPut(path: string): Promise<TrashEntryData>;
  /** What is in the trash, last deleted first. */
  trashList(): Promise<TrashEntryData[]>;
  /** Puts an entry back; returns where (beside its old place when that is taken). */
  trashRestore(id: string): Promise<{ path: string }>;
  /** Deletes an entry for good, or the whole trash with null. */
  trashPurge(id: string | null): Promise<void>;
  /** Records an answer to card `id` in `.doku/cards.json`; returns its new schedule. */
  reviewCard(request: CardReviewRequest): Promise<CardScheduleData>;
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
  /** Markdown an embed shows: block `blockId` with its children, the section under `heading`, or the body; null when missing. */
  transclude(request: NoteExcerptRequest): Promise<Transclusion | null>;
  resolveLinks(request: LinkResolveRequest): Promise<LinkResolution[]>;
  /** Search with operators (`tag:`, `path:`, `"phrase"`, `-word`…), ranked, with matching lines. */
  search(request: IndexSearchRequest): Promise<NoteSearchResult[]>;
  /** Every tag and tag ancestor with its note count, sorted by name. */
  tags(): Promise<TagCount[]>;
  /** Notes and blocks tagged `tag` or a descendant: the tag page (nothing is written). */
  tagged(request: TagPageRequest): Promise<TaggedNote[]>;
  /** Property keys, inferred types, common values and the vault's property schema. */
  properties(): Promise<PropertyCatalog>;
  /** Notes indexed with a warning. */
  warnings(): Promise<NoteWarning[]>;
  /** Every open task of the vault (Agenda, calendar, today's deadlines). */
  tasks(): Promise<TaskItem[]>;
  /** Daily notes of the vault, newest first. */
  journals(): Promise<JournalEntry[]>;
  /** Runs a `{{query …}}` or `doku-query` block; errors come back as values, never as rejections. */
  query(request: QueryRequest): Promise<QueryResponse>;
  /** Notes made of one query, by title. */
  views(): Promise<SavedView[]>;
  /** Notes and the links between them, for the graph view. */
  graph(): Promise<GraphData>;
  /** The flashcards of the vault, with their review state. */
  cards(request: CardsRequest): Promise<CardsResponse>;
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
