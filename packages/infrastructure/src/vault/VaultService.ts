/**
 * The open vault: index, watcher and folder operations (PRD V2.3, V2.4, V2.23;
 * PLAN K1.2–K1.3).
 *
 * Owns: at most one open vault, its IndexBuilder and VaultWatcher, the
 * current IndexStatus, and every path check against the vault root.
 * Exposes: open/close, status, note queries, tree, entry creation, and
 * `status`/`change` events. Runs in the index utility process, or in the
 * main process as fallback; it never knows which.
 * Does not: remember recent vaults (settings, in the IPC channel) or talk IPC.
 */
import { promises as fs } from 'node:fs';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import {
  applyTextEdits,
  createLinkCatalog,
  findUnlinkedMentions,
  linkMentionEdit,
  normalizeVaultPath,
  parseNote,
  planLinkRewrites,
  type TextEdit,
} from '@doku/domain';
import {
  EMPTY_INDEX_STATUS,
  type IndexStatus,
  type LinkResolution,
  type NoteDetail,
  type NoteSummary,
  type RenamePlan,
  type RenameResult,
  type SearchHit,
  type BacklinkHit,
  type UnlinkedHit,
  type VaultChange,
  type VaultErrorCode,
} from '@doku/application';
import type { WorkspaceNode } from '@doku/schemas';
import { IndexBuilder } from '../index/IndexBuilder.js';
import { IndexStore } from '../index/IndexStore.js';
import { toSummary } from '../index/VaultIndex.js';
import { isMarkdownFile } from '../index/vaultScanner.js';
import { VaultWatcher } from '../watcher/VaultWatcher.js';
import { readWorkspaceDirectory } from '../ipc/documentsChannel.js';

export class VaultError extends Error {
  constructor(readonly code: VaultErrorCode) {
    super(code);
    this.name = 'VaultError';
  }
}

export interface OpenedVault {
  rootPath: string;
  name: string;
}

export interface VaultServiceOptions {
  onStatus?: (status: IndexStatus) => void;
  onChange?: (change: VaultChange) => void;
  /** Disable the shard cache (tests, read-only media). */
  useCache?: boolean;
  watch?: boolean;
}

export class VaultService {
  private vault: OpenedVault | null = null;
  private builder: IndexBuilder | null = null;
  private watcher: VaultWatcher | null = null;
  private statusValue: IndexStatus = EMPTY_INDEX_STATUS;
  private generation = 0;
  private changeQueue: Promise<void> = Promise.resolve();

  constructor(private readonly options: VaultServiceOptions = {}) {}

  current(): OpenedVault | null {
    return this.vault;
  }

  status(): IndexStatus {
    return this.statusValue;
  }

  /**
   * Opens `rootPath` (absolute folder) as the vault, replacing any open one.
   * Resolves once the folder is accepted; indexing continues in background
   * and reports through `onStatus`. `ready` resolves when the first pass ends.
   */
  async open(rootPath: string): Promise<{ vault: OpenedVault; ready: Promise<void> }> {
    if (!isAbsolute(rootPath)) throw new VaultError('not-found');
    const root = resolve(rootPath);
    let real: string;
    try {
      real = await fs.realpath(root);
      const stat = await fs.stat(real);
      if (!stat.isDirectory()) throw new VaultError('not-a-directory');
      await fs.access(real, fs.constants.R_OK);
    } catch (error) {
      throw toVaultError(error);
    }

    await this.close();
    const generation = ++this.generation;
    this.vault = { rootPath: real, name: basename(real) || real };
    const builder = new IndexBuilder(real, {
      store: this.options.useCache === false ? null : new IndexStore(real),
      onProgress: (progress) => {
        if (generation !== this.generation) return;
        this.setStatus({
          ...this.statusValue,
          state: 'indexing',
          indexedNotes: progress.indexedNotes,
          totalNotes: progress.totalNotes,
          counts: builder.index.counts(),
        });
      },
    });
    this.builder = builder;
    this.setStatus({ ...EMPTY_INDEX_STATUS, state: 'loading-cache' });

    if (this.options.watch !== false) {
      this.watcher = new VaultWatcher(real, (paths) => this.enqueueChanges(generation, paths));
      try {
        this.watcher.start();
      } catch {
        this.watcher = null; // no watcher: the index still works, just not live
      }
    }

    const ready = builder.build().then(
      (result) => {
        if (generation !== this.generation) return;
        const counts = builder.index.counts();
        this.setStatus({
          state: 'ready',
          indexedNotes: counts.notes,
          totalNotes: counts.notes,
          counts,
          error: null,
          lastPassMs: Math.round(result.durationMs),
          source: result.source,
        });
      },
      () => {
        if (generation !== this.generation) return;
        this.setStatus({ ...this.statusValue, state: 'error', error: 'index-failed' });
      },
    );
    return { vault: this.vault, ready };
  }

