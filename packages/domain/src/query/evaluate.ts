/**
 * Runs a query on vault data (PRD V2.10). Pure: the index process feeds the
 * notes that may match (`mayMatch` on the index records first, then the
 * parsed files), tests feed fixtures.
 */
import { normalizeTag } from '../markdown/inline';
import { isTagOrChild } from '../vault/tags';
import type { PropertyValue, TaskMarker } from '../vault/types';
import { resolveDateExpr } from './dates';
import { sortRows } from './sort';
import {
  BUILTIN_FIELDS,
  MAX_QUERY_ROWS,
  type Query,
  type QueryBlockData,
  type QueryContext,
  type QueryFilter,
  type QueryLiteral,
  type QueryNoteData,
  type QueryResult,
  type QueryRow,
  type QuerySort,
} from './types';

const DATE_FIELDS = new Set(['created', 'modified', 'scheduled', 'deadline', 'date']);
const ISO_RE = /^\d{4}-\d{2}-\d{2}/;
const MARKER_ALIASES: Partial<Record<TaskMarker, TaskMarker>> = { 'IN-PROGRESS': 'DOING', CANCELLED: 'CANCELED' };

const markerKey = (marker: TaskMarker): TaskMarker => MARKER_ALIASES[marker] ?? marker;
const lower = (value: unknown): string => String(value).trim().toLowerCase();
const unwrapLink = (text: string): string => /^\[\[(.*)\]\]$/.exec(text)?.[1] ?? text;
const isoOf = (value: unknown): string | null => (typeof value === 'string' && ISO_RE.test(value) ? value.slice(0, 10) : null);

/** Under `name/` as a folder, or as a title (Logseq stores `a/b` as `a___b`). */
function inNamespace(path: string, title: string, name: string): boolean {
  const prefix = `${lower(name).replace(/\/+$/, '')}/`;
  return path.toLowerCase().startsWith(prefix) || title.toLowerCase().replace(/___/g, '/').startsWith(prefix);
}

/** A block with what it inherits from its parents (Logseq "path refs"). */
interface Subject {
  note: QueryNoteData;
  block: QueryBlockData | null;
  index: number;
  pathTags: string[];
  pathRefs: string[];
}

/** Value of `field` for a note (block null) or a block of it. */
export function fieldValue(note: QueryNoteData, block: QueryBlockData | null, field: string): PropertyValue {
  switch (field) {
    case 'title':
    case 'page':
      return note.title;
    case 'path':
      return note.path;
    case 'tags':
      return block ? block.tags : note.tags;
    case 'created':
      return note.created;
    case 'modified':
      return note.modified;
    case 'text':
      return block ? block.text : null;
    case 'task':
      return block?.task?.marker ?? null;
    case 'priority':
      return block?.task?.priority ?? null;
    case 'scheduled':
      return block?.task?.scheduled ?? null;
    case 'deadline':
      return block?.task?.deadline ?? null;
  }
  return block?.properties[field] ?? note.properties[field] ?? null;
}

function isEmpty(value: PropertyValue): boolean {
  return value === null || value === '' || (Array.isArray(value) && value.length === 0);
}

/** `expected` as the field reads it: date words become ISO dates for date fields. */
function literalFor(field: string, actual: PropertyValue, expected: QueryLiteral, ctx: QueryContext): QueryLiteral {
  if (typeof expected !== 'string') return expected;
  const dateLike = DATE_FIELDS.has(field) || isoOf(actual) !== null;
  return dateLike ? (resolveDateExpr(expected, ctx.today, ctx.weekStart) ?? expected) : expected;
}

function equals(field: string, actual: PropertyValue, expected: QueryLiteral): boolean {
  if (Array.isArray(actual)) return actual.some((item) => equals(field, item, expected));
  if (actual === null || Array.isArray(expected)) return false;
  if (field === 'tags') return isTagOrChild(normalizeTag(String(actual)), normalizeTag(String(expected)));
  if (typeof actual === 'number' && typeof expected === 'number') return actual === expected;
  if (isoOf(actual) && typeof expected === 'string' && isoOf(expected)) return isoOf(actual) === isoOf(expected);
  return lower(unwrapLink(String(actual))) === lower(unwrapLink(String(expected)));
}

