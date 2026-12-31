/**
 * In-memory index of one vault (PRD V2.4.1; PLAN K1.2).
 *
 * Owns: one compact record per note plus the inverse maps (title/alias, tag,
 * property key, link target, block id) and the full-text index.
 * Exposes: upsert/remove of a record, counts, listing, backlinks, search,
 * and the `LinkCatalog` the domain resolver reads (PLAN K2.1).
 * Does not: read the disk or parse Markdown. Backlinks are folder-aware:
 * a candidate found by name counts only if the resolver sends it here.
 */
import {
  isTagOrChild,
  joinPropertyTypes,
  journalDateOf,
  normalizeForSearch,
  normalizePropertyKey,
  resolveLink,
  searchQueryTokens,
  tagWithAncestors,
  tokenize,
  type LinkCatalog,
  type LinkResolution,
  type PropertyType,
  type SearchFilter,
  type SearchQuery,
} from '@doku/domain';
import type {
  BacklinkHit,
  GraphData,
  IndexStatus,
  JournalEntry,
  NoteSummary,
  NoteWarning,
  PropertyKeyInfo,
  SavedView,
  SearchHit,
  TagCount,
  TaskItem,
} from '@doku/application';
import { FullTextIndex } from './FullTextIndex.js';
import type { NoteRecord } from './noteRecord.js';

/** Full-text candidates read before filters (a filter can discard most of them). */
const FIND_CANDIDATES = 5000;
const IMAGE_RE = /\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i;

function matchesFilter(record: NoteRecord, filter: SearchFilter): boolean {
  switch (filter.kind) {
    case 'tag':
      return record.tags.some((tag) => isTagOrChild(tag, filter.value));
    case 'path':
      return normalizeForSearch(record.path).includes(filter.value);
    case 'prop':
      return record.properties.some(
        (property) =>
          property.key.toLowerCase() === filter.key &&
          (filter.value === null ||
            (Array.isArray(property.value) ? property.value : [property.value]).some(
              (value) => value !== null && normalizeForSearch(String(value)) === filter.value,
            )),
      );
    case 'task':
      return filter.value === 'todo' ? record.openTasks > 0 : record.doneTasks > 0;
    case 'has':
      switch (filter.value) {
        case 'canvas':
          return record.links.some((link) => link.target.toLowerCase().endsWith('.canvas'));
        case 'link':
          return record.links.length > 0;
        case 'task':
          return record.openTasks + record.doneTasks > 0;
        case 'tag':
          return record.tags.length > 0;
        case 'alias':
          return record.aliases.length > 0;
        case 'image':
          return record.links.some((link) => IMAGE_RE.test(link.target));
      }
  }
}

/** Words of a note's title, aliases and tags, kept to rank searches cheaply. */
interface NameTokens {
  title: Set<string>;
  aliases: Set<string>;
  tags: Set<string>;
}

function nameTokensOf(record: NoteRecord): NameTokens {
  return {
    title: new Set(tokenize(record.title)),
    aliases: new Set(record.aliases.flatMap((alias) => tokenize(alias))),
    tags: new Set(record.tags.flatMap((tag) => tokenize(tag))),
  };
}

/** Extra score for words found in the title (most), an alias or a tag. */
function nameBoost({ title, aliases, tags }: NameTokens, terms: readonly string[]): number {
  let boost = 0;
  for (const term of terms) {
    if (title.has(term)) boost += 4;
    else if (aliases.has(term)) boost += 3;
    if (tags.has(term)) boost += 1.5;
  }
  return boost;
}

export class VaultIndex implements LinkCatalog {
  private readonly records = new Map<string, NoteRecord>();
  private readonly byTitle = new Map<string, Set<string>>();
  private readonly byTitleOnly = new Map<string, Set<string>>();
  private readonly byAlias = new Map<string, Set<string>>();
  private readonly byLowerPath = new Map<string, Set<string>>();
  private readonly byTag = new Map<string, Set<string>>();
  private readonly byProperty = new Map<string, Set<string>>();
  private readonly byLinkTarget = new Map<string, Set<string>>();
  private readonly byBlockId = new Map<string, string>();
  private readonly nameTokens = new Map<string, NameTokens>();
  private readonly fullText = new FullTextIndex();
  private openTasks = 0;
  private warnedNotes = 0;

