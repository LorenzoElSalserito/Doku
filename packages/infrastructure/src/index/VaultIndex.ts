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
import { resolveLink, tokenize, type LinkCatalog, type LinkResolution } from '@doku/domain';
import type { BacklinkHit, IndexStatus, NoteSummary, SearchHit } from '@doku/application';
import { FullTextIndex } from './FullTextIndex.js';
import type { NoteRecord } from './noteRecord.js';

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
    for (const key of titleKeys(record)) addTo(this.byTitle, key, record.path);
    addTo(this.byTitleOnly, record.title.toLowerCase(), record.path);
    for (const alias of record.aliases) addTo(this.byAlias, alias.toLowerCase(), record.path);
    addTo(this.byLowerPath, record.path.toLowerCase(), record.path);
    for (const tag of record.tags) addTo(this.byTag, tag, record.path);
    for (const property of record.properties) {
      addTo(this.byProperty, property.key.toLowerCase(), record.path);
    }
    for (const link of record.links) {
      addTo(this.byLinkTarget, linkKey(link.kind, link.target), record.path);
    }
    for (const id of record.blockIds) this.byBlockId.set(id, record.path);
    this.openTasks += record.openTasks;
    if (record.warnings.length > 0) this.warnedNotes += 1;
    this.fullText.set(record.path, record.terms);
  }

  remove(path: string): void {
    const record = this.records.get(path);
    if (!record) return;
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
      deleteFrom(this.byLinkTarget, linkKey(link.kind, link.target), path);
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
      const lines = new Set<number>();
      for (const link of source.links) {
        if (!keys.has(linkKey(link.kind, link.target)) || lines.has(link.line)) continue;
        const resolved = resolveLink(link as Parameters<typeof resolveLink>[0], sourcePath, this);
        if (resolved.status !== 'resolved' || resolved.path !== path) continue;
        lines.add(link.line);
        hits.push({ sourcePath, sourceTitle: source.title, line: link.line });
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
