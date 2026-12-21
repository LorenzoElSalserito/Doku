/**
 * Logseq simple query (PRD V2.10.1): the text inside `{{query …}}`.
 *
 * `(and …)`, `(or …)`, `(not …)`, `[[Note]]`, `#tag`, `"text"`,
 * `(page "Note")`, `(namespace "Project")`, `(task TODO DOING)`,
 * `(priority A B)`, `(property key value)`, `(page-property key value)`,
 * `(page-tags tag)`, `(all-page-tags)`, `(between -7d today)`,
 * `(sort-by key asc|desc)`, `(sample n)`. Several top-level filters are
 * joined with `and`. A query made only of note-level filters returns
 * notes, otherwise blocks.
 */
import { normalizeTag } from '../markdown/inline';
import { normalizePropertyKey } from '../markdown/properties';
import type { TaskMarker } from '../vault/types';
import { resolveDateExpr } from './dates';
import {
  MAX_QUERY_DEPTH,
  MAX_QUERY_LENGTH,
  type Query,
  type QueryError,
  type QueryErrorCode,
  type QueryFilter,
  type QueryLiteral,
  type QueryParse,
  type QuerySort,
} from './types';

type Token =
  | { type: 'open' | 'close'; at: number }
  | { type: 'string' | 'link' | 'tag' | 'atom'; value: string; at: number };

class SyntaxFailure extends Error {
  constructor(
    readonly code: QueryErrorCode,
    readonly at: number,
    readonly detail: string | null = null,
  ) {
    super(code);
  }
}

/** 1-based line and column of offset `at` in `text`. */
export function positionAt(text: string, at: number): { line: number; column: number } {
  let line = 1;
  let start = 0;
  for (let i = 0; i < at && i < text.length; i += 1) {
    if (text[i] === '\n') {
      line += 1;
      start = i + 1;
    }
  }
  return { line, column: at - start + 1 };
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i]!;
    if (/\s/.test(ch)) {
      i += 1;
    } else if (ch === '(' || ch === ')') {
      tokens.push({ type: ch === '(' ? 'open' : 'close', at: i });
      i += 1;
    } else if (ch === '"') {
      let j = i + 1;
      let value = '';
      while (j < text.length && text[j] !== '"') {
        if (text[j] === '\\' && j + 1 < text.length) j += 1;
        value += text[j];
        j += 1;
      }
      if (j >= text.length) throw new SyntaxFailure('unclosed-string', i);
      tokens.push({ type: 'string', value, at: i });
      i = j + 1;
    } else if (text.startsWith('[[', i) || text.startsWith('#[[', i)) {
      const open = text.startsWith('#', i) ? i + 1 : i;
      const close = text.indexOf(']]', open + 2);
      if (close < 0) throw new SyntaxFailure('unclosed-link', i);
      const value = text.slice(open + 2, close).trim();
      tokens.push({ type: open === i ? 'link' : 'tag', value, at: i });
      i = close + 2;
    } else {
      let j = i;
      while (j < text.length && !/[\s()"]/.test(text[j]!)) j += 1;
      const word = text.slice(i, j);
      if (word.startsWith('#') && word.length > 1) tokens.push({ type: 'tag', value: word.slice(1), at: i });
      else tokens.push({ type: 'atom', value: word, at: i });
      i = j;
    }
  }
  return tokens;
}

type Node = { list: Node[]; at: number; end: number } | Exclude<Token, { type: 'open' | 'close' }>;

function readNodes(tokens: Token[]): Node[] {
  const stack: { list: Node[]; at: number }[] = [{ list: [], at: 0 }];
  for (const token of tokens) {
    if (token.type === 'open') {
      if (stack.length > MAX_QUERY_DEPTH) throw new SyntaxFailure('too-deep', token.at);
      stack.push({ list: [], at: token.at });
    } else if (token.type === 'close') {
      if (stack.length === 1) throw new SyntaxFailure('unexpected-close', token.at);
      const done = stack.pop()!;
      stack[stack.length - 1]!.list.push({ list: done.list, at: done.at, end: token.at });
    } else {
      stack[stack.length - 1]!.list.push(token as Exclude<Token, { type: 'open' | 'close' }>);
    }
  }
  if (stack.length > 1) throw new SyntaxFailure('unclosed-paren', stack[stack.length - 1]!.at);
  return stack[0]!.list;
}

