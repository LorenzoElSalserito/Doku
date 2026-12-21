/**
 * The note graph (PRD V2.13; PLAN K9.1).
 *
 * Owns: turning the vault's notes and resolved links into nodes and edges,
 * with the filters of the graph view (tags, folder, orphans, daily notes,
 * tag nodes), the local graph of one note, search matches and colour groups.
 * Does not: read the index, lay the graph out (see `layout.ts`) or draw it.
 */
import { normalizeForSearch } from '../search/tokenize';
import { vaultPathDirname } from '../vault/paths';
import { isTagOrChild } from '../vault/tags';

/** A note as the index gives it to the graph. Tags are normalized (no `#`). */
export interface GraphSourceNote {
  path: string;
  title: string;
  tags: readonly string[];
  /** A daily note of the journal. */
  journal: boolean;
}

/** Notes and the links between them, already resolved to note paths. */
export interface GraphSource {
  notes: readonly GraphSourceNote[];
  links: readonly { from: string; to: string }[];
}

export interface GraphFilters {
  /** Notes with one of these tags (or a child tag); empty: every note. */
  tags: readonly string[];
  /** Notes in this folder or below it; `''`: the whole vault. */
  folder: string;
  /** Notes with no link in or out. */
  orphans: boolean;
  /** Daily notes. */
  journal: boolean;
  /** Tags as nodes of their own, joined to their notes. */
  tagNodes: boolean;
}

export const DEFAULT_GRAPH_FILTERS: GraphFilters = {
  tags: [],
  folder: '',
  orphans: true,
  journal: true,
  tagNodes: false,
};

export type ColorBy = 'folder' | 'tag';

export interface GraphNode {
  /** The note path, or `#tag` for a tag node. */
  id: string;
  kind: 'note' | 'tag';
  label: string;
  /** Note path; null for a tag. */
  path: string | null;
  /** Folder of the note (`''` at the vault root); `''` for a tag. */
  folder: string;
  /** First tag of the note, or the tag itself; null without tags. */
  tag: string | null;
  /** Notes that link here (the whole vault, filters aside); notes for a tag node. */
  backlinks: number;
  /** Links out of the note (the whole vault). */
  outlinks: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  kind: 'link' | 'tag';
}

