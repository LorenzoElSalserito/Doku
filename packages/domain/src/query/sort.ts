/** Sorting, grouping and default columns of query results (PRD V2.10.3). */
import type { PropertyValue } from '../vault/types';
import { BUILTIN_FIELDS, type Query, type QueryRow, type QuerySort } from './types';

const ISO_RE = /^\d{4}-\d{2}-\d{2}/;
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const MARKER_ORDER = ['NOW', 'DOING', 'IN-PROGRESS', 'LATER', 'TODO', 'WAITING', 'DONE', 'CANCELED', 'CANCELLED'];

function scalar(value: PropertyValue): Exclude<PropertyValue, PropertyValue[]> {
  if (Array.isArray(value)) return value.length === 0 ? null : scalar(value[0]!);
  return value === '' ? null : value;
}

/** Orders two values: numbers, dates, booleans and text; empty values last. */
export function compareValues(left: PropertyValue, right: PropertyValue): number {
  const a = scalar(left);
  const b = scalar(right);
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  const x = String(a);
  const y = String(b);
  if (ISO_RE.test(x) && ISO_RE.test(y)) return x < y ? -1 : x > y ? 1 : 0;
  return collator.compare(x, y);
}

/** What sorting and grouping read of a row. */
type Sortable = Pick<QueryRow, 'title' | 'path' | 'line' | 'values'>;

function compareField(field: string, a: Sortable, b: Sortable): number {
  if (field === 'task') {
    const rank = (row: Sortable) => {
      const index = MARKER_ORDER.indexOf(String(row.values.task));
      return index < 0 ? MARKER_ORDER.length : index;
    };
    return rank(a) - rank(b);
  }
  return compareValues(a.values[field] ?? null, b.values[field] ?? null);
}

/** Rows ordered by `sort`, then by note and line; stable. */
export function sortRows<R extends Sortable>(rows: readonly R[], sort: readonly QuerySort[]): R[] {
  return [...rows].sort((a, b) => {
    for (const { field, dir } of sort) {
      const diff = compareField(field, a, b);
      // Empty values stay last in both directions.
      const empty = (row: Sortable) => scalar(row.values[field] ?? null) === null;
      if (diff !== 0) return dir === 'desc' && !empty(a) && !empty(b) ? -diff : diff;
    }
    return collator.compare(a.title, b.title) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0) || (a.line ?? -1) - (b.line ?? -1);
  });
}

export interface QueryGroup<R extends Sortable = QueryRow> {
  /** Text of the value, null for the "no value" group. */
  key: string | null;
  value: PropertyValue;
  rows: R[];
}

/** Text of a value for grouping and display (`[[x]]` keeps its name). */
export function valueKey(value: PropertyValue): string | null {
  const one = scalar(value);
  if (one === null) return null;
  return String(one).replace(/^\[\[(.*)\]\]$/, '$1');
}

/**
 * Rows split by the value of `field` (the first one, for a list): one
 * group per value, the "no value" group last. `keys` adds empty groups so
 * a kanban column survives its last card.
 */
export function groupRows<R extends Sortable>(rows: readonly R[], field: string, keys: readonly string[] = []): QueryGroup<R>[] {
  const groups = new Map<string | null, QueryGroup<R>>();
  for (const key of keys) groups.set(key, { key, value: key, rows: [] });
  for (const row of rows) {
    const value = row.values[field] ?? null;
    const key = valueKey(value);
    const found = [...groups.keys()].find((k) => k !== null && key !== null && k.toLowerCase() === key.toLowerCase());
    const group: QueryGroup<R> = groups.get(found ?? key) ?? { key, value: scalar(value), rows: [] };
    group.rows.push(row);
    groups.set(group.key, group);
  }
  const list = [...groups.values()];
  const rank = (key: string | null) => (field === 'task' && key !== null ? MARKER_ORDER.indexOf(key.toUpperCase()) : -1);
  return list.sort((a, b) => {
    if (a.key === null || b.key === null) return a.key === b.key ? 0 : a.key === null ? 1 : -1;
    const ra = rank(a.key);
    const rb = rank(b.key);
    if (ra >= 0 && rb >= 0) return ra - rb;
    return compareValues(a.value, b.value);
  });
}

const HIDDEN_KEYS = new Set<string>([...BUILTIN_FIELDS, 'aliases', 'alias', 'id', 'collapsed', 'doku-mode']);
const MAX_AUTO_COLUMNS = 6;

/** The query's columns, or the title (text for blocks) and the most used properties. */
export function columnsFor(query: Pick<Query, 'columns' | 'from'>, rows: readonly Pick<QueryRow, 'values'>[]): string[] {
  if (query.columns.length > 0) return query.columns;
  const first = query.from === 'notes' ? ['title'] : ['text', 'title'];
  if (query.from === 'tasks' || rows.some((row) => row.values.task)) first.push('task');
  const counts = new Map<string, number>();
  for (const row of rows) {
    for (const [key, value] of Object.entries(row.values)) {
      if (HIDDEN_KEYS.has(key) || value === null || value === '') continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const extra = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || collator.compare(a[0], b[0]))
    .slice(0, Math.max(0, MAX_AUTO_COLUMNS - first.length))
    .map(([key]) => key);
  return [...first, ...extra];
}
