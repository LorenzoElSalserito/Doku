/**
 * The structured `doku-query` block (PRD V2.10.2): a small YAML document.
 *
 * ```yaml
 * from: notes            # notes | blocks | tasks | cards
 * where:
 *   - tags contains "project"
 *   - status != "closed"
 *   - due between [today, +14d]
 * sort: [due asc, priority desc]
 * group: status
 * view: kanban           # list | table | kanban | calendar | gallery
 * columns: [title, status, due]
 * limit: 200
 * ```
 *
 * Every error names its line and column; nothing is guessed.
 */
import { parseYamlValue } from '../markdown/frontmatter';
import { normalizePropertyKey } from '../markdown/properties';
import {
  COMPARE_OPS,
  MAX_QUERY_DEPTH,
  MAX_QUERY_LENGTH,
  QUERY_SOURCES,
  QUERY_VIEWS,
  type CompareOp,
  type Query,
  type QueryErrorCode,
  type QueryFilter,
  type QueryLiteral,
  type QueryParse,
  type QuerySort,
  type QuerySource,
  type QueryView,
} from './types';

const MAX_LIMIT = 10_000;
const KEYS = ['from', 'where', 'sort', 'group', 'view', 'columns', 'limit', 'title', 'date'] as const;
type Key = (typeof KEYS)[number];

class YamlFailure extends Error {
  constructor(
    readonly code: QueryErrorCode,
    readonly line: number,
    readonly column: number,
    readonly detail: string | null = null,
  ) {
    super(code);
  }
}

/** A scalar written somewhere in the text: its 0-based line and column. */
interface Item {
  text: string;
  line: number;
  column: number;
}

/** `text` without a trailing ` # comment`, quotes and brackets respected. */
function withoutComment(text: string): string {
  let quote: string | null = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (quote) {
      if (ch === '\\' && quote === '"') i += 1;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '#' && (i === 0 || /\s/.test(text[i - 1]!))) {
      return text.slice(0, i).trimEnd();
    }
  }
  return text.trimEnd();
}

/** Splits `[a, b, "c, d"]` into items, or throws at the first fault. */
function flowItems(item: Item): Item[] {
  const text = item.text;
  if (!text.endsWith(']')) throw new YamlFailure('bad-value', item.line, item.column + text.length - 1, text);
  const out: Item[] = [];
  let quote: string | null = null;
  let depth = 0;
  let start = 1;
  for (let i = 1; i < text.length; i += 1) {
    const ch = text[i]!;
    if (quote) {
      if (ch === '\\' && quote === '"') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '[') depth += 1;
    else if ((ch === ']' || ch === ',') && depth === 0) {
      const raw = text.slice(start, i);
      const lead = raw.length - raw.trimStart().length;
      if (raw.trim() !== '') out.push({ text: raw.trim(), line: item.line, column: item.column + start + lead });
      else if (ch === ',') throw new YamlFailure('bad-value', item.line, item.column + i, text);
      start = i + 1;
      if (ch === ']') {
        if (i !== text.length - 1) throw new YamlFailure('bad-value', item.line, item.column + i + 1, text);
        return out;
      }
    } else if (ch === ']') depth -= 1;
  }
  throw new YamlFailure('bad-value', item.line, item.column, text);
}

const isFlowList = (text: string) => text.startsWith('[') && !/^\[\[[^\]]*\]\]$/.test(text);

function unquote(item: Item): string {
  if (isFlowList(item.text)) throw new YamlFailure('bad-value', item.line, item.column, item.text);
  const parsed = parseYamlValue(item.text);
  if (!parsed.ok || Array.isArray(parsed.value)) throw new YamlFailure('bad-value', item.line, item.column, item.text);
  return String(parsed.value ?? '').trim();
}