export interface GraphModel {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/** Most nodes a local graph shows: the nearest ones win. */
const LOCAL_GRAPH_LIMIT = 400;
const MIN_RADIUS = 4;
const MAX_RADIUS = 18;

export const folderOfPath = vaultPathDirname;

function inFolder(path: string, folder: string): boolean {
  return folder === '' || path.startsWith(`${folder}/`);
}

/** Distinct links between two different notes that both exist. */
function uniqueLinks(source: GraphSource): { from: string; to: string }[] {
  const known = new Set(source.notes.map((note) => note.path));
  const seen = new Set<string>();
  const links: { from: string; to: string }[] = [];
  for (const link of source.links) {
    if (link.from === link.to || !known.has(link.from) || !known.has(link.to)) continue;
    const key = `${link.from}\n${link.to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    links.push(link);
  }
  return links;
}

function noteNode(note: GraphSourceNote, backlinks: number, outlinks: number): GraphNode {
  return {
    id: note.path,
    kind: 'note',
    label: note.title,
    path: note.path,
    folder: folderOfPath(note.path),
    tag: note.tags[0] ?? null,
    backlinks,
    outlinks,
  };
}

function tagNode(tag: string, notes: number): GraphNode {
  return { id: `#${tag}`, kind: 'tag', label: `#${tag}`, path: null, folder: '', tag, backlinks: notes, outlinks: 0 };
}

function counts(links: readonly { from: string; to: string }[]) {
  const into = new Map<string, number>();
  const out = new Map<string, number>();
  for (const { from, to } of links) {
    into.set(to, (into.get(to) ?? 0) + 1);
    out.set(from, (out.get(from) ?? 0) + 1);
  }
  return { into, out };
}

/** Tag nodes for the tags of `notes`, each joined to its notes. */
function withTagNodes(notes: readonly GraphSourceNote[], model: GraphModel): GraphModel {
  const members = new Map<string, string[]>();
  for (const note of notes) {
    for (const tag of new Set(note.tags)) {
      const list = members.get(tag) ?? [];
      list.push(note.path);
      members.set(tag, list);
    }
  }
  const tags = [...members.keys()].sort();
  return {
    nodes: [...model.nodes, ...tags.map((tag) => tagNode(tag, members.get(tag)!.length))],
    edges: [
      ...model.edges,
      ...tags.flatMap((tag) => members.get(tag)!.map((path) => ({ source: path, target: `#${tag}`, kind: 'tag' as const }))),
    ],
  };
}

/** The graph of the vault with `filters` applied. Nodes keep the order of `source.notes`. */
export function buildGraph(source: GraphSource, filters: GraphFilters = DEFAULT_GRAPH_FILTERS): GraphModel {
  const links = uniqueLinks(source);
  const { into, out } = counts(links);
  const visible = source.notes.filter(
    (note) =>
      inFolder(note.path, filters.folder) &&
      (filters.journal || !note.journal) &&
      (filters.orphans || into.has(note.path) || out.has(note.path)) &&
      (filters.tags.length === 0 || note.tags.some((tag) => filters.tags.some((wanted) => isTagOrChild(tag, wanted)))),
  );
  const shown = new Set(visible.map((note) => note.path));
  const model: GraphModel = {
    nodes: visible.map((note) => noteNode(note, into.get(note.path) ?? 0, out.get(note.path) ?? 0)),
    edges: links
      .filter(({ from, to }) => shown.has(from) && shown.has(to))
      .map(({ from, to }) => ({ source: from, target: to, kind: 'link' })),
  };
  return filters.tagNodes ? withTagNodes(visible, model) : model;
}

/**
 * The notes within `depth` links of `center`, links in either direction,
 * nearest first and at most `limit`; the center comes first. Empty when the
 * center is not a note of the vault.
 */
export function localGraph(
  source: GraphSource,
  center: string,
  depth: number,
  options: { tagNodes?: boolean; limit?: number } = {},
): GraphModel {
  const byPath = new Map(source.notes.map((note) => [note.path, note]));
  if (!byPath.has(center)) return { nodes: [], edges: [] };
  const links = uniqueLinks(source);
  const { into, out } = counts(links);
  const neighbours = new Map<string, Set<string>>();
  const join = (a: string, b: string) => {
    const set = neighbours.get(a) ?? new Set<string>();
    set.add(b);
    neighbours.set(a, set);
  };
  for (const { from, to } of links) {
    join(from, to);
    join(to, from);
  }

  const limit = options.limit ?? LOCAL_GRAPH_LIMIT;
  const reached = [center];
  const seen = new Set(reached);
  let ring = [center];
  for (let step = 0; step < Math.max(0, Math.floor(depth)) && ring.length > 0 && reached.length < limit; step += 1) {
    const next: string[] = [];
    for (const path of ring) {
      for (const other of [...(neighbours.get(path) ?? [])].sort()) {
        if (seen.has(other) || reached.length >= limit) continue;
        seen.add(other);
        reached.push(other);
        next.push(other);
      }
    }
    ring = next;
  }

  const notes = reached.map((path) => byPath.get(path)!);
  const model: GraphModel = {
    nodes: notes.map((note) => noteNode(note, into.get(note.path) ?? 0, out.get(note.path) ?? 0)),
    edges: links
      .filter(({ from, to }) => seen.has(from) && seen.has(to))
      .map(({ from, to }) => ({ source: from, target: to, kind: 'link' })),
  };
  return options.tagNodes ? withTagNodes(notes, model) : model;
}

/** Ids of the nodes whose label (or note path) holds `query`, accents and case aside. */
export function matchGraphNodes(model: GraphModel, query: string): Set<string> {
  const wanted = normalizeForSearch(query.trim());
  if (wanted === '') return new Set();
  return new Set(
    model.nodes
      .filter((node) => normalizeForSearch(node.label).includes(wanted) || (node.path !== null && normalizeForSearch(node.path).includes(wanted)))
      .map((node) => node.id),
  );
}

/**
 * The key a node is coloured by: its top folder or its first tag (null: the
 * neutral colour). A tag node is coloured only by tag.
 */
export function colorKey(node: GraphNode, by: ColorBy): string | null {
  if (by === 'tag') return node.tag;
  if (node.kind === 'tag') return null;
  return node.folder === '' ? null : node.folder.split('/')[0]!;
}

/**
 * Colour slots for the `slots` most common keys of `model`, most common
 * first (ties by name); every other key gets none and is drawn neutral.
 */
export function colorGroups(model: GraphModel, by: ColorBy, slots: number): Map<string, number> {
  const sizes = new Map<string, number>();
  for (const node of model.nodes) {
    const key = colorKey(node, by);
    if (key !== null) sizes.set(key, (sizes.get(key) ?? 0) + 1);
  }
  const ranked = [...sizes].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return new Map(ranked.slice(0, Math.max(0, slots)).map(([key], index) => [key, index]));
}

/** Notes and links between notes in `model`: tag nodes and their edges aside. */
export function graphCounts(model: GraphModel): { notes: number; links: number } {
  return {
    notes: model.nodes.filter((node) => node.kind === 'note').length,
    links: model.edges.filter((edge) => edge.kind === 'link').length,
  };
}

/** Node radius for `backlinks` notes linking in: grows with the square root, capped. */
export function nodeRadius(backlinks: number): number {
  return Math.min(MAX_RADIUS, MIN_RADIUS + 2 * Math.sqrt(Math.max(0, backlinks)));
}