  get size(): number {
    return this.records.size;
  }

  get(path: string): NoteRecord | undefined {
    return this.records.get(path);
  }

  paths(): IterableIterator<string> {
    return this.records.keys();
  }

  values(): IterableIterator<NoteRecord> {
    return this.records.values();
  }

  upsert(record: NoteRecord): void {
    this.remove(record.path);
    this.records.set(record.path, record);
    this.nameTokens.set(record.path, nameTokensOf(record));
    for (const key of titleKeys(record)) addTo(this.byTitle, key, record.path);
    addTo(this.byTitleOnly, record.title.toLowerCase(), record.path);
    for (const alias of record.aliases) addTo(this.byAlias, alias.toLowerCase(), record.path);
    addTo(this.byLowerPath, record.path.toLowerCase(), record.path);
    for (const tag of record.tags) addTo(this.byTag, tag, record.path);
    for (const property of record.properties) {
      addTo(this.byProperty, property.key.toLowerCase(), record.path);
    }
    for (const link of record.links) {
      for (const key of linkKeys(link)) addTo(this.byLinkTarget, key, record.path);
    }
    for (const id of record.blockIds) this.byBlockId.set(id, record.path);
    this.openTasks += record.openTasks;
    if (record.warnings.length > 0) this.warnedNotes += 1;
    this.fullText.set(record.path, record.terms);
  }

  remove(path: string): void {
    const record = this.records.get(path);
    if (!record) return;
    this.nameTokens.delete(path);
    this.records.delete(path);
    for (const key of titleKeys(record)) deleteFrom(this.byTitle, key, path);
    deleteFrom(this.byTitleOnly, record.title.toLowerCase(), path);
    for (const alias of record.aliases) deleteFrom(this.byAlias, alias.toLowerCase(), path);
    deleteFrom(this.byLowerPath, path.toLowerCase(), path);
    for (const tag of record.tags) deleteFrom(this.byTag, tag, path);
    for (const property of record.properties) {
      deleteFrom(this.byProperty, property.key.toLowerCase(), path);
    }
    for (const link of record.links) {
      for (const key of linkKeys(link)) deleteFrom(this.byLinkTarget, key, path);
    }
    for (const id of record.blockIds) {
      if (this.byBlockId.get(id) === path) this.byBlockId.delete(id);
    }
    this.openTasks -= record.openTasks;
    if (record.warnings.length > 0) this.warnedNotes -= 1;
    this.fullText.remove(path);
  }

  clear(): void {
    for (const path of [...this.records.keys()]) this.remove(path);
  }

  counts(): IndexStatus['counts'] {
    return {
      notes: this.records.size,
      tags: this.byTag.size,
      openTasks: this.openTasks,
      warnings: this.warnedNotes,
    };
  }

  /** Notes sorted by path, filtered by folder and tag. */
  list(filter: { folder?: string; tag?: string; limit: number; offset: number }): NoteSummary[] {
    let paths: Iterable<string> = this.byTagOrAll(filter.tag);
    if (filter.folder) {
      const prefix = filter.folder.endsWith('/') ? filter.folder : `${filter.folder}/`;
      paths = [...paths].filter((path) => path.startsWith(prefix));
    }
    return [...paths]
      .sort()
      .slice(filter.offset, filter.offset + filter.limit)
      .map((path) => toSummary(this.records.get(path)!));
  }