/** A value of a condition; lists are split here (never by the YAML reader), at most `MAX_QUERY_DEPTH` deep. */
function literalOf(item: Item, depth = 0): QueryLiteral {
  if (isFlowList(item.text)) {
    if (depth >= MAX_QUERY_DEPTH) throw new YamlFailure('too-deep', item.line, item.column, null);
    return flowItems(item).map((child) => literalOf(child, depth + 1));
  }
  const parsed = parseYamlValue(item.text);
  if (!parsed.ok) throw new YamlFailure('bad-value', item.line, item.column, item.text);
  return parsed.value as QueryLiteral;
}

const OPS_BY_LENGTH = [...COMPARE_OPS].sort((a, b) => b.length - a.length);

/** `field op value`: one condition of `where`. */
function conditionOf(item: Item): QueryFilter {
  const text = item.text.trim();
  let field: string;
  let rest: number;
  if (text.startsWith('"') || text.startsWith("'")) {
    const close = text.indexOf(text[0]!, 1);
    if (close < 0) throw new YamlFailure('bad-condition', item.line, item.column, text);
    field = text.slice(1, close);
    rest = close + 1;
  } else {
    const match = /^[^\s=!<>]+/.exec(text);
    if (!match) throw new YamlFailure('bad-condition', item.line, item.column, text);
    field = match[0];
    rest = match[0].length;
  }
  const afterField = text.slice(rest);
  const lead = afterField.length - afterField.trimStart().length;
  const opText = afterField.trimStart();
  const opColumn = item.column + rest + lead;
  const op = OPS_BY_LENGTH.find((candidate) => {
    if (!opText.toLowerCase().startsWith(candidate)) return false;
    // Word operators need a space (or the end) after them.
    return /^[a-z]/.test(candidate) ? opText.length === candidate.length || /\s/.test(opText[candidate.length]!) : true;
  }) as CompareOp | undefined;
  if (!op) {
    if (opText === '') throw new YamlFailure('bad-condition', item.line, opColumn, text);
    throw new YamlFailure('unknown-operator', item.line, opColumn, opText.split(/\s/)[0] ?? opText);
  }
  const valueRaw = opText.slice(op.length);
  const valueText = valueRaw.trim();
  const valueItem: Item = { text: valueText, line: item.line, column: opColumn + op.length + (valueRaw.length - valueRaw.trimStart().length) };
  const key = normalizePropertyKey(field);
  if (op === 'exists') {
    if (valueText !== '') throw new YamlFailure('bad-condition', valueItem.line, valueItem.column, valueText);
    return { kind: 'compare', field: key, op, value: null };
  }
  if (valueText === '') throw new YamlFailure('bad-condition', item.line, item.column + item.text.length, text);
  const value = literalOf(valueItem);
  if ((op === 'between' && (!Array.isArray(value) || value.length !== 2)) || (op === 'in' && !Array.isArray(value))) {
    throw new YamlFailure('bad-condition', valueItem.line, valueItem.column, valueText);
  }
  return { kind: 'compare', field: key, op, value };
}

function sortOf(item: Item): QuerySort {
  const parts = unquote(item).split(/\s+/);
  const dir = (parts[1] ?? 'asc').toLowerCase();
  if (!parts[0] || parts.length > 2 || (dir !== 'asc' && dir !== 'desc')) {
    throw new YamlFailure('bad-value', item.line, item.column, item.text);
  }
  return { field: normalizePropertyKey(parts[0]), dir };
}

/** Parses the content of a ```` ```doku-query ```` block. */
export function parseDokuQuery(text: string): QueryParse {
  if (text.length > MAX_QUERY_LENGTH) {
    return { ok: false, error: { code: 'too-long', detail: null, line: 1, column: 1 } };
  }
  try {
    return { ok: true, query: readDokuQuery(text) };
  } catch (error) {
    if (error instanceof YamlFailure) {
      return { ok: false, error: { code: error.code, detail: error.detail, line: error.line + 1, column: error.column + 1 } };
    }
    throw error;
  }
}

