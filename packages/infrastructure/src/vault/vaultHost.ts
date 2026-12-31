/**
 * Typed request/response protocol between the main process and the process
 * that owns the VaultService (PRD V2.4.1; PLAN K1.2).
 *
 * The index runs in an Electron `utilityProcess` so a large first pass never
 * blocks the main process; when that process cannot start, the same service
 * runs in-process. Both sides share `dispatchVaultRequest`, so behaviour is
 * identical whichever host runs it.
 */
import { isAbsolute, relative, sep } from 'node:path';
import type {
  BacklinkHit,
  IndexStatus,
  BlockIdAssignRequest,
  CardReviewRequest,
  PdfHighlightAddRequest,
  PdfHighlightRemoveRequest,
  HistoryListResponse,
  HistoryVersionRequest,
  TrashEntryData,
  PdfHighlightsResponse,
  CardScheduleData,
  CardsRequest,
  CardsResponse,
  GraphData,
  JournalEntry,
  LinkMentionRequest,
  LinkResolution,
  NoteDetail,
  NoteSummary,
  RenamePlan,
  RenameResult,
  ReplacePlan,
  ReplaceResult,
  NoteSearchResult,
  NoteWarning,
  PropertyCatalog,
  TagCount,
  TaggedNote,
  TaskItem,
  TaskSetRequest,
  PlanningSetRequest,
  PropertySetRequest,
  QueryRequest,
  QueryResponse,
  SavedView,
  Transclusion,
  UnlinkedHit,
  VaultConfig,
  VaultChange,
} from '@doku/application';
import type { WorkspaceNode } from '@doku/schemas';
import { isCanvasPath } from '@doku/domain';
import { VaultError, VaultService, type OpenedVault } from './VaultService.js';

/** Every call the host accepts, with its arguments and result. */
export interface VaultMethods {
  open: { args: [rootPath: string]; result: OpenedVault };
  close: { args: []; result: void };
  current: { args: []; result: OpenedVault | null };
  status: { args: []; result: IndexStatus };
  getNote: { args: [path: string]; result: NoteDetail | null };
  listNotes: {
    args: [filter: { folder?: string; tag?: string; limit: number; offset: number }];
    result: NoteSummary[];
  };
  backlinks: { args: [path: string]; result: BacklinkHit[] };
  unlinked: { args: [path: string]; result: UnlinkedHit[] };
  vocabulary: {
    args: [];
    result: { tags: { name: string; count: number }[]; propertyKeys: { name: string; count: number }[] };
  };
  blocks: { args: [query: string, limit: number]; result: { id: string; path: string; title: string; text: string }[] };
  excerpt: {
    args: [path: string, focus: { heading?: string | null; blockId?: string | null }];
    result: { path: string; title: string; text: string };
  };
  transclude: {
    args: [path: string, focus: { heading?: string | null; blockId?: string | null }];
    result: Transclusion | null;
  };
  resolveLinks: { args: [from: string, links: { kind: string; target: string }[]]; result: LinkResolution[] };
  linkMention: { args: [request: LinkMentionRequest]; result: void };
  read: { args: [path: string]; result: { path: string; title: string; content: string } };
  openJournal: { args: [date: string, locale?: string]; result: { path: string; created: boolean } };
  setTask: { args: [request: TaskSetRequest]; result: { content: string } };
  setProperty: { args: [request: PropertySetRequest]; result: { content: string } };
  setPlanning: { args: [request: PlanningSetRequest]; result: { content: string } };
  planRename: { args: [from: string, to: string]; result: RenamePlan };
  rename: { args: [from: string, to: string]; result: RenameResult };
  planReplace: { args: [query: string, replacement: string]; result: ReplacePlan };
  replace: { args: [query: string, replacement: string, paths: string[] | null]; result: ReplaceResult };
  search: { args: [query: string, limit: number]; result: NoteSearchResult[] };
  tags: { args: []; result: TagCount[] };
  tagged: { args: [tag: string]; result: TaggedNote[] };
  properties: { args: []; result: PropertyCatalog };
  warnings: { args: []; result: NoteWarning[] };
  tasks: { args: []; result: TaskItem[] };
  journals: { args: []; result: JournalEntry[] };
  graph: { args: []; result: GraphData };
  cards: { args: [request: CardsRequest]; result: CardsResponse };
  reviewCard: { args: [request: CardReviewRequest]; result: CardScheduleData };
  assignBlockId: { args: [request: BlockIdAssignRequest]; result: { id: string; content: string } };
  setAside: { args: [path: string]; result: { path: string } };
  readPdf: { args: [path: string]; result: Uint8Array };
  pdfHighlights: { args: [path: string]; result: PdfHighlightsResponse };
  addPdfHighlight: { args: [request: PdfHighlightAddRequest]; result: { id: string; note: string } };
  removePdfHighlight: { args: [request: PdfHighlightRemoveRequest]; result: void };
  historyEnable: { args: [request: { enabled: boolean; autoCommit: boolean; root: string | null }]; result: void };
  historyRecord: { args: [path: string, keep?: boolean]; result: void };
  historyList: { args: [path: string]; result: HistoryListResponse };
  historyRead: { args: [request: HistoryVersionRequest]; result: { content: string } };
  historyRestore: { args: [request: HistoryVersionRequest]; result: { content: string } };
  trashPut: { args: [path: string]; result: TrashEntryData };
  trashList: { args: []; result: TrashEntryData[] };
  trashRestore: { args: [id: string]; result: { path: string } };
  trashPurge: { args: [id: string | null]; result: void };
  query: { args: [request: QueryRequest]; result: QueryResponse };
  views: { args: []; result: SavedView[] };
  tree: { args: []; result: WorkspaceNode[] };
  config: { args: []; result: VaultConfig };
  scripts: { args: []; result: { file: string; source: string | null; size: number }[] };
  scriptTarget: { args: [path: string]; result: { path: string; exists: boolean } };
  scriptWrite: { args: [path: string, content: string]; result: { created: boolean } };
  templateRender: { args: [name: string, vars: Record<string, string | number | boolean>, locale: string]; result: string };
  createEntry: {
    args: [parent: string, name: string, kind: 'markdown' | 'canvas' | 'directory', content?: string, locale?: string];
    result: string;
  };
}