  /**
   * Notes whose links resolve to `path` (one hit per source line). Candidates
   * come from the name maps (title, alias, file name of a Markdown link, block
   * id); the resolver then drops links that go to a same-named note elsewhere.
   */
  backlinks(path: string): BacklinkHit[] {
    const record = this.records.get(path);
    if (!record) return [];
    const keys = new Set<string>();
    for (const key of titleKeys(record)) keys.add(linkKey('wiki', key));
    keys.add(linkKey('markdown', path));
    for (const id of record.blockIds) keys.add(linkKey('blockRef', id));

    const sources = new Set<string>();
    for (const key of keys) for (const sourcePath of this.byLinkTarget.get(key) ?? []) sources.add(sourcePath);

    const hits: BacklinkHit[] = [];
    for (const sourcePath of [...sources].sort()) {
      if (sourcePath === path) continue;
      const source = this.records.get(sourcePath)!;
      const lines = new Map<number, BacklinkHit>();
      for (const link of source.links) {
        const blockId = link.kind === 'blockRef' ? link.target : link.blockId;
        let hit = lines.get(link.line);
        if (!linkKeys(link).some((key) => keys.has(key)) || (hit && !blockId)) continue;
        const resolved = resolveLink(link as Parameters<typeof resolveLink>[0], sourcePath, this);
        if (resolved.status !== 'resolved' || resolved.path !== path) continue;
        if (!hit) {
          hit = { sourcePath, sourceTitle: source.title, line: link.line };
          lines.set(link.line, hit);
          hits.push(hit);
        }
        if (blockId && !hit.blockIds?.includes(blockId)) hit.blockIds = [...(hit.blockIds ?? []), blockId];
      }
    }
    return hits.sort((a, b) => (a.sourcePath < b.sourcePath ? -1 : 1) || a.line - b.line);
  }

  /** Where each link written in `fromPath` goes. */
  resolveLinks(fromPath: string, links: readonly { kind: string; target: string }[]): LinkResolution[] {
    return links.map((link) => resolveLink(link as Parameters<typeof resolveLink>[0], fromPath, this));
  }

  /** Notes (other than `path` itself) that link to `path`, as paths. */
  linkingNotes(path: string): string[] {
    return [...new Set(this.backlinks(path).map((hit) => hit.sourcePath))];
  }

  /** BM25 full-text search; a title match ranks first. */
  search(query: string, limit: number): SearchHit[] {
    const tokens = tokenize(query);
    if (tokens.length === 0) return [];
    return this.fullText.search(tokens, limit).map(({ key, score }) => ({
      path: key,
      title: this.records.get(key)?.title ?? key,
      score,
    }));
  }

  /**
   * Notes that satisfy the index side of a parsed query (PRD V2.9): every
   * word, every filter, no excluded word. Phrases and excluded phrases need
   * the text, so the caller checks them on the files. Ranked by BM25 with a
   * boost when a word is in the title, an alias or a tag; a query made only
   * of filters lists the most recently changed notes first.
   */
  find(query: SearchQuery, limit: number): SearchHit[] {
    const tokens = searchQueryTokens(query);
    const scored: [string, number][] =
      tokens.length > 0
        ? this.fullText.search(tokens, FIND_CANDIDATES).map(({ key, score }) => [key, score])
        : [...this.records.values()].map((record) => [record.path, record.mtimeMs / 1e15]);
    const hits: SearchHit[] = [];
    for (const [path, base] of scored) {
      const record = this.records.get(path);
      if (!record) continue;
      if (!query.filters.every((filter) => matchesFilter(record, filter) !== filter.negated)) continue;
      if (query.excludedTerms.some((token) => this.fullText.has(path, token))) continue;
      hits.push({ path, title: record.title, score: base + nameBoost(this.nameTokens.get(path)!, query.terms) });
    }
    hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
    return hits.slice(0, limit);
  }

