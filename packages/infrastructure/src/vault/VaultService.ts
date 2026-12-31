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
import { randomUUID } from 'node:crypto';
import { constants as fsConstants, promises as fs } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import {
  applyTextEdits,
  frontmatterValues,
  parseTemplateSettings,
  renderTemplate,
  templateForFolder,
  containsPhrase,
  createLinkCatalog,
  findSearchMatches,
  findUnlinkedMentions,
  frontmatterTags,
  isEmptySearchQuery,
  isTagOrChild,
  linkMentionEdit,
  normalizeTag,
  normalizeVaultPath,
  parseNote,
  parsePropertySchema,
  parseSearchQuery,
  planLinkRewrites,
  type SearchQuery,
  type TextEdit,
  extractTransclusion,
  parseVaultDefaultMode,
  JOURNAL_FOLDER,
  journalPath,
  parseIsoDate,
  parseJournalSettings,
  setTaskLineDone,
  type JournalSettings,
  buildQueryNote,
  columnsFor,
  evaluateQuery,
  isoDate,
  journalDateOf,
  linkNames,
  mayMatch,
  normalizePropertyKey,
  parseDokuQuery,
  parseSimpleQuery,
  setPageProperty,
  setPlanning,
  type QueryContext,
  type QueryNoteData,
  type QueryNoteSummary,
  type Query,
  assignBlockId,
  newBlockId,
  cardsOfNote,
  locateLine,
  reconcileCards,
  reviewCard,
  type NoteCard,
  EMPTY_CANVAS,
  noteTitleFromPath,
  isCanvasPath,
  resolveCanvasTarget,
  planCanvasLinkRewrites,
  resolveFileTarget,
  isPdfPath,
  isPicturePath,
  annotationsNotePath,
  appendHighlightBlock,
  highlightBlock,
  highlightIdsInNote,
  removeHighlightBlock,
  type PdfHighlight,
  type LinkCatalog,
  serializeCanvas,
  type CanvasData,
} from '@doku/domain';
import {
  EMPTY_INDEX_STATUS,
  type IndexStatus,
  type LinkResolution,
  type NoteDetail,
  type NoteSearchResult,
  type NoteSummary,
  type NoteWarning,
  type PropertyCatalog,
  type RenamePlan,
  type RenameResult,
  type ReplacePlan,
  type ReplaceResult,
  type SearchHit,
  type TagCount,
  type TaggedNote,
  type Transclusion,
  type VaultConfig,
  type GraphData,
  type BlockIdAssignRequest,
  type CardItem,
  type CardReviewRequest,
  type CardScheduleData,
  type CardsRequest,
  type CardsResponse,
  type JournalEntry,
  type PlanningSetRequest,
  type PropertySetRequest,
  type QueryRequest,
  type QueryResponse,
  type SavedView,
  type TaskItem,
  type BacklinkHit,
  type UnlinkedHit,
  type VaultChange,
  type VaultErrorCode,
} from '@doku/application';
import { CardsStore } from '../index/cardsStore.js';
import { CanvasLinks } from '../index/canvasLinks.js';
import { MAX_HIGHLIGHTS_PER_PDF, PdfAnnotationsStore } from '../index/pdfAnnotationsStore.js';
import { VaultHistory } from '../history/VaultHistory.js';
import { isDokuPath, trashedVersionsKey } from '../history/TrashStore.js';
import { assertOwnDokuFolder } from '../history/dokuFolder.js';
import { MAX_SCRIPT_BYTES, MAX_SCRIPT_WRITE_LENGTH, MAX_SCRIPTS } from '../scripts/limits.js';
import { VaultFileList } from '../index/vaultFileList.js';
import {
  readCanvasFile,
  ScriptFileSchema,
  type PdfHighlightAddRequest,
  type PdfHighlightRemoveRequest,
  type PdfHighlightsResponse,
  type HistoryListResponse,
  type HistoryVersionRequest,
  type TrashEntryData,
  type WorkspaceNode,
} from '@doku/schemas';
import { IndexBuilder } from '../index/IndexBuilder.js';
import { IndexStore } from '../index/IndexStore.js';
import type { NoteRecord } from '../index/noteRecord.js';
import { toSummary } from '../index/VaultIndex.js';
import { isMarkdownFile } from '../index/vaultScanner.js';
import { VaultWatcher } from '../watcher/VaultWatcher.js';
import { readWorkspaceDirectory } from '../ipc/workspaceTree.js';
import { mapLimited } from '../concurrency.js';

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
  /** Disable the shard cache (tests, read-only media), or read it without ever writing it (a second process on the vault). */
  useCache?: boolean | 'read-only';
  watch?: boolean;
}