export type VaultMethod = keyof VaultMethods;

export interface VaultRequestMessage {
  type: 'request';
  id: number;
  method: VaultMethod;
  args: unknown[];
}

export type VaultHostMessage =
  | { type: 'response'; id: number; ok: true; result: unknown }
  | { type: 'response'; id: number; ok: false; code: string }
  | { type: 'status'; status: IndexStatus }
  | { type: 'change'; change: VaultChange };

/** What the main process talks to, wherever the service runs. */
export interface VaultHost {
  call<M extends VaultMethod>(method: M, ...args: VaultMethods[M]['args']): Promise<VaultMethods[M]['result']>;
  onStatus(listener: (status: IndexStatus) => void): () => void;
  onChange(listener: (change: VaultChange) => void): () => void;
  dispose(): Promise<void>;
}

/** Keeps what the file says now: a note as a version the thinning spares, a canvas in a copy beside it. False outside the open vault. */
export async function keepNoteVersion(host: Pick<VaultHost, 'call'>, filePath: string): Promise<boolean> {
  const vault = await host.call('current');
  const path = vault ? relative(vault.rootPath, filePath) : '';
  if (!path || path.startsWith('..') || isAbsolute(path)) return false;
  const inVault = path.split(sep).join('/');
  await (isCanvasPath(inVault) ? host.call('setAside', inVault) : host.call('historyRecord', inVault, true));
  return true;
}