  /** Tags and property keys used in the vault, most used first (editor completion). */
  vocabulary(): { tags: { name: string; count: number }[]; propertyKeys: { name: string; count: number }[] } {
    const rank = (map: Map<string, Set<string>>) =>
      [...map.entries()]
        .map(([name, paths]) => ({ name, count: paths.size }))
        .sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1));
    return { tags: rank(this.byTag), propertyKeys: rank(this.byProperty) };
  }

  notesWithTag(tag: string): string[] {
    return [...(this.byTag.get(tag) ?? [])].sort();
  }

  /** Notes tagged `tag` or one of its descendants (`#area` finds `#area/sub`). */
  notesUnderTag(tag: string): string[] {
    const paths = new Set<string>();
    for (const [name, set] of this.byTag) {
      if (isTagOrChild(name, tag)) for (const path of set) paths.add(path);
    }
    return [...paths].sort();
  }

  /**
   * Every tag and every ancestor of a tag, with the number of notes that
   * carry it or a descendant (a note tagged `a/b` and `a/c` counts once
   * under `a`). Sorted by name.
   */
  tagCounts(): TagCount[] {
    const notes = new Map<string, Set<string>>();
    for (const [name, paths] of this.byTag) {
      for (const ancestor of tagWithAncestors(name)) {
        let set = notes.get(ancestor);
        if (!set) notes.set(ancestor, (set = new Set()));
        for (const path of paths) set.add(path);
      }
    }
    return [...notes.entries()]
      .map(([name, paths]) => ({ name, count: paths.size }))
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  }

  /**
   * Property keys of the vault (front matter and blocks), most used first:
   * the key as most often written, the type inferred over every value
   * (`joinPropertyTypes`), how many notes use it and its most used values.
   */
  propertyKeys(valuesPerKey: number): PropertyKeyInfo[] {
    interface Acc {
      spellings: Map<string, number>;
      type: PropertyType | null;
      notes: Set<string>;
      values: Map<string, number>;
    }
    const keys = new Map<string, Acc>();
    for (const record of this.records.values()) {
      for (const property of record.properties) {
        const id = normalizePropertyKey(property.key);
        let acc = keys.get(id);
        if (!acc) keys.set(id, (acc = { spellings: new Map(), type: null, notes: new Set(), values: new Map() }));
        acc.spellings.set(property.key, (acc.spellings.get(property.key) ?? 0) + 1);
        acc.notes.add(record.path);
        const value = property.value as unknown;
        if (value === null || value === undefined) continue;
        const type = property.type as PropertyType;
        acc.type = acc.type === null ? type : joinPropertyTypes(acc.type, type);
        for (const item of Array.isArray(value) ? value : [value]) {
          if (item === null || typeof item === 'object') continue;
          const text = String(item);
          acc.values.set(text, (acc.values.get(text) ?? 0) + 1);
        }
      }
    }
    const top = (map: Map<string, number>) =>
      [...map.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    return [...keys.entries()]
      .map(([id, acc]) => ({
        id,
        key: top(acc.spellings)[0]![0],
        type: acc.type ?? 'text',
        count: acc.notes.size,
        values: top(acc.values)
          .slice(0, valuesPerKey)
          .map(([value, count]) => ({ value, count })),
      }))
      .sort((a, b) => b.count - a.count || (a.id < b.id ? -1 : 1));
  }

  /** Notes indexed with a warning (malformed front matter), by path. */
  warnings(): NoteWarning[] {
    const out: NoteWarning[] = [];
    for (const record of this.records.values()) {
      for (const warning of record.warnings) {
        out.push({ path: record.path, title: record.title, line: warning.line, code: warning.code });
      }
    }
    return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : a.line - b.line));
  }

  notesWithProperty(key: string): string[] {
    return [...(this.byProperty.get(key.toLowerCase()) ?? [])].sort();
  }

  /** LinkCatalog: notes whose title is `name` (any case). */
  notesTitled(name: string): string[] {
    return [...(this.byTitleOnly.get(name.toLowerCase()) ?? [])].sort();
  }

  /** LinkCatalog: notes with alias `name` (any case). */
  notesAliased(name: string): string[] {
    return [...(this.byAlias.get(name.toLowerCase()) ?? [])].sort();
  }

  /** LinkCatalog: the indexed path equal to `path`, exactly or else ignoring case. */
  findPath(path: string): string | null {
    if (this.records.has(path)) return path;
    const matches = this.byLowerPath.get(path.toLowerCase());
    return matches && matches.size > 0 ? [...matches].sort()[0]! : null;
  }

  /** Notes whose title or alias is `name` (any case). */
  notesNamed(name: string): string[] {
    return [...(this.byTitle.get(name.toLowerCase()) ?? [])].sort();
  }

  /** Every open task of the vault, with its note's title and tags (Agenda, calendar). */
  openTaskItems(): TaskItem[] {
    const out: TaskItem[] = [];
    for (const record of this.records.values()) {
      for (const task of record.tasks) {
        out.push({ path: record.path, title: record.title, ...task, tags: [...new Set([...task.tags, ...record.tags])] });
      }
    }
    return out;
  }

  /** Daily notes: every note directly in `journals/` whose name is a date. */
  journals(format: string): JournalEntry[] {
    const out: JournalEntry[] = [];
    for (const path of this.records.keys()) {
      const date = journalDateOf(path, format);
      if (date) out.push({ date, path });
    }
    return out.sort((a, b) => (a.date === b.date ? a.path.localeCompare(b.path) : a.date < b.date ? 1 : -1));
  }

  /**
   * Every note and the links between notes (PRD V2.13): links to missing,
   * ambiguous or non-note targets and links to itself are left out, each
   * pair of notes once. Daily notes are recognised with `journalFormat`.
   */
  graph(journalFormat: string): GraphData {
    const notes: GraphData['notes'] = [];
    const links: GraphData['links'] = [];
    for (const record of this.records.values()) {
      notes.push({
        path: record.path,
        title: record.title,
        tags: [...record.tags],
        journal: journalDateOf(record.path, journalFormat) !== null,
      });
      const targets = new Set<string>();
      for (const link of record.links) {
        const resolved = resolveLink(link as Parameters<typeof resolveLink>[0], record.path, this);
        if (resolved.status === 'resolved' && resolved.path !== record.path && this.records.has(resolved.path)) {
          targets.add(resolved.path);
        }
      }
      for (const to of targets) links.push({ from: record.path, to });
    }
    return { notes, links };
  }

  /** Notes made of one query (saved views), by title. */
  savedViews(): SavedView[] {
    const out: SavedView[] = [];
    for (const record of this.records.values()) if (record.queryOnly) out.push({ path: record.path, title: record.title });
    return out.sort((a, b) => a.title.localeCompare(b.title) || a.path.localeCompare(b.path));
  }

  noteWithBlock(id: string): string | undefined {
    return this.byBlockId.get(id);
  }

  private byTagOrAll(tag: string | undefined): Iterable<string> {
    if (tag === undefined) return this.records.keys();
    return this.byTag.get(tag) ?? [];
  }
}