  async close(): Promise<void> {
    this.generation += 1;
    this.watcher?.close();
    this.watcher = null;
    const builder = this.builder;
    this.builder = null;
    this.vault = null;
    if (builder) {
      await this.changeQueue.catch(() => undefined);
      await builder.flush();
      builder.dispose();
      this.setStatus(EMPTY_INDEX_STATUS);
    }
  }

  getNote(path: string): NoteDetail | null {
    const record = this.requireBuilder().index.get(this.checkPath(path));
    if (!record) return null;
    return {
      ...toSummary(record),
      headings: record.headings,
      properties: record.properties,
      links: record.links,
      blockCount: record.blockCount,
      warnings: record.warnings,
    };
  }

  listNotes(filter: { folder?: string; tag?: string; limit: number; offset: number }): NoteSummary[] {
    const folder = filter.folder ? this.checkPath(filter.folder) : undefined;
    return this.requireBuilder().index.list({ ...filter, folder });
  }

  /** Backlinks with the text of the block that holds each link. */
  async backlinks(path: string): Promise<BacklinkHit[]> {
    const hits = this.requireBuilder().index.backlinks(this.checkPath(path)).slice(0, MAX_LINK_HITS);
    const notes = new Map<string, ReturnType<typeof parseNote> | null>();
    for (const hit of hits) {
      if (!notes.has(hit.sourcePath)) {
        const source = await this.readNote(hit.sourcePath).catch(() => null);
        notes.set(hit.sourcePath, source === null ? null : parseNote(hit.sourcePath, source));
      }
      const note = notes.get(hit.sourcePath);
      const block = note?.blocks.find((item) => item.startLine <= hit.line && hit.line <= item.endLine);
      if (block) hit.context = shorten(block.text, CONTEXT_LENGTH);
    }
    return hits;
  }

  /** Mentions of the note's title or aliases in other notes that are not links yet. */
  async unlinked(path: string): Promise<UnlinkedHit[]> {
    const index = this.requireBuilder().index;
    const target = index.get(this.checkPath(path));
    if (!target) return [];
    const names = [target.title, ...target.aliases];
    const candidates = new Set<string>();
    for (const name of names) for (const hit of index.search(name, 200)) candidates.add(hit.path);
    candidates.delete(target.path);

    const hits: UnlinkedHit[] = [];
    for (const sourcePath of [...candidates].sort()) {
      const source = await this.readNote(sourcePath).catch(() => null);
      if (source === null) continue;
      const lines = source.split('\n');
      for (const mention of findUnlinkedMentions(source, names)) {
        hits.push({
          sourcePath,
          sourceTitle: index.get(sourcePath)?.title ?? sourcePath,
          ...mention,
          context: around(lines[mention.line] ?? '', mention.start, mention.end),
        });
        if (hits.length >= MAX_LINK_HITS) return hits;
      }
    }
    return hits;
  }