const MARKERS = new Set<string>(['TODO', 'DOING', 'DONE', 'LATER', 'NOW', 'WAITING', 'IN-PROGRESS', 'CANCELED', 'CANCELLED']);
const PAGE_LEVEL = new Set<QueryFilter['kind']>(['page', 'namespace', 'pageTags', 'allPageTags']);
const SORT_FIELDS: Record<string, string> = { 'created-at': 'created', 'updated-at': 'modified', page: 'title', block: 'text' };

interface Options {
  sort: QuerySort[];
  sample: number | null;
}

function word(node: Node): string | null {
  return 'list' in node ? null : node.value;
}

function literal(node: Node): QueryLiteral {
  if ('list' in node) return null;
  if (node.type !== 'atom') return node.value;
  if (/^-?\d+(\.\d+)?$/.test(node.value)) return Number(node.value);
  if (node.value === 'true' || node.value === 'false') return node.value === 'true';
  return node.value;
}

function args(node: { list: Node[]; at: number; end: number }, min: number, name: string): Node[] {
  const rest = node.list.slice(1);
  if (rest.length < min) throw new SyntaxFailure('missing-argument', node.end, name);
  for (const arg of rest) {
    if ('list' in arg) throw new SyntaxFailure('bad-argument', arg.at, name);
  }
  return rest;
}

function filterOf(node: Node, options: Options): QueryFilter | null {
  if (!('list' in node)) {
    if (node.type === 'link') return { kind: 'ref', target: node.value };
    if (node.type === 'tag') return { kind: 'tag', tag: normalizeTag(node.value) };
    if (node.type === 'string') return { kind: 'text', text: node.value };
    throw new SyntaxFailure('unknown-filter', node.at, node.value);
  }
  const head = node.list[0];
  if (!head) throw new SyntaxFailure('empty', node.at);
  const name = word(head)?.toLowerCase();
  if (!name || 'list' in head || head.type !== 'atom') throw new SyntaxFailure('unknown-filter', head.at, word(head));
  switch (name) {
    case 'and':
    case 'or': {
      const items = filtersOf(node.list.slice(1), options);
      if (items.length === 0) return null;
      return items.length === 1 ? items[0]! : { kind: name, items };
    }
    case 'not': {
      const items = filtersOf(node.list.slice(1), options);
      if (items.length === 0) throw new SyntaxFailure('missing-argument', node.end, name);
      return { kind: 'not', item: items.length === 1 ? items[0]! : { kind: 'or', items } };
    }
    case 'page':
      return { kind: 'page', names: args(node, 1, name).map((arg) => word(arg)!) };
    case 'namespace':
      return { kind: 'namespace', name: word(args(node, 1, name)[0]!)! };
    case 'task':
    case 'todo': {
      const markers = args(node, 1, name).map((arg) => {
        const marker = word(arg)!.toUpperCase();
        if (!MARKERS.has(marker)) throw new SyntaxFailure('bad-argument', arg.at, word(arg));
        return marker as TaskMarker;
      });
      return { kind: 'task', markers };
    }
    case 'priority': {
      const levels = args(node, 1, name).map((arg) => {
        const level = word(arg)!.toUpperCase();
        if (level !== 'A' && level !== 'B' && level !== 'C') throw new SyntaxFailure('bad-argument', arg.at, word(arg));
        return level;
      });
      return { kind: 'priority', levels };
    }
    case 'property':
    case 'page-property': {
      const rest = args(node, 1, name);
      const key = normalizePropertyKey(word(rest[0]!)!.replace(/^:/, ''));
      return {
        kind: 'property',
        key,
        value: rest.length > 1 ? literal(rest[1]!) : undefined,
        scope: name === 'property' ? 'block' : 'page',
      };
    }
    case 'page-tags':
      return { kind: 'pageTags', tags: args(node, 1, name).map((arg) => normalizeTag(word(arg)!)) };
    case 'all-page-tags':
      return { kind: 'allPageTags' };
    case 'between': {
      const rest = args(node, 2, name);
      for (const arg of rest.slice(0, 2)) {
        // Checked against a fixed day: only the form matters here.
        if (resolveDateExpr(word(arg)!, '2000-01-01') === null) throw new SyntaxFailure('bad-date', arg.at, word(arg));
      }
      return { kind: 'between', from: word(rest[0]!)!, to: word(rest[1]!)! };
    }
    case 'sort-by': {
      const rest = args(node, 1, name);
      const raw = word(rest[0]!)!.replace(/^:/, '');
      const dirWord = rest[1] ? word(rest[1])!.toLowerCase() : 'asc';
      if (dirWord !== 'asc' && dirWord !== 'desc') throw new SyntaxFailure('bad-argument', rest[1]!.at, word(rest[1]!));
      options.sort.push({ field: SORT_FIELDS[raw.toLowerCase()] ?? normalizePropertyKey(raw), dir: dirWord });
      return null;
    }
    case 'sample': {
      const n = Number(word(args(node, 1, name)[0]!));
      if (!Number.isInteger(n) || n < 1) throw new SyntaxFailure('bad-argument', node.list[1]!.at, word(node.list[1]!));
      options.sample = n;
      return null;
    }
    default:
      throw new SyntaxFailure('unknown-filter', head.at, word(head));
  }
}