export function toSummary(record: NoteRecord): NoteSummary {
  return {
    path: record.path,
    title: record.title,
    aliases: record.aliases,
    tags: record.tags,
    openTasks: record.openTasks,
    mtimeMs: record.mtimeMs,
    size: record.size,
  };
}

function titleKeys(record: NoteRecord): string[] {
  return [record.title, ...record.aliases].map((value) => value.toLowerCase());
}

/**
 * Key of a link target in the inverse map. Wiki links, embeds and Markdown
 * links match on the last path segment without extension (`cartella/Nota`,
 * `../cartella/nota.md` -> `nota`), case-insensitive; block references on the
 * id. Folder-aware resolution of ambiguous names is K2 (PRD V2.5.1).
 */
function linkKey(kind: string, target: string): string {
  if (kind === 'blockRef') return `^${target}`;
  const lower = target.toLowerCase();
  const last = lower.split('/').pop() ?? lower;
  return `w:${last.replace(/\.(md|markdown|mdown)$/, '')}`;
}

/** The keys a link is found under: `{{embed ((id))}}` also under its block. */
function linkKeys({ kind, target, blockId }: { kind: string; target: string; blockId: string | null }): string[] {
  const key = linkKey(kind, target);
  return kind === 'embed' && blockId === target ? [key, linkKey('blockRef', target)] : [key];
}

function addTo(map: Map<string, Set<string>>, key: string, path: string): void {
  let set = map.get(key);
  if (!set) {
    set = new Set();
    map.set(key, set);
  }
  set.add(path);
}

function deleteFrom(map: Map<string, Set<string>>, key: string, path: string): void {
  const set = map.get(key);
  if (!set) return;
  set.delete(path);
  if (set.size === 0) map.delete(key);
}
