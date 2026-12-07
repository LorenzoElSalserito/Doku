/**
 * Properties: Logseq `key:: value` lines inside blocks, key normalization,
 * typing of single values and vault-wide type inference (PRD V2.3.3, V2.8.1).
 */
import type { Note, PropertyType, PropertyValue } from '../vault/types';
import { typePlainScalar } from './frontmatter';

/**
 * Canonical form of a property key for lookups: trimmed, NFC, lower case,
 * runs of whitespace and `_` turned into `-` (`Due Date` = `due_date` = `due-date`).
 * The key as written stays in `Property.key`.
 */
export function normalizePropertyKey(key: string): string {
  return key
    .trim()
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
}

/** A `key:: value` line. `valueColumn` is the column where the raw value starts. */
export interface BlockPropertyMatch {
  key: string;
  raw: string;
  valueColumn: number;
}

// Key: a letter, digit or `_` then letters, digits, `_ - . / ? !`. No spaces.
const BLOCK_PROPERTY_RE = /^([\p{L}\p{N}_][\p{L}\p{N}\p{M}_\-./?!]*)::(?:[ \t]+|$)/u;

/**
 * Matches a Logseq property line (`key:: value`, leading whitespace allowed).
 * Returns null for anything else, including `key: value` and `a::b`.
 */
export function matchBlockProperty(line: string): BlockPropertyMatch | null {
  let start = 0;
  while (start < line.length && (line[start] === ' ' || line[start] === '\t')) start++;
  const m = BLOCK_PROPERTY_RE.exec(line.slice(start));
  if (!m) return null;
  const valueColumn = start + m[0].length;
  return { key: m[1]!, raw: line.slice(valueColumn).trim(), valueColumn };
}

/** Keys whose `::` value is a comma-separated list, as in Logseq. */
const LIST_KEYS = new Set(['alias', 'aliases', 'tags', 'tag']);

/**
 * Splits a value made only of wiki links separated by commas or spaces
 * (`[[A]], [[B]]`) into the link targets; null when there is other text.
 */
export function splitWikiLinkList(raw: string): string[] | null {
  const out: string[] = [];
  let i = 0;
  const s = raw.trim();
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t' || c === ',') {
      i++;
      continue;
    }
    if (!s.startsWith('[[', i)) return null;
    const close = s.indexOf(']]', i + 2);
    if (close < 0) return null;
    const inner = s.slice(i + 2, close);
    if (inner === '' || inner.includes('[')) return null;
    out.push(inner);
    i = close + 2;
  }
  return out.length > 0 ? out : null;
}

function stripLink(item: string): { text: string; link: boolean } {
  const m = /^\[\[([^[\]]+)\]\]$/.exec(item);
  return m ? { text: m[1]!, link: true } : { text: item, link: false };
}

/**
 * Types the raw value of a `key:: value` property. Only wiki links:
 * `link`/`linkList` (targets without brackets). `alias`/`tags` keys: list
 * split on commas, `#` and brackets removed. Otherwise boolean, number,
 * date, datetime or text; empty is null.
 */
export function parseBlockPropertyValue(
  key: string,
  raw: string,
): { value: PropertyValue; type: PropertyType } {
  const t = raw.trim();
  if (t === '') return { value: null, type: 'text' };
  if (LIST_KEYS.has(normalizePropertyKey(key))) {
    const items = t
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p !== '')
      .map((p) => (p.startsWith('#') ? p.slice(1) : p))
      .map((p) => (p.startsWith('[[') ? stripLink(p) : { text: p, link: false }));
    const allLinks = items.length > 0 && items.every((i) => i.link);
    return { value: items.map((i) => i.text), type: allLinks ? 'linkList' : 'list' };
  }
  const links = splitWikiLinkList(t);
  if (links)
    return links.length === 1
      ? { value: links[0]!, type: 'link' }
      : { value: links, type: 'linkList' };
  return typePlainScalar(t);
}

/**
 * Type of an already parsed value, without link information (links are
 * strings once parsed: use `Property.type` when available).
 */
export function typeOfValue(value: PropertyValue): PropertyType {
  if (Array.isArray(value)) return 'list';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  if (value === null) return 'text';
  const t = typePlainScalar(value).type;
  return t === 'date' || t === 'datetime' ? t : 'text';
}

/**
 * Most specific type compatible with both `a` and `b`: equal types stay,
 * `date`+`datetime` → `datetime`, `link`+`linkList` → `linkList`, a list
 * with anything else → `list` (a scalar is a one-item list), otherwise `text`.
 */
export function joinPropertyTypes(a: PropertyType, b: PropertyType): PropertyType {
  if (a === b) return a;
  const pair = (x: PropertyType, y: PropertyType): boolean =>
    (a === x && b === y) || (a === y && b === x);
  if (pair('date', 'datetime')) return 'datetime';
  if (pair('link', 'linkList')) return 'linkList';
  if (a === 'list' || b === 'list' || a === 'linkList' || b === 'linkList') return 'list';
  return 'text';
}

/**
 * Infers one type per normalized key over the whole vault, from front
 * matter and block properties: the most specific type compatible with all
 * non-null values (see `joinPropertyTypes`); keys with only null values are `text`.
 */
export function inferPropertyTypes(notes: readonly Note[]): Map<string, PropertyType> {
  const types = new Map<string, PropertyType | null>();
  const visit = (key: string, value: PropertyValue, type: PropertyType): void => {
    const k = normalizePropertyKey(key);
    const prev = types.get(k);
    if (value === null) {
      if (prev === undefined) types.set(k, null);
      return;
    }
    types.set(k, prev === undefined || prev === null ? type : joinPropertyTypes(prev, type));
  };
  for (const note of notes) {
    for (const p of note.frontmatter) visit(p.key, p.value, p.type);
    for (const b of note.blocks) for (const p of b.properties) visit(p.key, p.value, p.type);
  }
  const out = new Map<string, PropertyType>();
  for (const [k, t] of types) out.set(k, t ?? 'text');
  return out;
}