function order(actual: PropertyValue, expected: QueryLiteral): number | null {
  if (actual === null || Array.isArray(actual) || expected === null || Array.isArray(expected)) return null;
  if (typeof actual === 'number' || typeof expected === 'number') {
    const a = Number(actual);
    const b = Number(expected);
    return Number.isNaN(a) || Number.isNaN(b) ? null : a - b;
  }
  const a = isoOf(actual) ?? lower(actual);
  const b = isoOf(expected) ?? lower(expected);
  return a < b ? -1 : a > b ? 1 : 0;
}

function compare(subject: Subject, filter: Extract<QueryFilter, { kind: 'compare' }>, ctx: QueryContext): boolean {
  const actual = fieldValue(subject.note, subject.block, filter.field);
  const resolve = (value: QueryLiteral) => literalFor(filter.field, actual, value, ctx);
  const values = Array.isArray(actual) ? actual : [actual];
  switch (filter.op) {
    case 'exists':
      return !isEmpty(actual);
    case '=':
      return equals(filter.field, actual, resolve(filter.value));
    case '!=':
      return !equals(filter.field, actual, resolve(filter.value));
    case 'contains': {
      const expected = resolve(filter.value);
      if (Array.isArray(actual) || filter.field === 'tags') return equals(filter.field, actual, expected);
      return actual !== null && lower(actual).includes(lower(expected));
    }
    case 'startswith':
      return values.some((value) => value !== null && lower(value).startsWith(lower(resolve(filter.value))));
    case 'in':
      return Array.isArray(filter.value) && filter.value.some((item) => equals(filter.field, actual, resolve(item)));
    case 'between': {
      if (!Array.isArray(filter.value)) return false;
      const lo = resolve(filter.value[0] ?? null);
      const hi = resolve(filter.value[1] ?? null);
      return values.some((value) => {
        const a = order(value, lo);
        const b = order(value, hi);
        return a !== null && b !== null && a >= 0 && b <= 0;
      });
    }
    default: {
      const expected = resolve(filter.value);
      return values.some((value) => {
        const diff = order(value, expected);
        if (diff === null) return false;
        return filter.op === '<' ? diff < 0 : filter.op === '<=' ? diff <= 0 : filter.op === '>' ? diff > 0 : diff >= 0;
      });
    }
  }
}

function propertyMatches(actual: PropertyValue | undefined, expected: QueryLiteral | undefined): boolean {
  if (actual === undefined || isEmpty(actual)) return false;
  return expected === undefined || equals('', actual, expected);
}

/** Calendar day of a note or block: scheduled, deadline, `date`, journal day. */
export function subjectDate(note: QueryNoteData, block: QueryBlockData | null, dateField: string | null = null): string | null {
  if (dateField) return isoOf(fieldValue(note, block, dateField));
  if (block?.task?.scheduled) return block.task.scheduled;
  if (block?.task?.deadline) return block.task.deadline;
  return isoOf(block?.properties.date) ?? isoOf(note.properties.date) ?? note.journalDate;
}

