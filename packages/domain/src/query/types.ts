/**
 * Queries over the vault (PRD V2.10): one model for the Logseq simple query
 * `{{query …}}` and the YAML `doku-query` block, evaluated on plain data so
 * the same code runs in the index process and in tests.
 */
import type { PropertyValue, TaskMarker } from '../vault/types';

export type QuerySyntax = 'simple' | 'doku';
/** What a query returns: whole notes, blocks, task blocks or card blocks. */
export type QuerySource = 'notes' | 'blocks' | 'tasks' | 'cards';
export type QueryView = 'list' | 'table' | 'kanban' | 'calendar' | 'gallery';
export const QUERY_VIEWS: readonly QueryView[] = ['list', 'table', 'kanban', 'calendar', 'gallery'];
export const QUERY_SOURCES: readonly QuerySource[] = ['notes', 'blocks', 'tasks', 'cards'];

/** Fields every row has, whatever its properties. */
export const BUILTIN_FIELDS = [
  'title',
  'path',
  'tags',
  'created',
  'modified',
  'text',
  'task',
  'priority',
  'scheduled',
  'deadline',
] as const;

export type CompareOp =
  | '='
  | '!='
  | '<'
  | '<='
  | '>'
  | '>='
  | 'contains'
  | 'startswith'
  | 'exists'
  | 'between'
  | 'in';
export const COMPARE_OPS: readonly CompareOp[] = [
  '=',
  '!=',
  '<=',
  '>=',
  '<',
  '>',
  'contains',
  'startswith',
  'exists',
  'between',
  'in',
];

export type QueryLiteral = string | number | boolean | null | QueryLiteral[];

export type QueryFilter =
  | { kind: 'and'; items: QueryFilter[] }
  | { kind: 'or'; items: QueryFilter[] }
  | { kind: 'not'; item: QueryFilter }
  /** `[[Note]]`: references the note (by title or alias), also through a tag. */
  | { kind: 'ref'; target: string }
  | { kind: 'tag'; tag: string }
  /** `"text"`: case-insensitive substring of the block text (or title / any block for notes). */
  | { kind: 'text'; text: string }
  | { kind: 'page'; names: string[] }
  | { kind: 'namespace'; name: string }
  | { kind: 'task'; markers: TaskMarker[] }
  | { kind: 'priority'; levels: ('A' | 'B' | 'C')[] }
  | { kind: 'property'; key: string; value: QueryLiteral | undefined; scope: 'block' | 'page' }
  | { kind: 'pageTags'; tags: string[] }
  | { kind: 'allPageTags' }
  /** Inclusive range of date expressions (`today`, `-7d`, `2026-10-01`). */
  | { kind: 'between'; from: string; to: string }
  | { kind: 'compare'; field: string; op: CompareOp; value: QueryLiteral };

export interface QuerySort {
  field: string;
  dir: 'asc' | 'desc';
}

export interface Query {
  syntax: QuerySyntax;
  from: QuerySource;
  filter: QueryFilter | null;
  sort: QuerySort[];
  group: string | null;
  view: QueryView;
  /** Columns or fields to show; empty = chosen from the results. */
  columns: string[];
  limit: number | null;
  sample: number | null;
  title: string | null;
  /** Field that places a row on the calendar; null = scheduled, deadline, `date`, journal day. */
  dateField: string | null;
}

/** Codes are localized by the renderer (`queries.errors.<code>`), `detail` is shown as written. */
export type QueryErrorCode =
  | 'empty'
  | 'too-long'
  | 'too-deep'
  | 'unclosed-paren'
  | 'unexpected-close'
  | 'unclosed-string'
  | 'unclosed-link'
  | 'unknown-filter'
  | 'missing-argument'
  | 'bad-argument'
  | 'bad-date'
  | 'unknown-key'
  | 'duplicate-key'
  | 'bad-value'
  | 'bad-line'
  | 'bad-condition'
  | 'unknown-operator'
  | 'kanban-group';

export interface QueryError {
  code: QueryErrorCode;
  detail: string | null;
  /** 1-based, relative to the query text. */
  line: number;
  column: number;
}

export type QueryParse = { ok: true; query: Query } | { ok: false; error: QueryError };

/** Longest query text accepted: queries are short, this bounds parsing work. */
export const MAX_QUERY_LENGTH = 8_000;
/** Deepest nesting of `(and (or (not …)))` accepted. */
export const MAX_QUERY_DEPTH = 32;
/** Most rows a query returns; `total` still counts every match. */
export const MAX_QUERY_ROWS = 2_000;

// ---------------------------------------------------------------- data

export interface QueryTaskData {
  marker: TaskMarker;
  done: boolean;
  priority: 'A' | 'B' | 'C' | null;
  scheduled: string | null;
  deadline: string | null;
}

export interface QueryBlockData {
  /** 0-based first and last line in the note. */
  line: number;
  endLine: number;
  /** Index of the parent in `QueryNoteData.blocks`. */
  parent: number | null;
  text: string;
  /** Normalized tags written in the block. */
  tags: string[];
  /** Lower-cased names this block links to (`[[folder/Note]]` gives `folder/note` and `note`). */
  refs: string[];
  /** Block properties by normalized key. */
  properties: Record<string, PropertyValue>;
  task: QueryTaskData | null;
  card: boolean;
}

export interface QueryNoteData {
  path: string;
  title: string;
  aliases: string[];
  /** Every tag of the note (front matter and text), normalized. */
  tags: string[];
  /** Tags of the front matter only (`page-tags`). */
  pageTags: string[];
  /** Front matter properties by normalized key. */
  properties: Record<string, PropertyValue>;
  /** Lower-cased link names of the whole note. */
  refs: string[];
  /** ISO dates. */
  modified: string;
  created: string | null;
  journalDate: string | null;
  /** First image of the note as written (`![](x.png)`, `![[x.png]]`), or null. */
  image: string | null;
  blocks: QueryBlockData[];
}

export interface QueryContext {
  today: string;
  /** 0 = Sunday … 6 = Saturday: first day of the week for `start-of-week`. */
  weekStart: number;
  /** Lower-cased names equivalent to `name` (its note's title and aliases); at least `name` itself. */
  namesOf(name: string): string[];
}

export interface QueryRow {
  kind: 'note' | 'block';
  path: string;
  /** Title of the note. */
  title: string;
  /** 0-based line of the block, null for a note. */
  line: number | null;
  /** First line of the block as written, to check it before a write (tasks). */
  lineText: string | null;
  /** Block text, null for a note. */
  text: string | null;
  /** Texts of the parent blocks, outermost first. */
  breadcrumb: string[];
  /** Field values: properties plus `title`, `path`, `tags`, `created`, `modified`, `task`, `priority`, `scheduled`, `deadline`. */
  values: Record<string, PropertyValue>;
  /** Where the row sits on a calendar. */
  date: string | null;
  image: string | null;
}

export interface QueryResult {
  rows: QueryRow[];
  /** Matches before `limit`. */
  total: number;
}