  /**
   * Opening text of a note for the link popover: the block `blockId`, the
   * section under `heading`, or the note from the top (front matter skipped).
   */
  async excerpt(
    path: string,
    focus: { heading?: string | null; blockId?: string | null } = {},
  ): Promise<{ path: string; title: string; text: string }> {
    const notePath = this.checkPath(path);
    const record = this.requireBuilder().index.get(notePath);
    if (!record) throw new VaultError('not-found');
    const source = await this.readNote(notePath);
    const note = parseNote(notePath, source);
    const lines = source.split('\n');
    let text: string;
    const block = focus.blockId ? note.blocks.find((item) => item.id === focus.blockId) : undefined;
    const heading = focus.heading
      ? note.headings.find(
          (item) => item.slug === focus.heading || item.text.toLowerCase() === focus.heading!.toLowerCase(),
        )
      : undefined;
    if (block) {
      text = lines.slice(block.startLine, block.endLine + 1).join('\n');
    } else if (heading) {
      const next = note.headings.find((item) => item.line > heading.line && item.level <= heading.level);
      text = lines.slice(heading.line, next ? next.line : undefined).join('\n');
    } else {
      const bodyStart = note.frontmatter.length > 0 ? frontMatterEnd(lines) : 0;
      text = lines.slice(bodyStart).join('\n');
    }
    return { path: notePath, title: record.title, text: shorten(text.trim(), EXCERPT_LENGTH) };
  }

  vocabulary(): { tags: { name: string; count: number }[]; propertyKeys: { name: string; count: number }[] } {
    return this.requireBuilder().index.vocabulary();
  }

  /** Blocks with an id whose text or id contains `query` (editor completion for `((`). */
  async blocks(query: string, limit: number): Promise<{ id: string; path: string; title: string; text: string }[]> {
    const index = this.requireBuilder().index;
    const needle = query.trim().toLowerCase();
    const found: { id: string; path: string; title: string; text: string }[] = [];
    let read = 0;
    for (const record of index.values()) {
      if (record.blockIds.length === 0) continue;
      if (read >= MAX_BLOCK_FILES || found.length >= limit) break;
      read += 1;
      const source = await this.readNote(record.path).catch(() => null);
      if (source === null) continue;
      for (const block of parseNote(record.path, source).blocks) {
        if (!block.id) continue;
        if (needle && !block.text.toLowerCase().includes(needle) && !block.id.toLowerCase().includes(needle)) continue;
        found.push({ id: block.id, path: record.path, title: record.title, text: shorten(block.text, CONTEXT_LENGTH) });
        if (found.length >= limit) break;
      }
    }
    return found;
  }

  resolveLinks(from: string, links: { kind: string; target: string }[]): LinkResolution[] {
    return this.requireBuilder().index.resolveLinks(this.checkPath(from), links);
  }

  /** Rewrites one listed mention as a wikilink, if the file still has it there. */
  async linkMention(request: {
    source: string;
    target: string;
    line: number;
    start: number;
    end: number;
    text: string;
  }): Promise<void> {
    const index = this.requireBuilder().index;
    const sourcePath = this.checkPath(request.source);
    const targetPath = this.checkPath(request.target);
    if (!index.get(targetPath)) throw new VaultError('not-found');
    const source = await this.readNote(sourcePath);
    const line = source.split('\n')[request.line];
    if (line === undefined || line.slice(request.start, request.end) !== request.text) {
      throw new VaultError('stale-content');
    }
    const edit = linkMentionEdit(request, sourcePath, targetPath, index);
    await writeAtomic(this.hostPath(sourcePath), applyTextEdits(source, [edit]));
    await this.notifyChanged([sourcePath]);
  }

  /** What a rename or move would rewrite; nothing is written. */
  async planRename(from: string, to: string): Promise<RenamePlan> {
    const { fromPath, toPath, edits } = await this.computeRename(from, to);
    const index = this.requireBuilder().index;
    return {
      from: fromPath,
      to: toPath,
      files: [...edits].map(([path, list]) => ({
        path,
        title: index.get(path)?.title ?? path,
        links: list.length,
      })),
    };
  }