/** Runs one request against the service. Errors carry a `VaultErrorCode`. */
export async function dispatchVaultRequest(
  service: VaultService,
  method: VaultMethod,
  args: unknown[],
): Promise<unknown> {
  switch (method) {
    case 'open':
      return (await service.open(args[0] as string)).vault;
    case 'close':
      return service.close();
    case 'current':
      return service.current();
    case 'status':
      return service.status();
    case 'getNote':
      return service.getNote(args[0] as string);
    case 'listNotes':
      return service.listNotes(args[0] as VaultMethods['listNotes']['args'][0]);
    case 'backlinks':
      return service.backlinks(args[0] as string);
    case 'unlinked':
      return service.unlinked(args[0] as string);
    case 'vocabulary':
      return service.vocabulary();
    case 'blocks':
      return service.blocks(args[0] as string, args[1] as number);
    case 'transclude':
      return service.transclude(args[0] as string, args[1] as { heading?: string | null; blockId?: string | null });
    case 'excerpt':
      return service.excerpt(args[0] as string, args[1] as { heading?: string | null; blockId?: string | null });
    case 'resolveLinks':
      return service.resolveLinksWithCanvases(args[0] as string, args[1] as { kind: string; target: string }[]);
    case 'linkMention':
      return service.linkMention(args[0] as LinkMentionRequest);
    case 'read':
      return service.read(args[0] as string);
    case 'openJournal':
      return service.openJournal(args[0] as string, args[1] as string | undefined);
    case 'setTask':
      return service.setTask(args[0] as TaskSetRequest);
    case 'setProperty':
      return service.setProperty(args[0] as PropertySetRequest);
    case 'setPlanning':
      return service.setPlanning(args[0] as PlanningSetRequest);
    case 'planRename':
      return service.planRename(args[0] as string, args[1] as string);
    case 'rename':
      return service.rename(args[0] as string, args[1] as string);
    case 'planReplace':
      return service.planReplace(args[0] as string, args[1] as string);
    case 'replace':
      return service.replace(args[0] as string, args[1] as string, args[2] as string[] | null);
    case 'search':
      return service.searchNotes(args[0] as string, args[1] as number);
    case 'tags':
      return service.tags();
    case 'tagged':
      return service.tagged(args[0] as string);
    case 'properties':
      return service.properties();
    case 'warnings':
      return service.warnings();
    case 'tasks':
      return service.tasks();
    case 'journals':
      return service.journals();
    case 'graph':
      return service.graph();
    case 'cards':
      return service.cards(args[0] as CardsRequest);
    case 'reviewCard':
      return service.reviewCard(args[0] as CardReviewRequest);
    case 'assignBlockId':
      return service.assignBlockId(args[0] as BlockIdAssignRequest);
    case 'setAside':
      return service.setAside(args[0] as string);
    case 'readPdf':
      return service.readPdf(args[0] as string);
    case 'pdfHighlights':
      return service.pdfHighlights(args[0] as string);
    case 'addPdfHighlight':
      return service.addPdfHighlight(args[0] as PdfHighlightAddRequest);
    case 'removePdfHighlight':
      return service.removePdfHighlight(args[0] as PdfHighlightRemoveRequest);
    case 'historyEnable': {
      const request = args[0] as { enabled: boolean; autoCommit: boolean; root: string | null };
      return service.historyEnable(request.enabled, request.autoCommit, request.root);
    }
    case 'historyRecord':
      return service.historyRecord(args[0] as string, args[1] === true);
    case 'historyList':
      return service.historyList(args[0] as string);
    case 'historyRead':
      return service.historyRead(args[0] as HistoryVersionRequest);
    case 'historyRestore':
      return service.historyRestore(args[0] as HistoryVersionRequest);
    case 'trashPut':
      return service.trashPut(args[0] as string);
    case 'trashList':
      return service.trashList();
    case 'trashRestore':
      return service.trashRestore(args[0] as string);
    case 'trashPurge':
      return service.trashPurge(args[0] as string | null);
    case 'query':
      return service.query(args[0] as QueryRequest);
    case 'views':
      return service.views();
    case 'tree':
      return service.tree();
    case 'config':
      return service.config();
    case 'scripts':
      return service.scripts();
    case 'scriptTarget':
      return service.scriptTarget(args[0] as string);
    case 'scriptWrite':
      return service.scriptWrite(args[0] as string, args[1] as string);
    case 'templateRender':
      return service.templateRender(args[0] as string, args[1] as Record<string, string | number | boolean>, args[2] as string);
    case 'createEntry':
      return service.createEntry(
        args[0] as string,
        args[1] as string,
        args[2] as 'markdown' | 'directory',
        args[3] as string | undefined,
        args[4] as string | undefined,
      );
    default:
      throw new VaultError('index-failed');
  }
}

export function errorCodeOf(error: unknown): string {
  return error instanceof VaultError ? error.code : 'index-failed';
}

/** Host that runs the service in the calling process (fallback, tests). */
export class InProcessVaultHost implements VaultHost {
  private readonly statusListeners = new Set<(status: IndexStatus) => void>();
  private readonly changeListeners = new Set<(change: VaultChange) => void>();
  readonly service: VaultService;

  constructor(options: { useCache?: boolean; watch?: boolean } = {}) {
    this.service = new VaultService({
      ...options,
      onStatus: (status) => this.statusListeners.forEach((listener) => listener(status)),
      onChange: (change) => this.changeListeners.forEach((listener) => listener(change)),
    });
  }

  async call<M extends VaultMethod>(
    method: M,
    ...args: VaultMethods[M]['args']
  ): Promise<VaultMethods[M]['result']> {
    try {
      return (await dispatchVaultRequest(this.service, method, args)) as VaultMethods[M]['result'];
    } catch (error) {
      throw new VaultError(errorCodeOf(error) as VaultError['code']);
    }
  }

  onStatus(listener: (status: IndexStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  onChange(listener: (change: VaultChange) => void): () => void {
    this.changeListeners.add(listener);
    return () => this.changeListeners.delete(listener);
  }

  async dispose(): Promise<void> {
    await this.service.close();
  }
}