/** The filters of `nodes`; `sort-by` and `sample` go to `options` instead. */
function filtersOf(nodes: Node[], options: Options): QueryFilter[] {
  return nodes.map((node) => filterOf(node, options)).filter((f): f is QueryFilter => f !== null);
}

function onlyPageLevel(filter: QueryFilter): boolean {
  switch (filter.kind) {
    case 'and':
    case 'or':
      return filter.items.every(onlyPageLevel);
    case 'not':
      return onlyPageLevel(filter.item);
    case 'property':
      return filter.scope === 'page';
    default:
      return PAGE_LEVEL.has(filter.kind);
  }
}

function failure(text: string, code: QueryErrorCode, at: number, detail: string | null): QueryParse {
  const error: QueryError = { code, detail, ...positionAt(text, at) };
  return { ok: false, error };
}

/** Parses the text inside `{{query …}}`. */
export function parseSimpleQuery(text: string): QueryParse {
  if (text.length > MAX_QUERY_LENGTH) return failure(text, 'too-long', MAX_QUERY_LENGTH, null);
  try {
    const nodes = readNodes(tokenize(text));
    const options: Options = { sort: [], sample: null };
    const filters = filtersOf(nodes, options);
    if (filters.length === 0) return failure(text, 'empty', 0, null);
    const filter: QueryFilter = filters.length === 1 ? filters[0]! : { kind: 'and', items: filters };
    const query: Query = {
      syntax: 'simple',
      from: onlyPageLevel(filter) ? 'notes' : 'blocks',
      filter,
      sort: options.sort,
      group: null,
      view: 'list',
      columns: [],
      limit: null,
      sample: options.sample,
      title: null,
      dateField: null,
    };
    return { ok: true, query };
  } catch (error) {
    if (error instanceof SyntaxFailure) return failure(text, error.code, error.at, error.detail);
    throw error;
  }
}

/** The query text of a `{{query …}}` macro written on one line, or null. */
export function matchQueryMacro(line: string): string | null {
  const match = /^\s*(?:[-*+]\s+)?\{\{query(?:\s+([\s\S]*?))?\}\}\s*$/i.exec(line);
  return match ? (match[1] ?? '').trim() : null;
}