  /**
   * Renames or moves a note and rewrites every link to it (and its own
   * relative links). Every file about to change is first copied to
   * `.doku/history/<time>-rename/`; then the texts are written, then the note
   * moves. Nothing is rewritten silently: the renderer shows `planRename` first.
   */
  async rename(from: string, to: string): Promise<RenameResult> {
    const { fromPath, toPath, edits, sources } = await this.computeRename(from, to);
    const vault = this.requireVault();
    const touched = [...new Set([fromPath, ...edits.keys()])];
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const snapshotRel = `.doku/history/${stamp}-rename`;
    for (const path of touched) {
      const copy = join(vault.rootPath, ...snapshotRel.split('/'), ...path.split('/'));
      await fs.mkdir(join(copy, '..'), { recursive: true });
      await fs.copyFile(this.hostPath(path), copy);
    }
    for (const [path, list] of edits) {
      await writeAtomic(this.hostPath(path), applyTextEdits(sources.get(path)!, list));
    }
    const target = this.hostPath(toPath);
    await fs.mkdir(join(target, '..'), { recursive: true });
    await fs.rename(this.hostPath(fromPath), target);
    await this.notifyChanged([fromPath, toPath, ...edits.keys()]);
    return { path: target, updated: [...edits.keys()], snapshot: snapshotRel };
  }

  private async computeRename(
    from: string,
    to: string,
  ): Promise<{ fromPath: string; toPath: string; edits: Map<string, TextEdit[]>; sources: Map<string, string> }> {
    const index = this.requireBuilder().index;
    const fromPath = this.checkPath(from);
    const toPath = this.checkPath(to);
    if (!index.get(fromPath)) throw new VaultError('not-found');
    if (!isMarkdownFile(toPath) || toPath === '' || toPath.split('/').some((part) => part.startsWith('.'))) {
      throw new VaultError('invalid-name');
    }
    if (toPath !== fromPath) {
      const exists = await fs.stat(this.hostPath(toPath)).then(() => true, () => false);
      // A change of case only is a rename of the same file on case-insensitive disks.
      if (exists && toPath.toLowerCase() !== fromPath.toLowerCase()) throw new VaultError('already-exists');
    }

    const after = createLinkCatalog(
      [...index.values()].map((record) => ({
        path: record.path === fromPath ? toPath : record.path,
        title: record.path === fromPath ? undefined : record.title,
        aliases: record.aliases,
        blockIds: record.blockIds,
      })),
    );
    const moves = new Map([[fromPath, toPath]]);
    const edits = new Map<string, TextEdit[]>();
    const sources = new Map<string, string>();
    for (const path of [fromPath, ...index.linkingNotes(fromPath)]) {
      const source = await this.readNote(path);
      const list = planLinkRewrites({
        source,
        sourcePath: path,
        sourcePathAfter: path === fromPath ? toPath : path,
        moves,
        before: index,
        after,
      });
      if (list.length === 0) continue;
      edits.set(path, list);
      sources.set(path, source);
    }
    return { fromPath, toPath, edits, sources };
  }

  private readNote(path: string): Promise<string> {
    return fs.readFile(this.hostPath(path), 'utf-8');
  }

  search(query: string, limit: number): SearchHit[] {
    return this.requireBuilder().index.search(query, limit);
  }

  /** Folder tree of the vault, same shape as the v1 explorer. */
  async tree(): Promise<WorkspaceNode[]> {
    const vault = this.requireVault();
    try {
      return await readWorkspaceDirectory(vault.rootPath, 0);
    } catch (error) {
      throw toVaultError(error);
    }
  }

