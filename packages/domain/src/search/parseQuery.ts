/**
 * Search query language of the vault (PRD V2.9; PLAN K3.2).
 *
 * Owns: parsing a query string into text conditions and filters, and finding
 * where those conditions match inside a line of text.
 * Does not: rank, read files or know the index.
 *
 * Syntax (case-insensitive, accent-insensitive like the index):
 * - `word` every word must appear; the last one also matches as a prefix.
 * - `"exact phrase"` the words must appear in this order, side by side.
 * - `-word`, `-"phrase"` the note must not contain them.
 * - `tag:name`, `path:folder`, `prop:key=value` (or `prop:key` for "has the
 *   property"), `task:todo`, `task:done`, `has:canvas|link|task|tag|alias|image`.
 *   Every filter can be negated with `-`, and its value quoted: `tag:"my tag"`.
 * Unknown `key:value` pairs are plain words, so a URL or a time still matches.
 */
import { normalizeForSearch, tokenize } from './tokenize';

export const SEARCH_HAS_KINDS = ['canvas', 'link', 'task', 'tag', 'alias', 'image'] as const;
export type SearchHasKind = (typeof SEARCH_HAS_KINDS)[number];

export type SearchFilter =
  | { kind: 'tag'; value: string; negated: boolean }
  | { kind: 'path'; value: string; negated: boolean }
  | { kind: 'prop'; key: string; value: string | null; negated: boolean }
  | { kind: 'task'; value: 'todo' | 'done'; negated: boolean }
  | { kind: 'has'; value: SearchHasKind; negated: boolean };

export interface SearchQuery {
  /** Normalized tokens that must all appear. */
  terms: string[];
  /** Normalized token sequences that must appear side by side. */
  phrases: string[][];
  excludedTerms: string[];
  excludedPhrases: string[][];
  filters: SearchFilter[];
}

interface RawPart {
  negated: boolean;
  key: string | null;
  value: string;
  quoted: boolean;
}

/**
 * Splits on spaces; a quoted run keeps its spaces wherever it starts
 * (`"a b"`, `tag:"a b"`, `prop:k="a b"`). An unclosed quote runs to the end.
 */
function splitParts(input: string): RawPart[] {
  const parts: RawPart[] = [];
  let i = 0;
  while (i < input.length) {
    while (i < input.length && /\s/u.test(input[i]!)) i += 1;
    if (i >= input.length) break;
    let negated = false;
    if (input[i] === '-' && i + 1 < input.length && !/\s/u.test(input[i + 1]!)) {
      negated = true;
      i += 1;
    }
    let key: string | null = null;
    const keyMatch = /^([A-Za-z]+):(?=\S)/u.exec(input.slice(i));
    if (keyMatch) {
      key = keyMatch[1]!.toLowerCase();
      i += keyMatch[0].length;
    }
    const quoted = input[i] === '"';
    let value = '';
    while (i < input.length && !/\s/u.test(input[i]!)) {
      if (input[i] === '"') {
        const close = input.indexOf('"', i + 1);
        const end = close < 0 ? input.length : close;
        value += input.slice(i + 1, end);
        i = end + 1;
      } else {
        value += input[i];
        i += 1;
      }
    }
    parts.push({ negated, key, value, quoted });
  }
  return parts;
}