function readDokuQuery(text: string): Query {
  const lines = text.split(/\r?\n|\r/);
  const entries = new Map<Key, { item: Item; values: Item[] | null }>();
  let current: { item: Item; values: Item[] | null } | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index]!;
    const indent = raw.length - raw.trimStart().length;
    const body = withoutComment(raw.trimStart());
    if (body === '') continue;
    if (indent > 0 || body.startsWith('- ') || body === '-') {
      const dash = /^-\s*/.exec(body);
      if (!dash || !current || current.item.text !== '') throw new YamlFailure('bad-line', index, indent, body);
      const value = body.slice(dash[0].length);
      if (value === '') throw new YamlFailure('bad-value', index, indent, body);
      (current.values ??= []).push({ text: value, line: index, column: indent + dash[0].length });
      continue;
    }
    const match = /^([A-Za-z][\w-]*)\s*:(\s*)(.*)$/.exec(body);
    if (!match) throw new YamlFailure('bad-line', index, indent, body);
    const key = match[1]!.toLowerCase() as Key;
    if (!KEYS.includes(key)) throw new YamlFailure('unknown-key', index, 0, match[1]!);
    if (entries.has(key)) throw new YamlFailure('duplicate-key', index, 0, match[1]!);
    current = { item: { text: match[3]!, line: index, column: match[1]!.length + 1 + match[2]!.length }, values: null };
    entries.set(key, current);
  }
  if (entries.size === 0) throw new YamlFailure('empty', 0, 0);

  /** The values of a key: a block list, a flow list or one scalar. */
  const listOf = (key: Key): Item[] => {
    const entry = entries.get(key);
    if (!entry) return [];
    if (entry.values) return entry.values;
    if (entry.item.text === '') throw new YamlFailure('bad-value', entry.item.line, entry.item.column, key);
    return entry.item.text.startsWith('[') ? flowItems(entry.item) : [entry.item];
  };
  const scalarOf = (key: Key): Item | null => {
    const entry = entries.get(key);
    if (!entry) return null;
    if (entry.values || entry.item.text === '') throw new YamlFailure('bad-value', entry.item.line, entry.item.column, key);
    return entry.item;
  };
  const oneOf = <T extends string>(key: Key, allowed: readonly T[], fallback: T): T => {
    const item = scalarOf(key);
    if (!item) return fallback;
    const value = unquote(item).toLowerCase();
    if (!allowed.includes(value as T)) throw new YamlFailure('bad-value', item.line, item.column, item.text);
    return value as T;
  };

  const from = oneOf<QuerySource>('from', QUERY_SOURCES, 'notes');
  const view = oneOf<QueryView>('view', QUERY_VIEWS, 'list');
  const conditions = listOf('where').map(conditionOf);
  const groupItem = scalarOf('group');
  let group = groupItem ? normalizePropertyKey(unquote(groupItem)) : null;
  if (view === 'kanban' && !group) {
    if (from !== 'tasks') {
      const item = scalarOf('view')!;
      throw new YamlFailure('kanban-group', item.line, item.column, null);
    }
    group = 'task';
  }
  const limitItem = scalarOf('limit');
  let limit: number | null = null;
  if (limitItem) {
    limit = Number(unquote(limitItem));
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      throw new YamlFailure('bad-value', limitItem.line, limitItem.column, limitItem.text);
    }
  }
  const titleItem = scalarOf('title');
  const dateItem = scalarOf('date');
  return {
    syntax: 'doku',
    from,
    filter: conditions.length === 0 ? null : conditions.length === 1 ? conditions[0]! : { kind: 'and', items: conditions },
    sort: listOf('sort').map(sortOf),
    group,
    view,
    columns: listOf('columns').map((item) => normalizePropertyKey(unquote(item))),
    limit,
    sample: null,
    title: titleItem ? unquote(titleItem) || null : null,
    dateField: dateItem ? normalizePropertyKey(unquote(dateItem)) : null,
  };
}