function matches(subject: Subject, filter: QueryFilter, ctx: QueryContext): boolean {
  const { note, block } = subject;
  const anyBlock = (test: (b: QueryBlockData) => boolean) => (block ? test(block) : note.blocks.some(test));
  switch (filter.kind) {
    case 'and':
      return filter.items.every((item) => matches(subject, item, ctx));
    case 'or':
      return filter.items.some((item) => matches(subject, item, ctx));
    case 'not':
      return !matches(subject, filter.item, ctx);
    case 'ref': {
      const names = new Set(ctx.namesOf(filter.target).map(lower));
      const refs = block ? [...subject.pathRefs, ...subject.pathTags] : [...note.refs, ...note.tags];
      return refs.some((ref) => names.has(ref));
    }
    case 'tag': {
      const tags = block ? subject.pathTags : note.tags;
      const refs = block ? subject.pathRefs : note.refs;
      return tags.some((tag) => isTagOrChild(tag, filter.tag)) || refs.includes(filter.tag);
    }
    case 'text': {
      const needle = lower(filter.text);
      if (block) return block.text.toLowerCase().includes(needle);
      return note.title.toLowerCase().includes(needle) || note.blocks.some((b) => b.text.toLowerCase().includes(needle));
    }
    case 'page': {
      const names = new Set(filter.names.flatMap((name) => ctx.namesOf(name)).map(lower));
      return names.has(lower(note.title)) || note.aliases.some((alias) => names.has(lower(alias)));
    }
    case 'namespace':
      return inNamespace(note.path, note.title, filter.name);
    case 'task': {
      const wanted = new Set(filter.markers.map(markerKey));
      return anyBlock((b) => b.task !== null && wanted.has(markerKey(b.task.marker)));
    }
    case 'priority':
      return anyBlock((b) => b.task?.priority != null && filter.levels.includes(b.task.priority));
    case 'property':
      if (filter.scope === 'page') return propertyMatches(note.properties[filter.key], filter.value);
      if (block) return propertyMatches(block.properties[filter.key], filter.value);
      return (
        propertyMatches(note.properties[filter.key], filter.value) ||
        note.blocks.some((b) => propertyMatches(b.properties[filter.key], filter.value))
      );
    case 'pageTags':
      return note.pageTags.some((tag) => filter.tags.some((wanted) => isTagOrChild(tag, wanted)));
    case 'allPageTags':
      return note.pageTags.length > 0;
    case 'between': {
      const from = resolveDateExpr(filter.from, ctx.today, ctx.weekStart);
      const to = resolveDateExpr(filter.to, ctx.today, ctx.weekStart);
      // As in Logseq: the journal day of the note first, then the block's dates.
      const date = note.journalDate ?? subjectDate(note, block);
      return from !== null && to !== null && date !== null && date >= from && date <= to;
    }
    case 'compare':
      return compare(subject, filter, ctx);
  }
}

function subjectsOf(note: QueryNoteData, from: Query['from']): Subject[] {
  if (from === 'notes') return [{ note, block: null, index: -1, pathTags: note.tags, pathRefs: note.refs }];
  const out: Subject[] = [];
  const inherited: { tags: string[]; refs: string[] }[] = [];
  note.blocks.forEach((block, index) => {
    const parent = block.parent !== null ? inherited[block.parent] : undefined;
    const own = { tags: [...(parent?.tags ?? []), ...block.tags], refs: [...(parent?.refs ?? []), ...block.refs] };
    inherited.push(own);
    if (from === 'tasks' && !block.task) return;
    if (from === 'cards' && !block.card) return;
    out.push({ note, block, index, pathTags: own.tags, pathRefs: own.refs });
  });
  return out;
}

function breadcrumbOf(note: QueryNoteData, block: QueryBlockData): string[] {
  const trail: string[] = [];
  let parent = block.parent;
  while (parent !== null && trail.length < 16) {
    const up = note.blocks[parent];
    if (!up) break;
    trail.unshift(up.text);
    parent = up.parent;
  }
  return trail;
}

function rowOf(subject: Subject, query: Query): QueryRow {
  const { note, block } = subject;
  const values: Record<string, PropertyValue> = { ...note.properties };
  if (block) Object.assign(values, block.properties);
  for (const field of BUILTIN_FIELDS) values[field] = fieldValue(note, block, field);
  return {
    kind: block ? 'block' : 'note',
    path: note.path,
    title: note.title,
    line: block ? block.line : null,
    lineText: null,
    text: block ? block.text : null,
    breadcrumb: block ? breadcrumbOf(note, block) : [],
    values,
    date: subjectDate(note, block, query.dateField),
    image: note.image,
  };
}