function toFilter(part: RawPart): SearchFilter | null {
  const { key, negated } = part;
  const value = part.value.trim();
  if (!key || !value) return null;
  switch (key) {
    case 'tag': {
      const tag = value.replace(/^#/, '').normalize('NFC').toLowerCase().replace(/\/+$/, '');
      return tag ? { kind: 'tag', value: tag, negated } : null;
    }
    case 'path':
      return { kind: 'path', value: normalizeForSearch(value), negated };
    case 'prop': {
      const eq = value.indexOf('=');
      const propKey = (eq < 0 ? value : value.slice(0, eq)).trim().toLowerCase();
      if (!propKey) return null;
      const propValue = eq < 0 ? null : normalizeForSearch(value.slice(eq + 1).trim());
      return { kind: 'prop', key: propKey, value: propValue, negated };
    }
    case 'task': {
      const state = value.toLowerCase();
      if (state === 'todo' || state === 'open') return { kind: 'task', value: 'todo', negated };
      if (state === 'done') return { kind: 'task', value: 'done', negated };
      return null;
    }
    case 'has': {
      const kind = value.toLowerCase() as SearchHasKind;
      return SEARCH_HAS_KINDS.includes(kind) ? { kind: 'has', value: kind, negated } : null;
    }
    default:
      return null;
  }
}

export function parseSearchQuery(input: string): SearchQuery {
  const query: SearchQuery = {
    terms: [],
    phrases: [],
    excludedTerms: [],
    excludedPhrases: [],
    filters: [],
  };
  for (const part of splitParts(input)) {
    const filter = toFilter(part);
    if (filter) {
      query.filters.push(filter);
      continue;
    }
    const text = part.key && !part.quoted ? `${part.key}:${part.value}` : part.value;
    const tokens = tokenize(part.key && part.quoted ? `${part.key} ${text}` : text);
    if (tokens.length === 0) continue;
    // Several tokens, quoted or from one word (`foo-bar`, `東京`), stay side by side.
    const isPhrase = tokens.length > 1;
    if (part.negated) {
      if (isPhrase) query.excludedPhrases.push(tokens);
      else query.excludedTerms.push(tokens[0]!);
    } else if (isPhrase) {
      query.phrases.push(tokens);
    } else {
      query.terms.push(tokens[0]!);
    }
  }
  return query;
}

/** Nothing to look for: no words, phrases or filters. */
export function isEmptySearchQuery(query: SearchQuery): boolean {
  return query.terms.length === 0 && query.phrases.length === 0 && query.filters.length === 0;
}

/** Tokens to look up in the full-text index: every term and phrase word. */
export function searchQueryTokens(query: SearchQuery): string[] {
  return [...query.phrases.flat(), ...query.terms];
}

const CJK_RE = /^[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/u;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A token starts at a word boundary, except CJK characters (one per token). */
function tokenPattern(token: string): string {
  return CJK_RE.test(token) ? escapeRegExp(token) : `(?<![\\p{L}\\p{N}])${escapeRegExp(token)}`;
}

/** The words side by side, the last one whole (a phrase is exact). */
function phrasePattern(tokens: string[]): string {
  const last = tokens[tokens.length - 1]!;
  const end = CJK_RE.test(last) ? '' : '(?![\\p{L}\\p{N}])';
  return (
    tokens
      .map((token, index) => {
        const separator =
          index === 0 ? '' : CJK_RE.test(token) ? '[^\\p{L}\\p{N}]*' : '[^\\p{L}\\p{N}]+';
        return separator + tokenPattern(token);
      })
      .join('') + end
  );
}

/** Normalized form of `text` and, for each of its characters, the source index. */
function normalizeWithMap(text: string): { normalized: string; source: number[] } {
  let normalized = '';
  const source: number[] = [];
  for (let i = 0; i < text.length; ) {
    const codePoint = text.codePointAt(i)!;
    const char = String.fromCodePoint(codePoint);
    const piece = normalizeForSearch(char);
    for (let k = 0; k < piece.length; k += 1) source.push(i);
    normalized += piece;
    i += char.length;
  }
  source.push(text.length);
  return { normalized, source };
}

/**
 * Where the query's words and phrases occur in `text`, as `[start, end)`
 * ranges of `text`, sorted and merged. Terms match as word prefixes, so the
 * word being typed is already highlighted; `wholeWords` (used to replace)
 * matches whole words only.
 */
export function findSearchMatches(
  text: string,
  query: SearchQuery,
  { wholeWords = false }: { wholeWords?: boolean } = {},
): [number, number][] {
  const patterns = [
    ...query.phrases.map(phrasePattern),
    ...query.terms.map((term) => (wholeWords ? phrasePattern([term]) : tokenPattern(term))),
  ];
  if (patterns.length === 0 || !text) return [];
  const { normalized, source } = normalizeWithMap(text);
  const ranges: [number, number][] = [];
  const re = new RegExp(patterns.join('|'), 'gu');
  for (const match of normalized.matchAll(re)) {
    const start = match.index;
    ranges.push([source[start]!, source[start + match[0].length]!]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([range[0], range[1]]);
  }
  return merged;
}

/** Whether the token sequence `phrase` occurs, side by side, in `text`. */
export function containsPhrase(text: string, phrase: string[]): boolean {
  return new RegExp(phrasePattern(phrase), 'u').test(normalizeForSearch(text));
}
