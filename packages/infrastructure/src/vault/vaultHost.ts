/**
 * Typed request/response protocol between the main process and the process
 * that owns the VaultService (PRD V2.4.1; PLAN K1.2).
 *
 * The index runs in an Electron `utilityProcess` so a large first pass never
 * blocks the main process; when that process cannot start, the same service
 * runs in-process. Both sides share `dispatchVaultRequest`, so behaviour is
 * identical whichever host runs it.
 */
import type {
  BacklinkHit,
  IndexStatus,
  LinkMentionRequest,
  LinkResolution,
  NoteDetail,
  NoteSummary,
  RenamePlan,
  RenameResult,
  SearchHit,
  UnlinkedHit,
  VaultChange,
} from '@doku/application';
import type { WorkspaceNode } from '@doku/schemas';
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
  resolveLinks: { args: [from: string, links: { kind: string; target: string }[]]; result: LinkResolution[] };
  linkMention: { args: [request: LinkMentionRequest]; result: void };
  planRename: { args: [from: string, to: string]; result: RenamePlan };
  rename: { args: [from: string, to: string]; result: RenameResult };
  search: { args: [query: string, limit: number]; result: SearchHit[] };
  tree: { args: []; result: WorkspaceNode[] };
  createEntry: {
    args: [parent: string, name: string, kind: 'markdown' | 'directory'];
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
    case 'excerpt':
      return service.excerpt(args[0] as string, args[1] as { heading?: string | null; blockId?: string | null });
    case 'resolveLinks':
      return service.resolveLinks(args[0] as string, args[1] as { kind: string; target: string }[]);
    case 'linkMention':
      return service.linkMention(args[0] as LinkMentionRequest);
    case 'planRename':
      return service.planRename(args[0] as string, args[1] as string);
    case 'rename':
      return service.rename(args[0] as string, args[1] as string);
    case 'search':
      return service.search(args[0] as string, args[1] as number);
    case 'tree':
      return service.tree();
    case 'createEntry':
      return service.createEntry(
        args[0] as string,
        args[1] as string,
        args[2] as 'markdown' | 'directory',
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
