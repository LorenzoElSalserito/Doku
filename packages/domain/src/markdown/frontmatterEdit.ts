/**
 * Lossless edits of YAML front matter and Logseq block properties (PRD
 * V2.8.1).
 *
 * Owns: writing one property at a time. Every other byte of the note stays
 * as it was: the other keys, their order, comments, blank lines, quoting,
 * the BOM and each line ending. The edited entry keeps its key as written,
 * its trailing comment and its list style (flow `[a, b]` or block `- a`).
 * Does not: parse the whole note or check types against a schema.
 */
import type { PropertyType, PropertyValue } from '../vault/types';
import {
  findFlowEnd,
  indentOf,
  keyColon,
  parseFrontmatterLines,
  readQuoted,
  stripComment,
  typePlainScalar,
  type FrontmatterResult,
} from './frontmatter';
import { matchBlockProperty, normalizePropertyKey } from './properties';
import { dominantLineEnding, parseDocument, serializeDocument, type SourceLine } from './serialize';

/** A typed value to write; `type` decides quoting (text `2` stays text: `"2"`). */
export interface PropertyWrite {
  value: PropertyValue;
  type: PropertyType;
}

const INDICATOR_START = /^[-?:,[\]{}#&*!|>'"%@`]/;

/** True when `text` reads back from a plain YAML scalar as this same text. */
function isPlainSafe(text: string): boolean {
  if (text === '' || text !== text.trim()) return false;
  if (INDICATOR_START.test(text) && !/^[-?:][^\s]/.test(text)) return false;
  if (/^[-?:]$/.test(text) || text.startsWith('- ')) return false;
  if (text.includes(': ') || text.endsWith(':') || text.includes(' #') || /[\n\r\t]/.test(text))
    return false;
  const read = typePlainScalar(text);
  return read.type === 'text' && read.value === text;
}

function doubleQuote(text: string): string {
  return `"${text
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')}"`;
}

function singleQuote(text: string): string {
  return `'${text.replace(/'/g, "''")}'`;
}

/** One scalar as YAML text. `quote` is the quote style of the value being replaced, if any. */
function formatScalar(value: PropertyValue, type: PropertyType, quote: '"' | "'" | null): string {
  if (value === null || value === '') return '';
  if (Array.isArray(value)) return formatFlowList(value, type, quote);
  if (typeof value === 'number' || typeof value === 'boolean') {
    return type === 'text' ? doubleQuote(String(value)) : String(value);
  }
  if (type === 'link' || type === 'linkList') return doubleQuote(`[[${value}]]`);
  if ((type === 'date' || type === 'datetime') && typePlainScalar(value).type === type) return value;
  if (type === 'number' && typePlainScalar(value).type === 'number') return value;
  if (type === 'boolean' && typePlainScalar(value).type === 'boolean') return value;
  if (quote === null && isPlainSafe(value)) return value;
  if (quote === "'" && !/[\n\r\t]/.test(value)) return singleQuote(value);
  return doubleQuote(value);
}

/** List item as YAML: bare when it reads back as the same text, else quoted. */
function formatItem(item: PropertyValue, type: PropertyType, quote: '"' | "'" | null): string {
  if (typeof item !== 'string') return formatScalar(item, 'number', null);
  if (type === 'linkList') return doubleQuote(`[[${item}]]`);
  if (quote === null && isPlainSafe(item) && !/[,[\]{}]/.test(item)) return item;
  if (quote === "'" && !/[\n\r\t]/.test(item)) return singleQuote(item);
  return doubleQuote(item);
}

function formatFlowList(items: PropertyValue[], type: PropertyType, quote: '"' | "'" | null): string {
  return `[${items.map((item) => formatItem(item, type, quote)).join(', ')}]`;
}

/** Key as YAML: bare when it can be read back, else double-quoted. */
function formatKey(key: string): string {
  return /^[^\s#'"[\]{},&*!|>%@`-][^:#]*$/.test(key) && !/\s$/.test(key) && !key.includes(': ')
    ? key
    : doubleQuote(key);
}

/** The value text after `key:` on the first line of an entry, and the comment that follows it. */
function splitValueAndComment(rest: string): { value: string; comment: string } {
  const lead = rest.length - rest.trimStart().length;
  const t = rest.trimStart();
  let end: number;
  if (t.startsWith('"') || t.startsWith("'")) {
    end = readQuoted(t)?.end ?? t.length;
  } else if (t.startsWith('[') || t.startsWith('{')) {
    const close = findFlowEnd(t);
    end = close < 0 ? t.length : close + 1;
  } else {
    end = stripComment(t).trimEnd().length;
  }
  const after = t.slice(end);
  const comment = /^\s*#/.test(after) ? after.trimEnd() : '';
  return { value: rest.slice(0, lead + end), comment };
}

/** The front matter of `lines`, or null when there is no closed block. */
function locate(lines: readonly string[]): FrontmatterResult | null {
  const fm = parseFrontmatterLines(lines);
  return fm.present ? fm : null;
}

function findEntry(fm: FrontmatterResult, key: string): number {
  const wanted = normalizePropertyKey(key);
  return fm.properties.findIndex((property) => normalizePropertyKey(property.key) === wanted);
}

/** Lines of one entry `key: value`, keeping the style of `old` (the lines it replaces). */
function entryLines(key: string, write: PropertyWrite, old: string[] | null): string[] {
  const first = old?.[0] ?? null;
  const colon = first !== null ? keyColon(first) : -1;
  const keyText = first !== null && colon > 0 ? first.slice(0, colon) : formatKey(key);
  const rest = first !== null && colon > 0 ? first.slice(colon + 1) : '';
  const { value: oldValue, comment } = splitValueAndComment(rest);
  const trimmedOld = oldValue.trim();
  const quote = trimmedOld.startsWith('"') ? '"' : trimmedOld.startsWith("'") ? "'" : null;
  const suffix = comment ? ` ${comment.trim()}` : '';
  const { value, type } = write;

  if (Array.isArray(value)) {
    const children = old?.slice(1).filter((line) => line.trim() !== '') ?? [];
    const blockStyle = trimmedOld === '' && children.length > 0 && children[0]!.trim().startsWith('-');
    if (blockStyle && value.length > 0) {
      const indent = ' '.repeat(indentOf(children[0]!));
      const itemQuote = children[0]!.trim().slice(1).trim().startsWith("'") ? "'" : null;
      return [
        `${keyText}:${suffix}`,
        ...value.map((item) => `${indent}- ${formatItem(item, type, itemQuote)}`),
      ];
    }
    return [`${keyText}: ${formatFlowList(value, type, null)}${suffix}`];
  }
  if (typeof value === 'string' && /[\n\r]/.test(value) && type === 'text') {
    return [`${keyText}: |${suffix}`, ...value.split(/\r\n|\r|\n/).map((line) => (line ? `  ${line}` : ''))];
  }
  const text = formatScalar(value, type, quote);
  return [text === '' ? `${keyText}:${suffix}` : `${keyText}: ${text}${suffix}`];
}

function withLines(source: string, edit: (lines: SourceLine[], eol: SourceLine['eol']) => void): string {
  const doc = parseDocument(source);
  edit(doc.lines, dominantLineEnding(doc));
  return serializeDocument(doc);
}

function replaceRange(
  lines: SourceLine[],
  start: number,
  end: number,
  texts: string[],
  eol: SourceLine['eol'],
): void {
  const lastEol = lines[end]!.eol;
  const next: SourceLine[] = texts.map((text, i) => ({
    text,
    eol: i === texts.length - 1 ? lastEol : (lines[start + i]?.eol || eol),
  }));
  lines.splice(start, end - start + 1, ...next);
}

/**
 * Sets front matter key `key` to `write`. An existing key (matched as
 * `normalizePropertyKey` does) is rewritten in place; a new key goes after
 * the last entry; a note without front matter gets one at the top.
 */
export function setFrontmatterProperty(source: string, key: string, write: PropertyWrite): string {
  return withLines(source, (lines, eol) => {
    const texts = lines.map((line) => line.text);
    const fm = locate(texts);
    if (!fm) {
      const block = ['---', ...entryLines(key, write, null), '---'];
      lines.splice(0, 0, ...block.map((text) => ({ text, eol })));
      return;
    }
    const index = findEntry(fm, key);
    if (index >= 0) {
      const start = fm.properties[index]!.line;
      const end = fm.propertyEndLines[index]!;
      replaceRange(lines, start, end, entryLines(key, write, texts.slice(start, end + 1)), eol);
      return;
    }
    // After the last entry, before any trailing comment or blank line; else before the closing `---`.
    const ends = fm.propertyEndLines;
    const at = ends.length > 0 ? ends[ends.length - 1]! + 1 : fm.bodyStart - 1;
    lines.splice(at, 0, ...entryLines(key, write, null).map((text) => ({ text, eol })));
  });
}

/** Removes front matter key `key` and its value lines; no-op when it is absent. */
export function removeFrontmatterProperty(source: string, key: string): string {
  return withLines(source, (lines) => {
    const fm = locate(lines.map((line) => line.text));
    if (!fm) return;
    const index = findEntry(fm, key);
    if (index < 0) return;
    const start = fm.properties[index]!.line;
    lines.splice(start, fm.propertyEndLines[index]! - start + 1);
  });
}

/** Renames front matter key `from` to `to`, keeping its value lines untouched. */
export function renameFrontmatterProperty(source: string, from: string, to: string): string {
  return withLines(source, (lines) => {
    const fm = locate(lines.map((line) => line.text));
    if (!fm) return;
    const index = findEntry(fm, from);
    if (index < 0) return;
    const line = lines[fm.properties[index]!.line]!;
    line.text = formatKey(to.trim()) + line.text.slice(keyColon(line.text));
  });
}

/** Raw text of a `key:: value` property (Logseq writes lists comma-separated). */
export function formatBlockPropertyValue(write: PropertyWrite): string {
  const { value, type } = write;
  if (value === null) return '';
  const one = (item: PropertyValue, link: boolean): string =>
    link ? `[[${String(item)}]]` : String(item);
  if (Array.isArray(value)) return value.map((item) => one(item, type === 'linkList')).join(', ');
  return one(value, type === 'link');
}

/**
 * Sets `key:: value` on the block that spans lines `start`–`end`. An
 * existing property line keeps its key and indentation; a new one goes after
 * the block's other property lines, or right after its first line, indented
 * like the block's text. A null write removes the line.
 */
export function setBlockProperty(
  source: string,
  block: { startLine: number; endLine: number },
  key: string,
  write: PropertyWrite | null,
): string {
  return withLines(source, (lines, eol) => {
    const wanted = normalizePropertyKey(key);
    let lastProperty = -1;
    for (let i = block.startLine; i <= block.endLine && i < lines.length; i += 1) {
      const match = matchBlockProperty(lines[i]!.text);
      if (!match) continue;
      lastProperty = i;
      if (normalizePropertyKey(match.key) !== wanted) continue;
      if (write === null) {
        lines.splice(i, 1);
        return;
      }
      const raw = formatBlockPropertyValue(write);
      const head = lines[i]!.text.slice(0, match.valueColumn).replace(/[ \t]*$/, '');
      lines[i]!.text = raw === '' ? head : `${head} ${raw}`;
      return;
    }
    if (write === null) return;
    const first = lines[block.startLine]!.text;
    const marker = /^(\s*)(?:[-*+]|\d+[.)])(\s+)/.exec(first);
    const indent = marker ? ' '.repeat(marker[0].length) : first.slice(0, indentOf(first));
    const raw = formatBlockPropertyValue(write);
    const at = (lastProperty >= 0 ? lastProperty : block.startLine) + 1;
    const line = { text: `${indent}${key.trim()}::${raw === '' ? '' : ` ${raw}`}`, eol };
    if (at >= lines.length) {
      // The block ends the file: the new line takes over the missing terminator.
      lines[lines.length - 1]!.eol = eol;
      lines.push({ ...line, eol: '' });
    } else lines.splice(at, 0, line);
  });
}