  /** Creates an empty note or a folder under `parent`; returns its host path. */
  async createEntry(parent: string, rawName: string, kind: 'markdown' | 'directory'): Promise<string> {
    this.requireVault();
    const name = rawName.trim();
    if (!name || name.includes('/') || name.includes('\\') || name === '.' || name === '..') {
      throw new VaultError('invalid-name');
    }
    const parentPath = parent === '' ? '' : this.checkPath(parent);
    const fileName = kind === 'markdown' && !isMarkdownFile(name) ? `${name}.md` : name;
    const relativePath = parentPath ? `${parentPath}/${fileName}` : fileName;
    const target = this.hostPath(relativePath);
    try {
      if (kind === 'directory') await fs.mkdir(target);
      else {
        await fs.mkdir(join(target, '..'), { recursive: true });
        await fs.writeFile(target, '', { encoding: 'utf-8', flag: 'wx' });
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new VaultError('already-exists');
      throw toVaultError(error);
    }
    this.enqueueChanges(this.generation, [relativePath]);
    return target;
  }

  /** Host path of a vault-relative path, after the path policy. */
  hostPath(path: string): string {
    const vault = this.requireVault();
    const checked = this.checkPath(path);
    const target = resolve(vault.rootPath, ...checked.split('/'));
    const rel = relative(vault.rootPath, target);
    if (rel.startsWith('..') || isAbsolute(rel)) throw new VaultError('outside-vault');
    return target;
  }

  /** Vault-relative path of an absolute host path inside the vault, else null. */
  toVaultPath(hostPath: string): string | null {
    if (!this.vault || !isAbsolute(hostPath)) return null;
    const rel = relative(this.vault.rootPath, resolve(hostPath));
    if (!rel || rel.startsWith('..') || isAbsolute(rel)) return null;
    return rel.split(sep).join('/');
  }

  /** Waits for queued watcher batches (tests, and before answering after a save). */
  async settle(): Promise<void> {
    await this.changeQueue;
  }

  /** Feeds paths into the index now, as the watcher would (tests, explicit saves). */
  notifyChanged(paths: string[]): Promise<void> {
    this.enqueueChanges(this.generation, paths);
    return this.changeQueue;
  }

  private enqueueChanges(generation: number, paths: string[]): void {
    this.changeQueue = this.changeQueue.then(async () => {
      const builder = this.builder;
      if (!builder || generation !== this.generation) return;
      const change = await builder.applyChanges(paths);
      if (generation !== this.generation) return;
      if (change.added.length + change.changed.length + change.removed.length === 0) return;
      const counts = builder.index.counts();
      this.setStatus({
        ...this.statusValue,
        counts,
        ...(this.statusValue.state === 'ready'
          ? { indexedNotes: counts.notes, totalNotes: counts.notes }
          : {}),
      });
      this.options.onChange?.(change);
    }).catch(() => undefined);
  }

  private checkPath(path: string): string {
    const normalized = normalizeVaultPath(path);
    if (normalized === null) throw new VaultError('outside-vault');
    return normalized;
  }

  private requireVault(): OpenedVault {
    if (!this.vault) throw new VaultError('no-vault-open');
    return this.vault;
  }

  private requireBuilder(): IndexBuilder {
    if (!this.builder) throw new VaultError('no-vault-open');
    return this.builder;
  }

  private setStatus(status: IndexStatus): void {
    this.statusValue = status;
    this.options.onStatus?.(status);
  }
}

function toVaultError(error: unknown): VaultError {
  if (error instanceof VaultError) return error;
  const code = (error as NodeJS.ErrnoException)?.code;
  if (code === 'ENOENT') return new VaultError('not-found');
  if (code === 'ENOTDIR') return new VaultError('not-a-directory');
  if (code === 'EACCES' || code === 'EPERM') return new VaultError('permission-denied');
  return new VaultError('index-failed');
}

const MAX_LINK_HITS = 500;
const CONTEXT_LENGTH = 280;
const EXCERPT_LENGTH = 1500;
const MAX_BLOCK_FILES = 400;

/** First line after a front matter block that opens on line 0. */
function frontMatterEnd(lines: string[]): number {
  if (lines[0]?.trim() !== '---') return 0;
  const close = lines.findIndex((line, index) => index > 0 && /^(---|\.\.\.)\s*$/.test(line));
  return close > 0 ? close + 1 : 0;
}

function shorten(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/** About 60 characters each side of a mention, cut at word boundaries. */
function around(line: string, start: number, end: number): string {
  const from = Math.max(0, line.lastIndexOf(' ', Math.max(0, start - 60)));
  const toSpace = line.indexOf(' ', Math.min(line.length, end + 60));
  const to = toSpace < 0 ? line.length : toSpace;
  return `${from > 0 ? '…' : ''}${line.slice(from, to).trim()}${to < line.length ? '…' : ''}`;
}

/** Writes through a temporary file in the same folder, then renames over the target. */
async function writeAtomic(target: string, content: string): Promise<void> {
  const temp = `${target}.doku-tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(temp, content, 'utf-8');
  try {
    await fs.rename(temp, target);
  } catch (error) {
    await fs.rm(temp, { force: true });
    throw error;
  }
}