/** Control and text-direction characters: a note named with them could read as another in a question. */
// eslint-disable-next-line no-control-regex
const SCRIPT_UNSAFE_PATH = /[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
/** How long the changes of files that are not notes wait for one another. */
const OTHERS_PAUSE_MS = 1000;

/** The nearest folder at or above `folder` that exists. */
async function nearestExisting(folder: string): Promise<string> {
  let current = folder;
  while (!(await fs.lstat(current).then(() => true, () => false))) {
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return current;
}

export class VaultService {
  private vault: OpenedVault | null = null;
  private builder: IndexBuilder | null = null;
  private watcher: VaultWatcher | null = null;
  /** Notes parsed for queries, by path, valid while their hash is unchanged. */
  private readonly queryNotes = new Map<string, QueryNoteEntry>();
  /** What the index says of each note for a query's first pass, while the record stands. */
  private readonly querySummaries = new WeakMap<NoteRecord, QueryNoteSummary>();
  /** Notes being parsed for queries right now: queries asked together read each one once. */
  private readonly queryLoads = new Map<string, Promise<QueryNoteEntry | null>>();
  /** Cards of each note, while its content is unchanged. */
  private readonly cardNotes = new Map<string, { hash: string; cards: NoteCard[] }>();
  private canvasLinks: CanvasLinks | null = null;
  private pdfFiles: VaultFileList | null = null;
  private pictureFiles: VaultFileList | null = null;
  private pdfAnnotations: PdfAnnotationsStore | null = null;
  private annotationsQueue: Promise<unknown> = Promise.resolve();
  private lastCopy: Promise<unknown> = Promise.resolve();
  private cardsStore: CardsStore | null = null;
  private historyState: VaultHistory | null = null;
  private historyOn = false;
  /**
   * The vault folder whose automatic commit this computer allows (said by the window for the open
   * vault); a vault opened again keeps it, another vault does not get it.
   */
  private autoCommitRoot: string | null = null;
  private historyRoot: string | null = null;
  private statusValue: IndexStatus = EMPTY_INDEX_STATUS;
  private generation = 0;
  private changeQueue: Promise<void> = Promise.resolve();
  /** The first pass over the open vault. */
  private firstPass: Promise<void> = Promise.resolve();
  /** Changed files that are not notes, not reported yet. */
  private readonly others = new Set<string>();
  private othersTimer: ReturnType<typeof setTimeout> | null = null;
  private othersAt = -Infinity;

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
      store: this.options.useCache === false ? null : new IndexStore(real, this.options.useCache === 'read-only'),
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
    this.canvasLinks = new CanvasLinks(real);
    this.pdfFiles = new VaultFileList(real, isPdfPath);
    this.pictureFiles = new VaultFileList(real, isPicturePath);
    // This vault's config, even when the call comes after another vault opened.
    this.historyState = new VaultHistory(real, () => fs.readFile(join(real, '.doku', 'config.json'), 'utf-8').catch(() => null));
    this.historyRoot = real;
    this.historyState.setEnabled(this.historyOn, this.autoCommitRoot === real);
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
    this.firstPass = ready;
    return { vault: this.vault, ready };
  }

  /**
   * The index of the whole vault, for what writes in every note that links or matches: from an
   * index still being built, the notes not read yet would be left out without a word.
   * Refused if another vault opens meanwhile.
   */
  private async wholeIndex(): Promise<IndexBuilder['index']> {
    const generation = this.generation;
    await this.firstPass;
    if (generation !== this.generation) throw new VaultError('no-vault-open');
    if (this.statusValue.state === 'error') throw new VaultError('index-failed');
    return this.requireBuilder().index;
  }

  async close(): Promise<void> {
    this.generation += 1;
    this.watcher?.close();
    this.watcher = null;
    this.forgetOthers();
    this.othersAt = -Infinity;
    const builder = this.builder;
    this.builder = null;
    this.vault = null;
    this.queryNotes.clear();
    this.cardNotes.clear();
    this.cardsStore = null;
    this.canvasLinks = null;
    this.pdfFiles = null;
    this.pictureFiles = null;
    this.queryLoads.clear();
    this.pdfAnnotations = null;
    const history = this.historyState;
    this.historyState = null;
    this.historyRoot = null;
    await history?.dispose();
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
    const index = this.requireBuilder().index;
    const notePath = this.checkPath(path);
    const hits = index.backlinks(notePath).slice(0, MAX_LINK_HITS);
    // Canvases showing the note, or linking to it from a text node, come after the notes (PRD V2.14).
    const onCanvases = (await this.canvasLinks?.backlinks(notePath, index)) ?? [];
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
    for (const hit of onCanvases) if (hit.context) hit.context = shorten(hit.context, CONTEXT_LENGTH);
    return [...hits, ...onCanvases].slice(0, MAX_LINK_HITS);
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

  /**
   * Markdown shown by an embed of `path`: the block `blockId` with its
   * children, the section under `heading`, or the body. Null when the block
   * or heading is not there any more.
   */
  async transclude(
    path: string,
    focus: { heading?: string | null; blockId?: string | null } = {},
  ): Promise<Transclusion | null> {
    const notePath = this.checkPath(path);
    const record = this.requireBuilder().index.get(notePath);
    if (!record) throw new VaultError('not-found');
    const markdown = extractTransclusion(await this.readNote(notePath), focus);
    if (markdown === null) return null;
    return { path: notePath, title: record.title, markdown: markdown.slice(0, MAX_TRANSCLUSION_LENGTH) };
  }

  vocabulary(): { tags: { name: string; count: number }[]; propertyKeys: { name: string; count: number }[] } {
    return this.requireBuilder().index.vocabulary();
  }

  tags(): TagCount[] {
    return this.requireBuilder().index.tagCounts();
  }

  /**
   * The tag page: notes tagged `tag` or a descendant, each with the blocks
   * that carry it (read from the files; nothing is written). A note tagged
   * only in its front matter has no blocks listed.
   */
  async tagged(raw: string): Promise<TaggedNote[]> {
    const tag = normalizeTag(raw);
    if (tag === '') return [];
    const index = this.requireBuilder().index;
    const out: TaggedNote[] = [];
    for (const path of index.notesUnderTag(tag).slice(0, MAX_TAGGED_NOTES)) {
      const record = index.get(path)!;
      const source = await this.readNote(path).catch(() => null);
      const note = source === null ? null : parseNote(path, source);
      const blocks = (note?.blocks ?? [])
        .filter((block) => block.tags.some((name) => isTagOrChild(name, tag)))
        .slice(0, MAX_TAGGED_BLOCKS)
        .map((block) => ({ line: block.startLine, text: shorten(block.text, CONTEXT_LENGTH) }));
      const noteTagged = !note || frontmatterTags(note.frontmatter).some((name) => isTagOrChild(name, tag));
      out.push({ path, title: record.title, noteTagged: noteTagged || blocks.length === 0, blocks });
    }
    return out.sort((a, b) => a.title.localeCompare(b.title) || (a.path < b.path ? -1 : 1));
  }

  /** Property keys of the vault and the schema in `.doku/config.json`, read fresh on every call. */
  async properties(): Promise<PropertyCatalog> {
    const index = this.requireBuilder().index;
    const { schema, warnings } = parsePropertySchema(await this.readConfig());
    return {
      keys: index.propertyKeys(MAX_PROPERTY_VALUES),
      schema: [...schema.entries()].map(([id, entry]) => ({ id, ...entry })),
      schemaProblems: warnings,
    };
  }

  async config(): Promise<VaultConfig> {
    const text = await this.readConfig();
    const journal = parseJournalSettings(text);
    return { defaultMode: parseVaultDefaultMode(text), journalFormat: journal.format, taskWorkflow: journal.workflow };
  }

  /** Text of a note, for views that draw a note that is not open (journal). */
  async read(path: string): Promise<{ path: string; title: string; content: string }> {
    const notePath = this.checkPath(path);
    const record = this.requireBuilder().index.get(notePath);
    if (!record && !isCanvasPath(notePath)) throw new VaultError('not-found');
    // A canvas is not in the index: read as it is on disk (embeds, PDF).
    const content = await this.readNote(notePath);
    if (content.length > MAX_READ_LENGTH && !record) throw new VaultError('invalid-request');
    return { path: notePath, title: record?.title ?? noteTitleFromPath(notePath), content: content.slice(0, MAX_READ_LENGTH) };
  }

  tasks(): TaskItem[] {
    return this.requireBuilder().index.openTaskItems();
  }

  /**
   * The flashcards of the vault (PRD V2.12) with their review state; with a
   * query (`{{cards …}}`, simple syntax) only the cards it keeps. Reading
   * the whole deck also archives the state of cards whose block left the
   * vault, and restores it when the block comes back.
   */
  async cards(request: CardsRequest): Promise<CardsResponse> {
    const index = this.requireBuilder().index;
    let keep: Set<string> | null = null;
    if (request.query !== null) {
      const parsed = parseSimpleQuery(request.query);
      if (!parsed.ok) return { ok: false, error: parsed.error };
      const { result } = await this.evaluate({ ...parsed.query, from: 'cards' }, 1, Number.POSITIVE_INFINITY);
      keep = new Set(result.rows.map((row) => `${row.path}\u0000${row.line}`));
    }
    const found: Array<NoteCard & { path: string; title: string }> = [];
    for (const record of index.values()) {
      if (record.cards === 0) continue;
      let cached = this.cardNotes.get(record.path);
      if (!cached || cached.hash !== record.hash) {
        const source = await this.readNote(record.path).catch(() => null);
        if (source === null) continue;
        cached = { hash: record.hash, cards: cardsOfNote(parseNote(record.path, source), source) };
        this.cardNotes.set(record.path, cached);
      }
      for (const card of cached.cards) found.push({ ...card, path: record.path, title: record.title });
    }
    for (const path of this.cardNotes.keys()) if (!index.get(path)) this.cardNotes.delete(path);
    found.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : a.line - b.line));
    const today = isoDate(new Date());
    const store = this.cardStore();
    // From an index still being built, the cards not read yet would look like removed ones.
    const state =
      keep === null && this.statusValue.state === 'ready'
        ? await store.update((current) =>
            reconcileCards(current, new Set(found.flatMap((card) => (card.id ? [card.id] : []))), today),
          )
        : await store.read();
    const cards: CardItem[] = found
      .filter((card) => keep === null || keep.has(`${card.path}\u0000${card.line}`))
      .map((card) => ({ ...card, schedule: (card.id && state.cards[card.id]) || null }));
    return { ok: true, today, cards };
  }

  /** Records an answer to card `id` in `.doku/cards.json` (SM-2, on today's date). */
  async reviewCard(request: CardReviewRequest): Promise<CardScheduleData> {
    const { id, grade } = request;
    const today = isoDate(new Date());
    const state = await this.cardStore().update(({ cards, archived }) => {
      const { [id]: archivedSchedule, ...stillArchived } = archived;
      const schedule = reviewCard(cards[id] ?? archivedSchedule ?? null, grade, today);
      return { version: 1, cards: { ...cards, [id]: schedule }, archived: stillArchived };
    });
    return state.cards[id]!;
  }

  /** Gives the block on `line` an id when it has none; `stale-content` when its text is no longer in the note. */
  async assignBlockId(request: BlockIdAssignRequest): Promise<{ id: string; content: string }> {
    const notePath = this.checkPath(request.path);
    const index = this.requireBuilder().index;
    const source = await this.readNote(notePath);
    const bom = source.startsWith('\uFEFF') ? '\uFEFF' : '';
    const body = source.slice(bom.length);
    // An `id::` line given to a card above this one moves it down: look for it near where it was.
    const line = locateLine(body.split(/\r?\n|\r/), request.line, request.text);
    if (line < 0) throw new VaultError('stale-content');
    const assigned = assignBlockId(body, line, () =>
      newBlockId((id) => index.noteWithBlock(id) !== undefined || body.includes(`^${id}`) || body.includes(`id:: ${id}`)),
    );
    if (!assigned) throw new VaultError('invalid-request');
    const content = bom + assigned.text;
    if (content !== source) {
      await writeAtomic(this.hostPath(notePath), content);
      await this.notifyChanged([notePath]);
    }
    return { id: assigned.id, content };
  }

  private cardStore(): CardsStore {
    this.cardsStore ??= new CardsStore(this.requireVault().rootPath);
    return this.cardsStore;
  }

  /** Notes and the links between them, for the graph view (PRD V2.13). */
  async graph(): Promise<GraphData> {
    const { format } = await this.journalSettings();
    return this.requireBuilder().index.graph(format);
  }

  async journals(): Promise<JournalEntry[]> {
    const { format } = await this.journalSettings();
    return this.requireBuilder().index.journals(format);
  }

  /**
   * The daily note of `date` (PRD V2.7): the one already in `journals/`
   * (any recognised name), else a new file named with `journal.format`,
   * from the journal template (`templates/Journal.md` unless
   * `templates.journal` names another). `locale` means templates are on:
   * the template's variables are filled in; without it the template is
   * copied as it is. Returns the host path.
   */
  async openJournal(date: string, locale?: string): Promise<{ path: string; created: boolean }> {
    const day = parseIsoDate(date);
    if (!day) throw new VaultError('invalid-request');
    const { format } = await this.journalSettings();
    const known = this.requireBuilder().index.journals(format).find((entry) => entry.date === date);
    const existing = known?.path ?? (await this.journalOnDisk(date, format));
    if (existing) return { path: this.hostPath(existing), created: false };
    const relativePath = journalPath(date, format);
    const target = this.hostPath(relativePath);
    const { journal: templatePath } = parseTemplateSettings(await this.readConfig());
    const template =
      (locale === undefined
        ? await this.readTemplate(templatePath)
        : await this.fillTemplate(templatePath, { path: relativePath, day, locale })) ?? '';
    try {
      await fs.mkdir(join(target, '..'), { recursive: true });
      await fs.writeFile(target, template, { encoding: 'utf-8', flag: 'wx' });
    } catch (error) {
      // Written meanwhile (watcher not yet caught up, another window): open it.
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') return { path: target, created: false };
      throw toVaultError(error);
    }
    await this.notifyChanged([relativePath]);
    return { path: target, created: true };
  }

  /** The day's note already in `journals/`, under any of the names a journal may have: the index may not have read it yet. */
  private async journalOnDisk(date: string, format: string): Promise<string | null> {
    const list = (folder: string) => fs.readdir(this.hostPath(folder)).catch(() => [] as string[]);
    const found: string[] = [];
    // The index takes `Journals/` too, and of two notes of one day the first in this order.
    for (const folder of (await list('')).filter((name) => name.toLowerCase() === JOURNAL_FOLDER)) {
      for (const name of await list(folder)) if (journalDateOf(`${folder}/${name}`, format) === date) found.push(`${folder}/${name}`);
    }
    return found.sort((a, b) => a.localeCompare(b))[0] ?? null;
  }

  /**
   * Marks the task on `line` done or open again, for a note nobody is
   * editing (Agenda, journal view). Refused with `stale-content` when the
   * line changed since it was listed.
   */
  async setTask(request: { path: string; line: number; text: string; done: boolean }): Promise<{ content: string }> {
    const { workflow } = await this.journalSettings();
    return this.rewrite(this.checkPath(request.path), (source) => {
      // Lines as the index numbers them: any line ending, no byte-order mark.
      const bom = source.startsWith('\uFEFF') ? '\uFEFF' : '';
      const parts = source.slice(bom.length).split(/(\r\n|\n|\r)/);
      const current = parts[request.line * 2];
      if (current === undefined || current !== request.text) throw new VaultError('stale-content');
      const next = setTaskLineDone(current, request.done, workflow);
      if (next === null) throw new VaultError('invalid-request');
      parts[request.line * 2] = next;
      return bom + parts.join('');
    });
  }

  /** Writes what `make` makes of a note, again from its new text when something else writes it meanwhile. */
  private async rewrite(notePath: string, make: (source: string) => string, before?: () => Promise<unknown>): Promise<{ content: string }> {
    for (let tries = 5; tries > 0; tries -= 1) {
      const source = await this.readNote(notePath);
      const content = make(source);
      if (content === source) return { content };
      await before?.();
      if ((await this.readNote(notePath)) !== source) continue;
      await writeAtomic(this.hostPath(notePath), content);
      await this.notifyChanged([notePath]);
      return { content };
    }
    throw new VaultError('stale-content');
  }

  /**
   * Runs a query (PRD V2.10). The index records rule out the notes that
   * cannot match; only the others are read and parsed, and kept parsed
   * while their content does not change.
   */
  async query(request: QueryRequest): Promise<QueryResponse> {
    const parsed = request.syntax === 'simple' ? parseSimpleQuery(request.text) : parseDokuQuery(request.text);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    const query = parsed.query;
    const { result, taskLines } = await this.evaluate(query, request.weekStart);
    return {
      ok: true,
      query: {
        from: query.from,
        view: query.view,
        group: query.group,
        columns: columnsFor(query, result.rows),
        title: query.title,
        dateField: query.dateField,
        sort: query.sort,
      },
      rows: result.rows.map((row) => ({
        ...row,
        lineText: row.line !== null ? (taskLines.get(row.path)?.get(row.line) ?? null) : null,
      })),
      total: result.total,
    };
  }

  /** Runs a parsed query over the notes that may match it. */
  private async evaluate(
    query: Query,
    weekStart: QueryRequest['weekStart'],
    maxRows?: number,
  ): Promise<{ result: ReturnType<typeof evaluateQuery>; taskLines: Map<string, Map<number, string>> }> {
    const index = this.requireBuilder().index;
    // Room for new notes: drop the cached ones that left the index.
    if (this.queryNotes.size >= MAX_QUERY_CACHE) {
      for (const path of this.queryNotes.keys()) if (!index.get(path)) this.queryNotes.delete(path);
    }
    const { format } = await this.journalSettings();
    const names = new Map<string, string[]>();
    const ctx: QueryContext = {
      today: isoDate(new Date()),
      weekStart,
      namesOf: (name) => {
        const key = name.trim().toLowerCase();
        let found = names.get(key);
        if (!found) {
          const set = new Set([key, ...linkNames(name)]);
          for (const path of index.notesNamed(name.trim())) {
            const record = index.get(path)!;
            set.add(record.title.toLowerCase());
            for (const alias of record.aliases) set.add(alias.toLowerCase());
          }
          found = [...set];
          names.set(key, found);
        }
        return found;
      },
    };
    // Notes parsed already are taken as they are; the others are read a few at a time.
    const entries: (QueryNoteEntry | null)[] = [];
    const missing: { at: number; record: NoteRecord }[] = [];
    for (const record of index.values()) {
      if (!mayMatch(query, this.querySummary(record), ctx)) continue;
      const cached = this.queryNotes.get(record.path);
      const fresh = cached?.hash === record.hash ? cached : null;
      if (!fresh) missing.push({ at: entries.length, record });
      entries.push(fresh);
    }
    const loaded = await mapLimited(missing, QUERY_READS, ({ record }) =>
      this.queryNote(record.path, record.hash, record.mtimeMs, format),
    );
    missing.forEach(({ at }, index) => {
      entries[at] = loaded[index]!;
    });
    const notes: QueryNoteData[] = [];
    const taskLines = new Map<string, Map<number, string>>();
    for (const entry of entries) {
      if (!entry) continue;
      notes.push(entry.data);
      taskLines.set(entry.data.path, entry.taskLines);
    }
    return { result: evaluateQuery(query, notes, ctx, Math.random, maxRows), taskLines };
  }

  views(): SavedView[] {
    return this.requireBuilder().index.savedViews();
  }

  /** What a query's first pass reads of a note without opening it. */
  private querySummary(record: NoteRecord): QueryNoteSummary {
    let summary = this.querySummaries.get(record);
    if (!summary) {
      summary = {
        path: record.path,
        title: record.title,
        aliases: record.aliases,
        tags: record.tags,
        refs: record.links.filter((link) => link.kind !== 'blockRef').flatMap((link) => linkNames(link.target)),
        propertyKeys: record.properties.map((property) => normalizePropertyKey(property.key)),
        tasks: record.openTasks + record.doneTasks,
        cards: record.cards,
      };
      this.querySummaries.set(record, summary);
    }
    return summary;
  }

  /** A note parsed for queries, from the cache while its content is unchanged. */
  private queryNote(path: string, hash: string, mtimeMs: number, format: string): Promise<QueryNoteEntry | null> {
    const cached = this.queryNotes.get(path);
    if (cached && cached.hash === hash) return Promise.resolve(cached);
    const key = `${path}\0${hash}\0${format}`;
    let loading = this.queryLoads.get(key);
    if (!loading) {
      loading = this.parseQueryNote(path, hash, mtimeMs, format).finally(() => this.queryLoads.delete(key));
      this.queryLoads.set(key, loading);
    }
    return loading;
  }

  private async parseQueryNote(path: string, hash: string, mtimeMs: number, format: string): Promise<QueryNoteEntry | null> {
    let source: string;
    let birth: number;
    try {
      source = await this.readNote(path);
      birth = (await fs.stat(this.hostPath(path))).birthtimeMs;
    } catch {
      return null;
    }
    const note = parseNote(path, source);
    const lines = source.replace(/^\uFEFF/, '').split(/\r?\n|\r/);
    const taskLines = new Map<number, string>();
    for (const block of note.blocks) if (block.task) taskLines.set(block.startLine, lines[block.startLine] ?? '');
    const data = buildQueryNote(note, source, {
      modified: isoDate(new Date(mtimeMs)),
      created: birth > 0 ? isoDate(new Date(birth)) : null,
      journalDate: journalDateOf(path, format),
    });
    const entry = { hash, data, taskLines };
    // A full cache keeps what it has: in a vault larger than the cache a scan
    // still finds those notes, where evicting the oldest would miss every one.
    if (this.queryNotes.has(path) || this.queryNotes.size < MAX_QUERY_CACHE) this.queryNotes.set(path, entry);
    return entry;
  }

  /** Writes one page property (a cell of a table, a card moved on a kanban, a day on a calendar). */
  async setProperty(request: PropertySetRequest): Promise<{ content: string }> {
    const notePath = this.checkPath(request.path);
    if (!this.requireBuilder().index.get(notePath)) throw new VaultError('not-found');
    if (!fitsType(request.value, request.type)) throw new VaultError('invalid-request');
    return this.rewrite(
      notePath,
      (source) => setPageProperty(source, request.key, { value: request.value, type: request.type }),
      () => this.snapshot([notePath], 'property'),
    );
  }

  /** Moves or removes the `SCHEDULED`/`DEADLINE` date of the task on `line`. */
  async setPlanning(request: PlanningSetRequest): Promise<{ content: string }> {
    const notePath = this.checkPath(request.path);
    return this.rewrite(notePath, (source) => {
      const bom = source.startsWith('\uFEFF') ? '\uFEFF' : '';
      const body = source.slice(bom.length);
      const current = body.split(/\r?\n|\r/)[request.line];
      if (current === undefined || current !== request.text) throw new VaultError('stale-content');
      const next = setPlanning(body, request.line, request.kind, request.date);
      if (next.line === null && request.date !== null) throw new VaultError('invalid-request');
      return bom + next.text;
    });
  }

  /** Copies `paths` into `.doku/history/<time>-<label>/` before they change; returns that folder. */
  private async snapshot(paths: readonly string[], label: string): Promise<string> {
    const vault = this.requireVault();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const snapshotRel = `.doku/history/${stamp}-${label}`;
    for (const path of paths) {
      const copy = join(vault.rootPath, ...snapshotRel.split('/'), ...path.split('/'));
      await fs.mkdir(join(copy, '..'), { recursive: true });
      await fs.copyFile(this.hostPath(path), copy);
    }
    return snapshotRel;
  }

  /** `.doku/config.json` of the open vault, null when there is none. */
  private readConfig(): Promise<string | null> {
    return fs.readFile(join(this.requireVault().rootPath, '.doku', 'config.json'), 'utf-8').catch(() => null);
  }

  private async journalSettings(): Promise<JournalSettings> {
    return parseJournalSettings(await this.readConfig());
  }

  warnings(): NoteWarning[] {
    return this.requireBuilder().index.warnings();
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

  /**
   * As `resolveLinks`, with links to canvases (`![[Board.canvas]]`) and PDFs (`[[Paper.pdf#page=3]]`)
   * resolved among the vault's canvases and PDFs, and pictures embedded with `![[map.png]]` among
   * its pictures.
   */
  async resolveLinksWithCanvases(from: string, links: { kind: string; target: string }[]): Promise<LinkResolution[]> {
    const resolved = this.resolveLinks(from, links);
    const kindOf = (link: { kind: string; target: string }) => {
      if (link.kind === 'blockRef') return null;
      if (isCanvasPath(link.target)) return 'canvas';
      if (isPdfPath(link.target)) return 'pdf';
      return link.kind === 'embed' && isPicturePath(link.target) ? 'picture' : null;
    };
    const kinds = links.map(kindOf);
    if (kinds.every((kind) => kind === null)) return resolved;
    const fromPath = this.checkPath(from);
    const canvases = kinds.includes('canvas') && this.canvasLinks ? await this.canvasLinks.canvases() : [];
    const pdfs = kinds.includes('pdf') && this.pdfFiles ? await this.pdfFiles.list() : [];
    const pictures = kinds.includes('picture') && this.pictureFiles ? await this.pictureFiles.list() : [];
    return links.map((link, index) => {
      if (kinds[index] === 'canvas') return resolveCanvasTarget(link.target, fromPath, canvases);
      if (kinds[index] === 'pdf') return resolveFileTarget(link.target, fromPath, pdfs, isPdfPath);
      if (kinds[index] === 'picture') return resolveFileTarget(link.target, fromPath, pictures, isPicturePath);
      return resolved[index]!;
    });
  }

  /** The bytes of a PDF of the vault, for the viewer (PRD V2.15). */
  async readPdf(path: string): Promise<Uint8Array> {
    const pdfPath = this.checkPath(path);
    if (!isPdfPath(pdfPath)) throw new VaultError('invalid-request');
    try {
      if ((await fs.stat(this.hostPath(pdfPath))).size > MAX_PDF_BYTES) throw new VaultError('invalid-request');
      return new Uint8Array(await fs.readFile(this.hostPath(pdfPath)));
    } catch (error) {
      throw toVaultError(error);
    }
  }

  /** The highlights of a PDF that its annotations note still lists, and that note. */
  async pdfHighlights(path: string): Promise<PdfHighlightsResponse> {
    const pdfPath = this.checkPath(path);
    if (!isPdfPath(pdfPath)) throw new VaultError('invalid-request');
    const note = annotationsNotePath(pdfPath);
    const ids = highlightIdsInNote((await this.readAnnotations(note)) ?? '');
    const saved = (await this.pdfStore().read()).pdfs[pdfPath] ?? [];
    return { note, highlights: saved.filter((highlight) => ids.has(highlight.id)) };
  }

  /**
   * Adds a highlight: where it sits goes to `.doku/pdf-annotations.json`, then a block with a link
   * back to the annotations note next to the PDF (created when missing). Places of highlights the
   * note no longer lists stay in the file (the note filters them when read): a line brought back
   * by undo, or a note renamed back, finds its highlight again.
   */
  addPdfHighlight(request: PdfHighlightAddRequest): Promise<{ id: string; note: string }> {
    return this.annotationsSerial(async () => {
      const pdfPath = this.checkPath(request.pdf);
      if (!isPdfPath(pdfPath) || !(await this.exists(pdfPath))) throw new VaultError('not-found');
      const note = annotationsNotePath(pdfPath);
      const source = await this.readAnnotations(note);
      const index = this.requireBuilder().index;
      const store = this.pdfStore();
      const saved = (await store.read()).pdfs[pdfPath] ?? [];
      const id = newBlockId(
        (candidate) =>
          index.noteWithBlock(candidate) !== undefined ||
          (source ?? '').includes(candidate) ||
          saved.some((highlight) => highlight.id === candidate),
      );
      const highlight = { ...request.highlight, id };
      const next = appendHighlightBlock(source, pdfPath, highlightBlock(pdfPath, highlight, request.areaLabel));
      await store.update((state) => ({
        ...state,
        pdfs: { ...state.pdfs, [pdfPath]: withinLimit([...(state.pdfs[pdfPath] ?? []), highlight], highlightIdsInNote(next)) },
      }));
      await writeAtomic(this.hostPath(note), next);
      await this.notifyChanged([note]);
      return { id, note };
    });
  }

  /**
   * Removes a highlight: its block leaves the annotations note (a copy of the note goes to
   * `.doku/history` first; lines written under the block stay) and its place leaves the JSON file.
   * Only that place: those of other highlights the note does not list stay on purpose (see add).
   */
  removePdfHighlight(request: PdfHighlightRemoveRequest): Promise<void> {
    return this.annotationsSerial(async () => {
      const pdfPath = this.checkPath(request.pdf);
      if (!isPdfPath(pdfPath)) throw new VaultError('invalid-request');
      const note = annotationsNotePath(pdfPath);
      const source = await this.readAnnotations(note);
      const next = source === null ? null : removeHighlightBlock(source, request.id);
      if (source !== null && next !== null && next !== source) {
        await this.snapshot([note], 'pdf-highlight');
        await writeAtomic(this.hostPath(note), next);
        await this.notifyChanged([note]);
      }
      await this.pdfStore().update((state) => {
        const list = state.pdfs[pdfPath];
        if (!list) return state;
        const kept = list.filter((highlight) => highlight.id !== request.id);
        if (kept.length === list.length) return state;
        const pdfs = { ...state.pdfs, [pdfPath]: kept };
        if (kept.length === 0) delete pdfs[pdfPath];
        return { ...state, pdfs };
      });
    });
  }

  /** The annotations note, null when it does not exist yet (any other failure is an error). */
  private async readAnnotations(note: string): Promise<string | null> {
    try {
      return await this.readNote(note);
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return null;
      throw toVaultError(error);
    }
  }

  /** Changes to annotations notes run one after the other (each reads, then rewrites the note). */
  private annotationsSerial<T>(task: () => Promise<T>): Promise<T> {
    const run = this.annotationsQueue.then(task, task);
    this.annotationsQueue = run.catch(() => undefined);
    return run;
  }

  private pdfStore(): PdfAnnotationsStore {
    this.pdfAnnotations ??= new PdfAnnotationsStore(this.requireVault().rootPath);
    return this.pdfAnnotations;
  }

  /**
   * Keeps a version of each note that changes on disk (PRD V2.16) while on; stays set across
   * vaults. `autoCommit` (this computer allows the vault's automatic Git commit) holds for the
   * open vault only.
   */
  async historyEnable(enabled: boolean, autoCommit = false, root: string | null = null): Promise<void> {
    // The yes is for the vault the window had open: not for another one that opened meanwhile.
    const open = this.historyRoot;
    const forOpen = autoCommit && open !== null && root !== null && (await fs.realpath(root).catch(() => null)) === open;
    this.historyOn = enabled;
    this.autoCommitRoot = forOpen ? open : null;
    this.historyState?.setEnabled(enabled, forOpen);
  }

  /**
   * Keeps the text a note has now as a version (a tab opening it, before any edit); with `keep`,
   * one that stays when the versions are thinned out.
   */
  async historyRecord(path: string, keep = false): Promise<void> {
    const notePath = this.checkPath(path);
    try {
      await this.history().record(notePath, keep);
    } catch (error) {
      throw toVaultError(error);
    }
  }

  async historyList(path: string): Promise<HistoryListResponse> {
    return this.history().list(this.checkPath(path));
  }

  async historyRead(request: HistoryVersionRequest): Promise<{ content: string }> {
    try {
      return { content: await this.history().read(this.checkPath(request.path), request.ref) };
    } catch (error) {
      throw toVaultError(error);
    }
  }

  /** Writes a version back over the note; what it said before is kept as a version first. */
  async historyRestore(request: HistoryVersionRequest): Promise<{ content: string }> {
    const notePath = this.checkPath(request.path);
    try {
      const content = await this.history().restore(notePath, request.ref);
      await writeAtomic(this.hostPath(notePath), content);
      await this.notifyChanged([notePath]);
      return { content };
    } catch (error) {
      throw toVaultError(error);
    }
  }

  /** Moves a file or folder of the vault (never Doku's own `.doku`) to the trash. */
  async trashPut(path: string): Promise<TrashEntryData> {
    const target = this.checkPath(path);
    if (target === '' || isDokuPath(target)) throw new VaultError('invalid-request');
    try {
      const history = this.history();
      const gone = await vaultFilesUnder(this.hostPath(target), target);
      const entry = await history.trash.put(target);
      // The versions go with the file: a new note under the same name starts its own.
      for (const file of gone) await history.versions.moved(file, trashedVersionsKey(entry.id, file)).catch(() => undefined);
      await this.notifyChanged(gone);
      return entry;
    } catch (error) {
      throw toVaultError(error);
    }
  }

  trashList(): Promise<TrashEntryData[]> {
    return this.history().trash.list();
  }

  /** Puts a trash entry back; returns where (beside its old place when that is taken). */
  async trashRestore(id: string): Promise<{ path: string }> {
    try {
      const history = this.history();
      const { from, path } = await history.trash.restore(id, (target) => this.hostPath(this.checkPath(target)));
      const files = await vaultFilesUnder(this.hostPath(path), path);
      // Its versions come back with it, under the name it got.
      for (const file of files) {
        await history.versions.moved(trashedVersionsKey(id, `${from}${file.slice(path.length)}`), file).catch(() => undefined);
      }
      await this.notifyChanged(files);
      return { path };
    } catch (error) {
      throw toVaultError(error);
    }
  }

  /** Deletes from the trash for good, with the versions of what goes. */
  async trashPurge(id: string | null): Promise<void> {
    const history = this.history();
    for (const gone of await history.trash.purge(id)) await history.versions.forget(trashedVersionsKey(gone.id, gone.path)).catch(() => undefined);
  }

  private history(): VaultHistory {
    if (!this.historyState) throw new VaultError('no-vault-open');
    return this.historyState;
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
    const index = await this.wholeIndex();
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
    const { fromPath, toPath, edits, canvases } = await this.computeRename(from, to);
    const index = this.requireBuilder().index;
    return {
      from: fromPath,
      to: toPath,
      files: [
        ...[...edits].map(([path, list]) => ({
          path,
          title: index.get(path)?.title ?? path,
          links: list.length,
        })),
        ...[...canvases].map(([path, change]) => ({ path, title: noteTitleFromPath(path), links: change.nodes })),
      ],
    };
  }

  /**
   * Renames or moves a note and rewrites every link to it (and its own
   * relative links). Every file about to change is first copied to
   * `.doku/history/<time>-rename/`; then the texts are written, then the note
   * moves. Nothing is rewritten silently: the renderer shows `planRename` first.
   */
  async rename(from: string, to: string): Promise<RenameResult> {
    const { fromPath, toPath, edits, sources, canvases } = await this.computeRename(from, to);
    this.requireVault();
    const snapshotRel = await this.snapshot([...new Set([fromPath, ...edits.keys(), ...canvases.keys()])], 'rename');
    for (const [path, list] of edits) {
      await writeAtomic(this.hostPath(path), applyTextEdits(sources.get(path)!, list));
    }
    for (const [path, change] of canvases) await writeAtomic(this.hostPath(path), change.text);
    const target = this.hostPath(toPath);
    await fs.mkdir(join(target, '..'), { recursive: true });
    await fs.rename(this.hostPath(fromPath), target);
    await this.historyState?.versions.moved(fromPath, toPath).catch(() => undefined);
    await this.notifyChanged([fromPath, toPath, ...edits.keys(), ...canvases.keys()]);
    return { path: target, updated: [...edits.keys(), ...canvases.keys()], snapshot: snapshotRel };
  }

  /** What a replace would change; nothing is written (PLAN K3.4). */
  async planReplace(raw: string, replacement: string): Promise<ReplacePlan> {
    const index = this.requireBuilder().index;
    const files: ReplacePlan['files'] = [];
    for (const [path, { edits, lines }] of await this.computeReplace(raw, replacement, null)) {
      files.push({
        path,
        title: index.get(path)?.title ?? path,
        count: edits.length,
        changes: [...new Set(edits.map((edit) => edit.line))].slice(0, MAX_MATCH_LINES).map((line) => ({
          line,
          before: lines[line]!,
          after: applyTextEdits(lines[line]!, edits.filter((edit) => edit.line === line).map((edit) => ({ ...edit, line: 0 }))),
        })),
      });
    }
    return { files };
  }

  /**
   * Replaces the query's words and phrases in the notes it finds (only
   * `paths` when given). Every note about to change is first copied to
   * `.doku/history/<time>-replace/`. The renderer shows `planReplace` first.
   */
  async replace(raw: string, replacement: string, paths: string[] | null): Promise<ReplaceResult> {
    const only = paths ? new Set(paths.map((path) => this.checkPath(path))) : null;
    const plan = await this.computeReplace(raw, replacement, only);
    if (plan.size === 0) return { updated: [], count: 0, snapshot: null };
    const snapshotRel = await this.snapshot([...plan.keys()], 'replace');
    let count = 0;
    for (const [path, { edits, lines }] of plan) {
      await writeAtomic(this.hostPath(path), applyTextEdits(lines.join('\n'), edits));
      count += edits.length;
    }
    await this.notifyChanged([...plan.keys()]);
    return { updated: [...plan.keys()], count, snapshot: snapshotRel };
  }

  /**
   * Per note, the edits that turn every whole-word match into `replacement`.
   * Front matter and links are left alone: renaming a note is the job of
   * `rename`, which keeps every link pointing at it.
   */
  private async computeReplace(
    raw: string,
    replacement: string,
    only: Set<string> | null,
  ): Promise<Map<string, { edits: TextEdit[]; lines: string[] }>> {
    const query = parseSearchQuery(raw);
    if (query.terms.length === 0 && query.phrases.length === 0) throw new VaultError('invalid-request');
    const plan = new Map<string, { edits: TextEdit[]; lines: string[] }>();
    const index = await this.wholeIndex();
    for (const hit of index.find(query, MAX_PHRASE_CANDIDATES)) {
      if (only && !only.has(hit.path)) continue;
      const source = await this.readMatchingPhrases(hit.path, query);
      if (source === null) continue;
      const lines = source.split('\n');
      const edits: TextEdit[] = [];
      for (let line = frontMatterEnd(lines); line < lines.length; line += 1) {
        const text = lines[line]!;
        const links = [...text.matchAll(LINK_SPAN_RE)].map((m): [number, number] => [m.index, m.index + m[0].length]);
        for (const [start, end] of findSearchMatches(text, query, { wholeWords: true })) {
          if (links.some(([from, to]) => start < to && end > from)) continue;
          edits.push({ line, start, end, text: replacement });
        }
      }
      if (edits.length > 0) plan.set(hit.path, { edits, lines });
    }
    return plan;
  }

  private async computeRename(
    from: string,
    to: string,
  ): Promise<{
    fromPath: string;
    toPath: string;
    edits: Map<string, TextEdit[]>;
    sources: Map<string, string>;
    canvases: Map<string, { text: string; nodes: number }>;
  }> {
    const index = await this.wholeIndex();
    const fromPath = this.checkPath(from);
    const toPath = this.checkPath(to);
    // A canvas keeps its extension and is not in the index: it only moves (PRD V2.14).
    const canvas = isCanvasPath(fromPath);
    if (canvas ? !(await this.exists(fromPath)) : !index.get(fromPath)) throw new VaultError('not-found');
    const fitting = canvas ? isCanvasPath(toPath) : isMarkdownFile(toPath);
    if (!fitting || toPath === '' || toPath.split('/').some((part) => part.startsWith('.'))) {
      throw new VaultError('invalid-name');
    }
    if (toPath !== fromPath) {
      const exists = await this.exists(toPath);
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
    if (canvas) {
      // Notes that embed or link the canvas follow it.
      const before = this.canvasLinks ? await this.canvasLinks.canvases() : [];
      const afterCanvases = before.map((path) => (path === fromPath ? toPath : path));
      for (const record of index.values()) {
        const linksIt = record.links.some((link) => {
          if (link.kind === 'blockRef' || !isCanvasPath(link.target)) return false;
          const resolved = resolveCanvasTarget(link.target, record.path, before);
          return resolved.status === 'resolved' && resolved.path === fromPath;
        });
        if (!linksIt) continue;
        const source = await this.readNote(record.path);
        const list = planCanvasLinkRewrites({ source, sourcePath: record.path, fromPath, toPath, before, after: afterCanvases });
        if (list.length === 0) continue;
        edits.set(record.path, list);
        sources.set(record.path, source);
      }
    }
    for (const path of canvas ? [] : [fromPath, ...index.linkingNotes(fromPath)]) {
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
    return {
      fromPath,
      toPath,
      edits,
      sources,
      canvases: await this.canvasRenames(fromPath, toPath, index, after),
    };
  }

  /**
   * New text of each canvas whose file nodes show `fromPath` or whose text nodes link to it, and
   * how many nodes change.
   */
  private async canvasRenames(
    fromPath: string,
    toPath: string,
    before: LinkCatalog,
    after: LinkCatalog,
  ): Promise<Map<string, { text: string; nodes: number }>> {
    const result = new Map<string, { text: string; nodes: number }>();
    if (!this.canvasLinks || fromPath === toPath) return result;
    const moves = new Map([[fromPath, toPath]]);
    for (const path of await this.canvasLinks.showing(fromPath, before)) {
      if (path === fromPath) continue; // a canvas showing itself moves as it is
      // A canvas broken since the last refresh is left alone.
      const text = await this.readNote(path).catch(() => null);
      let file = null;
      try {
        file = text === null ? null : readCanvasFile(JSON.parse(text));
      } catch {
        file = null;
      }
      if (!file) continue;
      let changed = 0;
      const nodes = (file as unknown as CanvasData).nodes.map((node) => {
        if (node.type === 'file' && node.file === fromPath) {
          changed += 1;
          return { ...node, file: toPath };
        }
        if (node.type !== 'text') return node;
        const list = planLinkRewrites({ source: node.text, sourcePath: path, sourcePathAfter: path, moves, before, after });
        if (list.length === 0) return node;
        changed += 1;
        return { ...node, text: applyTextEdits(node.text, list) };
      });
      if (changed > 0) result.set(path, { text: serializeCanvas({ ...(file as unknown as CanvasData), nodes }), nodes: changed });
    }
    return result;
  }

  private exists(path: string): Promise<boolean> {
    return fs.stat(this.hostPath(path)).then(
      () => true,
      () => false,
    );
  }

  /**
   * Copies a file that could not be read (a broken canvas) next to it as `<name>.bak`, or
   * `<name>.<time>.bak` when that is taken (PRD V2.23); the file itself is left as it is.
   */
  setAside(path: string): Promise<{ path: string }> {
    // One at a time: the second of two asked together finds the copy of the first.
    const copy = this.lastCopy.then(() => this.copyAside(path));
    this.lastCopy = copy.catch(() => undefined);
    return copy;
  }

  private async copyAside(path: string): Promise<{ path: string }> {
    this.requireVault();
    const source = this.checkPath(path);
    if (!(await this.exists(source))) throw new VaultError('not-found');
    // Opening the same broken file again reuses its copy instead of piling up new ones.
    const same = await this.sameCopy(source);
    if (same) return { path: same };
    let backup = `${source}.bak`;
    if (await this.exists(backup)) backup = `${source}.${new Date().toISOString().replace(/[:.]/g, '-')}.bak`;
    try {
      await fs.copyFile(this.hostPath(source), this.hostPath(backup), fsConstants.COPYFILE_EXCL);
    } catch (error) {
      throw toVaultError(error);
    }
    return { path: backup };
  }

  /** An existing `<file>.bak` or `<file>.<time>.bak` with the same bytes as the file, if any. */
  private async sameCopy(source: string): Promise<string | null> {
    const host = this.hostPath(source);
    const folder = dirname(host);
    const name = basename(host);
    const names = await fs.readdir(folder).catch(() => [] as string[]);
    const copies = names.filter((entry) => entry === `${name}.bak` || (entry.startsWith(`${name}.`) && entry.endsWith('.bak')));
    if (copies.length === 0) return null;
    const bytes = await fs.readFile(host);
    for (const copy of copies.sort().reverse()) {
      const other = await fs.readFile(join(folder, copy)).catch(() => null);
      if (other && other.equals(bytes)) return source.slice(0, source.length - name.length) + copy;
    }
    return null;
  }

  private readNote(path: string): Promise<string> {
    return fs.readFile(this.hostPath(path), 'utf-8');
  }

  /** The note's text if it has every phrase and no excluded phrase; null otherwise or if unreadable. */
  private async readMatchingPhrases(path: string, query: SearchQuery): Promise<string | null> {
    const source = await this.readNote(path).catch(() => null);
    if (source === null) return null;
    if (!query.phrases.every((phrase) => containsPhrase(source, phrase))) return null;
    if (query.excludedPhrases.some((phrase) => containsPhrase(source, phrase))) return null;
    return source;
  }

  search(query: string, limit: number): SearchHit[] {
    return this.requireBuilder().index.search(query, limit);
  }

  /**
   * Vault search with operators (PRD V2.9): the index ranks and filters,
   * then each note is read to check phrases and collect its matching lines.
   */
  async searchNotes(raw: string, limit: number): Promise<NoteSearchResult[]> {
    const query = parseSearchQuery(raw);
    const index = this.requireBuilder().index;
    if (isEmptySearchQuery(query)) return [];
    const needsText = query.phrases.length > 0 || query.excludedPhrases.length > 0;
    const results: NoteSearchResult[] = [];
    for (const hit of index.find(query, needsText ? MAX_PHRASE_CANDIDATES : limit)) {
      if (results.length >= limit) break;
      const source = await this.readMatchingPhrases(hit.path, query);
      if (source === null) continue;
      results.push({ ...hit, ...matchingLines(source, query) });
    }
    return results;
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

  /**
   * Creates a note (empty, or `content`) or a folder under `parent`; returns
   * its host path. With `locale` (templates on), a note without `content`
   * starts from the template of its folder.
   */
  async createEntry(
    parent: string,
    rawName: string,
    kind: 'markdown' | 'canvas' | 'directory',
    content?: string,
    locale?: string,
  ): Promise<string> {
    this.requireVault();
    const name = rawName.trim();
    if (!name || name.includes('/') || name.includes('\\') || name === '.' || name === '..') {
      throw new VaultError('invalid-name');
    }
    const parentPath = parent === '' ? '' : this.checkPath(parent);
    const fileName =
      kind === 'markdown' && !isMarkdownFile(name)
        ? `${name}.md`
        : kind === 'canvas' && !isCanvasPath(name)
          ? `${name}.canvas`
          : name;
    const relativePath = parentPath ? `${parentPath}/${fileName}` : fileName;
    const target = this.hostPath(relativePath);
    let text = kind === 'canvas' ? (content ?? serializeCanvas(EMPTY_CANVAS)) : content;
    if (kind === 'markdown' && text === undefined && locale !== undefined) {
      // A new empty note takes the template of its folder (`templates.byFolder`).
      const templatePath = templateForFolder(parseTemplateSettings(await this.readConfig()), parentPath);
      text = (templatePath && (await this.fillTemplate(templatePath, { path: relativePath, locale }))) ?? '';
    }
    try {
      if (kind === 'directory') await fs.mkdir(target);
      else {
        await fs.mkdir(join(target, '..'), { recursive: true });
        await fs.writeFile(target, text ?? '', { encoding: 'utf-8', flag: 'wx' });
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new VaultError('already-exists');
      throw toVaultError(error);
    }
    this.enqueueChanges(this.generation, [relativePath]);
    return target;
  }

  /**
   * The text of the template at `templatePath` for the new note `path`, its
   * variables filled in (PRD V2.11); null when there is no such template.
   * Nothing is selected and the caret is the editor's business: `{{cursor}}`
   * and `{{selection}}` vanish.
   */
  private async fillTemplate(
    templatePath: string,
    note: { path: string; day?: Date; locale: string },
  ): Promise<string | null> {
    const source = await this.readTemplate(templatePath);
    if (source === null) return null;
    const slash = note.path.lastIndexOf('/');
    const name = note.path.slice(slash + 1).replace(/\.md$/i, '');
    return renderTemplate(source, {
      title: name,
      now: new Date(),
      day: note.day,
      vault: this.requireVault().name,
      folder: slash < 0 ? '' : note.path.slice(0, slash),
      selection: '',
      properties: frontmatterValues(source),
      locale: note.locale,
      uuid: randomUUID,
    }).text;
  }

  /** The text of the template at `templatePath` (inside the vault); null when there is none. */
  private async readTemplate(templatePath: string): Promise<string | null> {
    try {
      return await this.readNote(this.checkPath(templatePath));
    } catch {
      return null;
    }
  }

  /**
   * The scripts in `.doku/scripts/` (PRD V2.17): regular files named `*.js`, by name, at most
   * `MAX_SCRIPTS`; the text of one over `MAX_SCRIPT_BYTES` is not read. A `.doku` or `scripts`
   * folder that is a link is refused, like the rest of `.doku`.
   */
  async scripts(): Promise<{ file: string; source: string | null; size: number }[]> {
    const vault = this.requireVault();
    await assertOwnDokuFolder(vault.rootPath, 'scripts');
    const folder = join(vault.rootPath, '.doku', 'scripts');
    const names = await fs.readdir(folder).catch(() => [] as string[]);
    const found: { file: string; source: string | null; size: number }[] = [];
    for (const file of names.filter((name) => ScriptFileSchema.safeParse(name).success).sort()) {
      if (found.length >= MAX_SCRIPTS) break;
      const stat = await fs.lstat(join(folder, file)).catch(() => null);
      if (!stat?.isFile()) continue;
      const source = stat.size > MAX_SCRIPT_BYTES ? null : await fs.readFile(join(folder, file), 'utf-8').catch(() => null);
      found.push({ file, source, size: stat.size });
    }
    return found;
  }

  /**
   * The note a script's write to `path` would change, normalized (`a/../b.md` is `b.md`), and
   * whether it exists; refuses what `scriptWrite` refuses, writing nothing.
   */
  async scriptTarget(path: string): Promise<{ path: string; exists: boolean }> {
    const vault = this.requireVault();
    const notePath = this.scriptNotePath(path);
    const target = this.hostPath(notePath);
    await this.assertScriptFolder(vault.rootPath, await nearestExisting(dirname(target)));
    const existing = await fs.lstat(target).catch(() => null);
    if (existing && !existing.isFile()) throw new VaultError('invalid-request');
    return { path: notePath, exists: existing !== null };
  }

  /**
   * A script's write to a note (PRD V2.17): Markdown only, never in `.doku`, never through a
   * folder that leads out of the vault; the text before and after is kept in the history.
   * `base` is what the note must say for the write to happen: null when it must not be there yet
   * (`already-exists`), its text when the new one was made from it (`stale-content`, `not-found`).
   * Returns whether the note was created.
   */
  async scriptWrite(path: string, content: string, base?: string | null): Promise<{ created: boolean }> {
    const vault = this.requireVault();
    const notePath = this.scriptNotePath(path);
    if (content.length > MAX_SCRIPT_WRITE_LENGTH) throw new VaultError('invalid-request');
    const target = this.hostPath(notePath);
    // The nearest folder that exists must be the vault's before any folder is made under it.
    await this.assertScriptFolder(vault.rootPath, await nearestExisting(dirname(target)));
    await fs.mkdir(dirname(target), { recursive: true });
    await this.assertScriptFolder(vault.rootPath, dirname(target));
    const existing = await fs.lstat(target).catch(() => null);
    if (existing && !existing.isFile()) throw new VaultError('invalid-request');
    if (existing && base === null) throw new VaultError('already-exists');
    if (!existing && typeof base === 'string') throw new VaultError('not-found');
    if (existing) {
      if (this.historyOn) await this.history().record(notePath).catch(() => null);
      if (typeof base === 'string' && (await fs.readFile(target, 'utf-8')) !== base) throw new VaultError('stale-content');
      await writeAtomic(target, content);
    } else {
      await fs.writeFile(target, content, { encoding: 'utf-8', flag: 'wx' }).catch((error: unknown) => {
        throw base === null && (error as NodeJS.ErrnoException).code === 'EEXIST' ? new VaultError('already-exists') : error;
      });
    }
    if (this.historyOn) await this.history().record(notePath).catch(() => null);
    await this.notifyChanged([notePath]);
    return { created: !existing };
  }

  /** A Markdown note of the vault, outside `.doku`, with no control or direction characters in its name. */
  private scriptNotePath(path: string): string {
    if (SCRIPT_UNSAFE_PATH.test(path)) throw new VaultError('invalid-request');
    const notePath = this.checkPath(path);
    if (!isMarkdownFile(notePath) || isDokuPath(notePath)) throw new VaultError('invalid-request');
    return notePath;
  }

  /** `folder` is, by its real path, inside the vault and outside its `.doku` (a link may not lead there). */
  private async assertScriptFolder(root: string, folder: string): Promise<void> {
    const rel = relative(await fs.realpath(root), await fs.realpath(folder));
    if (rel.startsWith('..') || isAbsolute(rel)) throw new VaultError('outside-vault');
    if (rel !== '' && isDokuPath(rel.split(sep).join('/'))) throw new VaultError('invalid-request');
  }

  /**
   * A template's text with its variables filled in, for a script (PRD V2.17): `name` is a template
   * in `templates/` (`Meeting` or `Meeting.md`) or a vault path; `vars` fill `{{title}}` and
   * `{{prop:key}}`.
   */
  async templateRender(name: string, vars: Record<string, string | number | boolean>, locale: string): Promise<string> {
    const path = name.includes('/') ? name : `templates/${name}`;
    const templatePath = this.checkPath(/\.md$/i.test(path) ? path : `${path}.md`);
    const source = await this.readTemplate(templatePath);
    if (source === null) throw new VaultError('not-found');
    const properties: Record<string, unknown> = frontmatterValues(source);
    for (const [key, value] of Object.entries(vars)) properties[normalizePropertyKey(key)] = value;
    return renderTemplate(source, {
      title: typeof vars.title === 'string' ? vars.title : noteTitleFromPath(templatePath),
      now: new Date(),
      vault: this.requireVault().name,
      folder: '',
      selection: '',
      properties,
      locale,
      uuid: randomUUID,
    }).text;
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
    this.canvasLinks?.changed(paths);
    this.pdfFiles?.changed(paths);
    this.pictureFiles?.changed(paths);
    this.changeQueue = this.changeQueue.then(async () => {
      const builder = this.builder;
      if (!builder || generation !== this.generation) return;
      const change = await builder.applyChanges(paths);
      if (generation !== this.generation) return;
      // The index holds notes only, but the list of files shows every file that is not hidden.
      for (const path of paths) if (!isMarkdownFile(path) && !/(^|\/)\./.test(path)) this.others.add(path);
      if (change.added.length + change.changed.length + change.removed.length === 0) {
        this.reportOthers(paths.some(isCanvasPath));
        return;
      }
      const counts = builder.index.counts();
      this.setStatus({
        ...this.statusValue,
        counts,
        ...(this.statusValue.state === 'ready'
          ? { indexedNotes: counts.notes, totalNotes: counts.notes }
          : {}),
      });
      this.reportChange(change);
      // Versions are kept on their own queue: a change is reported without waiting for them.
      void this.historyState?.changed([...change.added, ...change.changed]).catch(() => undefined);
    }).catch(() => undefined);
  }

  /**
   * Files that are not notes, reported at once and then at most once a second: one being copied is
   * news at every piece. A canvas does not wait: it may be open, with someone writing in it.
   */
  private reportOthers(atOnce: boolean): void {
    if (this.others.size === 0 || (this.othersTimer && !atOnce)) return;
    const wait = atOnce ? 0 : this.othersAt + OTHERS_PAUSE_MS - performance.now();
    if (wait <= 0) this.reportChange({ added: [], changed: [], removed: [] });
    else this.othersTimer = setTimeout(() => this.reportChange({ added: [], changed: [], removed: [] }), wait);
  }

  private reportChange(change: VaultChange): void {
    if (this.others.size === 0) {
      this.options.onChange?.(change);
      return;
    }
    const others = [...this.others];
    this.forgetOthers();
    this.othersAt = performance.now();
    this.options.onChange?.({ ...change, others });
  }

  private forgetOthers(): void {
    if (this.othersTimer) clearTimeout(this.othersTimer);
    this.othersTimer = null;
    this.others.clear();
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
/** Notes read at most to check the phrases of one search. */
const MAX_PHRASE_CANDIDATES = 1000;
/** `[[…]]`, `![[…]]`, `((id))` and the `](target)` of a Markdown link. */
const LINK_SPAN_RE = /!?\[\[[^\]\n]*\]\]|\(\([^)\n]*\)\)|\]\([^)\n]*\)/g;
const MAX_MATCH_LINES = 5;
const MATCH_LINE_LENGTH = 200;
const CONTEXT_LENGTH = 280;
const EXCERPT_LENGTH = 1500;
/** Longest Markdown an embed returns (characters). */
const MAX_TRANSCLUSION_LENGTH = 200_000;
/** Largest note text `read` returns (2 MB). */
const MAX_READ_LENGTH = 2_000_000;
/** A PDF larger than this is not opened. */
/** Larger PDFs would not fit in one message between the vault process and the window. */
const MAX_PDF_BYTES = 200 * 1024 * 1024;
/** Notes kept parsed for queries; the oldest is dropped past this. */
const MAX_QUERY_CACHE = 5_000;
/** Notes read and parsed at once by a query that is not cached yet. */
const QUERY_READS = 32;

interface QueryNoteEntry {
  hash: string;
  data: QueryNoteData;
  taskLines: Map<number, string>;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True when `value` can be written as a property of `type`. */
function fitsType(value: PropertySetRequest['value'], type: PropertySetRequest['type']): boolean {
  if (value === null) return true;
  switch (type) {
    case 'number':
      return typeof value === 'number';
    case 'boolean':
      return typeof value === 'boolean';
    case 'date':
      return typeof value === 'string' && ISO_DATE_RE.test(value);
    case 'datetime':
      return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value);
    case 'list':
    case 'linkList':
      return Array.isArray(value);
    default:
      return typeof value === 'string';
  }
}
const MAX_BLOCK_FILES = 400;
const MAX_TAGGED_NOTES = 500;
const MAX_TAGGED_BLOCKS = 50;
const MAX_PROPERTY_VALUES = 30;

/** First line after a front matter block that opens on line 0. */
function frontMatterEnd(lines: string[]): number {
  if (lines[0]?.trim() !== '---') return 0;
  const close = lines.findIndex((line, index) => index > 0 && /^(---|\.\.\.)\s*$/.test(line));
  return close > 0 ? close + 1 : 0;
}

function shorten(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/** The first lines of `source` where the query matches, cut to a readable length. */
function matchingLines(source: string, query: SearchQuery): Pick<NoteSearchResult, 'matches' | 'matchCount'> {
  const matches: NoteSearchResult['matches'] = [];
  let matchCount = 0;
  const lines = source.split('\n');
  for (let line = 0; line < lines.length; line += 1) {
    const text = lines[line]!;
    const ranges = findSearchMatches(text, query);
    if (ranges.length === 0) continue;
    matchCount += 1;
    if (matches.length < MAX_MATCH_LINES) matches.push({ line, ...clipAround(text, ranges) });
  }
  return { matches, matchCount };
}

/** A long line cut around its first match, ranges shifted to the cut text. */
function clipAround(text: string, ranges: [number, number][]): { text: string; ranges: [number, number][] } {
  const trimmed = text.trimEnd();
  if (trimmed.length <= MATCH_LINE_LENGTH) return { text: trimmed, ranges };
  const first = ranges[0]![0];
  let from = Math.max(0, first - 60);
  if (from > 0) from = trimmed.lastIndexOf(' ', from) + 1;
  const to = Math.min(trimmed.length, from + MATCH_LINE_LENGTH);
  const prefix = from > 0 ? '…' : '';
  const shift = prefix.length - from;
  return {
    text: `${prefix}${trimmed.slice(from, to)}${to < trimmed.length ? '…' : ''}`,
    ranges: ranges
      .filter(([start, end]) => start >= from && end <= to)
      .map(([start, end]) => [start + shift, end + shift]),
  };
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

/**
 * A PDF's highlights within the schema's limit: past it, the oldest places the note no longer
 * lists go first, and only then the oldest of all.
 */
function withinLimit(list: PdfHighlight[], listed: ReadonlySet<string>): PdfHighlight[] {
  let extra = list.length - MAX_HIGHLIGHTS_PER_PDF;
  if (extra <= 0) return list;
  const kept = list.filter((highlight) => extra <= 0 || listed.has(highlight.id) || (extra--, false));
  return kept.slice(-MAX_HIGHLIGHTS_PER_PDF);
}

/** `path` itself, or every file under it when it is a folder (vault paths). */
async function vaultFilesUnder(hostPath: string, path: string): Promise<string[]> {
  // lstat: a link to a folder is one entry (as the trash keeps it), not the files it points to.
  const stat = await fs.lstat(hostPath);
  if (!stat.isDirectory()) return [path];
  const out: string[] = [];
  for (const entry of await fs.readdir(hostPath, { withFileTypes: true })) {
    const child = `${path}/${entry.name}`;
    if (entry.isDirectory()) out.push(...(await vaultFilesUnder(join(hostPath, entry.name), child)));
    else out.push(child);
  }
  return out;
}