/** Evaluates `query` on `notes`; rows are sorted, limited and counted. */
export function evaluateQuery(
  query: Query,
  notes: readonly QueryNoteData[],
  ctx: QueryContext,
  random: () => number = Math.random,
  /** Most rows returned (the flashcard deck asks for all of them). */
  maxRows: number = MAX_QUERY_ROWS,
): QueryResult {
  let matched: Subject[] = [];
  for (const note of notes) {
    const subjects = subjectsOf(note, query.from);
    const hits = new Set<number>();
    for (const subject of subjects) {
      if (query.filter && !matches(subject, query.filter, ctx)) continue;
      // A block whose parent matched is shown under it, not again.
      if (query.from === 'blocks' && subject.block) {
        let parent = subject.block.parent;
        let covered = false;
        while (parent !== null) {
          if (hits.has(parent)) {
            covered = true;
            break;
          }
          parent = note.blocks[parent]?.parent ?? null;
        }
        hits.add(subject.index);
        if (covered) continue;
      }
      matched.push(subject);
    }
  }
  if (query.sample !== null && matched.length > query.sample) {
    const pool = [...matched];
    matched = [];
    while (matched.length < query.sample) matched.push(pool.splice(Math.floor(random() * pool.length), 1)[0]!);
  }
  // Sorting reads only the sorted fields; whole rows are built for the rows returned.
  const sorted = sortRows(
    matched.map((subject) => ({
      subject,
      title: subject.note.title,
      path: subject.note.path,
      line: subject.block ? subject.block.line : null,
      values: sortValues(subject, query.sort),
    })),
    query.sort,
  );
  const limit = Math.min(query.limit ?? maxRows, maxRows);
  return { rows: sorted.slice(0, limit).map((item) => rowOf(item.subject, query)), total: sorted.length };
}

/** The values `sort` reads, as `rowOf` gives them. */
function sortValues({ note, block }: Subject, sort: readonly QuerySort[]): Record<string, PropertyValue> {
  const values: Record<string, PropertyValue> = {};
  for (const { field } of sort) {
    if ((BUILTIN_FIELDS as readonly string[]).includes(field)) values[field] = fieldValue(note, block, field);
    else if (block && Object.hasOwn(block.properties, field)) values[field] = block.properties[field]!;
    else if (Object.hasOwn(note.properties, field)) values[field] = note.properties[field]!;
  }
  return values;
}

/** What the index knows of a note without reading it. */
export interface QueryNoteSummary {
  path: string;
  title: string;
  aliases: string[];
  tags: string[];
  refs: string[];
  propertyKeys: string[];
  tasks: number;
  cards: number;
}

/**
 * False when the note certainly has no match, so its file need not be read:
 * the cheap first pass over the index (PLAN K7.1).
 */
export function mayMatch(query: Query, summary: QueryNoteSummary, ctx: QueryContext): boolean {
  if (query.from === 'tasks' && summary.tasks === 0) return false;
  if (query.from === 'cards' && summary.cards === 0) return false;
  return query.filter === null || mayMatchFilter(query.filter, summary, ctx);
}

function mayMatchFilter(filter: QueryFilter, s: QueryNoteSummary, ctx: QueryContext): boolean {
  switch (filter.kind) {
    case 'and':
      return filter.items.every((item) => mayMatchFilter(item, s, ctx));
    case 'or':
      return filter.items.some((item) => mayMatchFilter(item, s, ctx));
    case 'ref': {
      const names = new Set(ctx.namesOf(filter.target).map(lower));
      return [...s.refs, ...s.tags].some((ref) => names.has(ref));
    }
    case 'tag':
      return s.tags.some((tag) => isTagOrChild(tag, filter.tag)) || s.refs.includes(filter.tag);
    case 'page': {
      const names = new Set(filter.names.flatMap((name) => ctx.namesOf(name)).map(lower));
      return names.has(lower(s.title)) || s.aliases.some((alias) => names.has(lower(alias)));
    }
    case 'namespace':
      return inNamespace(s.path, s.title, filter.name);
    case 'task':
    case 'priority':
      return s.tasks > 0;
    case 'property':
      return s.propertyKeys.includes(filter.key);
    case 'pageTags':
      return s.tags.some((tag) => filter.tags.some((wanted) => isTagOrChild(tag, wanted)));
    case 'allPageTags':
      return s.tags.length > 0;
    case 'compare':
      if ((BUILTIN_FIELDS as readonly string[]).includes(filter.field) || filter.field === 'page' || filter.op === '!=') return true;
      return s.propertyKeys.includes(filter.field);
    default:
      return true;
  }
}

