/**
 * YAML front matter, the subset notes actually use (PRD V2.3.2, V2.3.3).
 *
 * Supported: a top-level mapping of `key: value` with plain, single- and
 * double-quoted scalars, numbers, booleans, null, dates (`YYYY-MM-DD`),
 * date-times (`YYYY-MM-DDTHH:mm[:ss]`), flow lists (`[a, "b"]`), block lists
 * (`- a`), block scalars (`|`, `>`), comments, and wiki links (`"[[X]]"`).
 * Nested mappings are skipped (value null). Never throws: malformed input
 * yields a `ParseWarning` and the note stays indexable.
 */
import type { ParseWarning, Property, PropertyType, PropertyValue } from '../vault/types';

/** A scalar or list read from YAML, with its type. `ok` is false when the input was malformed. */
export interface YamlValue {
  value: PropertyValue;
  type: PropertyType;
  ok: boolean;
}

export interface FrontmatterResult {
  /** True when a closed front matter block was found. */
  present: boolean;
  /** First line of the body (0 when there is no valid front matter). */
  bodyStart: number;
  properties: Property[];
  /** Last line (inclusive) of each property, parallel to `properties`. */
  propertyEndLines: number[];
  warnings: ParseWarning[];
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATETIME_RE =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?$/;
const NUMBER_RE = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
const WIKI_ONLY_RE = /^\[\[([^[\]]+)\]\]$/;

/** True when `y-m-d` is a real calendar date. */
export function isValidDate(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1) return false;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!;
  return d <= days;
}

/**
 * Types an unquoted scalar: null (`''`, `~`, `null`), boolean, number,
 * date, datetime, link (`[[X]]`, value `X`) or text.
 */
export function typePlainScalar(raw: string): { value: PropertyValue; type: PropertyType } {
  const t = raw.trim();
  if (t === '' || t === '~' || t === 'null' || t === 'Null' || t === 'NULL')
    return { value: null, type: 'text' };
  if (t === 'true' || t === 'True' || t === 'TRUE') return { value: true, type: 'boolean' };
  if (t === 'false' || t === 'False' || t === 'FALSE') return { value: false, type: 'boolean' };
  if (NUMBER_RE.test(t)) {
    const n = Number(t);
    if (Number.isFinite(n)) return { value: n, type: 'number' };
  }
  let m = DATE_RE.exec(t);
  if (m && isValidDate(+m[1]!, +m[2]!, +m[3]!)) return { value: t, type: 'date' };
  m = DATETIME_RE.exec(t);
  if (
    m &&
    isValidDate(+m[1]!, +m[2]!, +m[3]!) &&
    +m[4]! < 24 &&
    +m[5]! < 60 &&
    (m[6] === undefined || +m[6] < 60)
  ) {
    return { value: t.replace(' ', 'T'), type: 'datetime' };
  }
  const w = WIKI_ONLY_RE.exec(t);
  if (w) return { value: w[1]!, type: 'link' };
  return { value: t, type: 'text' };
}

/** Removes a trailing YAML comment (` #...`) from an unquoted scalar. */
export function stripComment(s: string): string {
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '#' && (i === 0 || s[i - 1] === ' ' || s[i - 1] === '\t')) return s.slice(0, i);
  }
  return s;
}

/** Reads a quoted scalar starting at `s[0]`; returns the string and the index after the closing quote. */
export function readQuoted(s: string): { text: string; end: number } | null {
  const q = s[0];
  // Fast path: no escapes before the closing quote.
  const close = s.indexOf(q!, 1);
  if (close > 0 && (q === "'" ? s[close + 1] !== "'" : s.lastIndexOf('\\', close) < 1)) {
    return { text: s.slice(1, close), end: close + 1 };
  }
  let out = '';
  for (let i = 1; i < s.length; i++) {
    const c = s[i]!;
    if (q === "'") {
      if (c === "'") {
        if (s[i + 1] === "'") {
          out += "'";
          i++;
          continue;
        }
        return { text: out, end: i + 1 };
      }
      out += c;
      continue;
    }
    if (c === '"') return { text: out, end: i + 1 };
    if (c === '\\' && i + 1 < s.length) {
      const e = s[++i]!;
      if (e === 'n') out += '\n';
      else if (e === 't') out += '\t';
      else if (e === 'r') out += '\r';
      else if (e === '0') out += '\0';
      else if (e === 'u' && /^[0-9a-fA-F]{4}$/.test(s.slice(i + 1, i + 5))) {
        out += String.fromCharCode(parseInt(s.slice(i + 1, i + 5), 16));
        i += 4;
      } else out += e;
      continue;
    }
    out += c;
  }
  return null;
}

/** Splits the inside of a flow list on top-level commas, honouring quotes and brackets. */
function splitFlow(inner: string): string[] | null {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c === '"' || c === "'") {
      const q = readQuoted(inner.slice(i));
      if (!q) return null;
      i += q.end - 1;
    } else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth < 0) return null;
    } else if (c === ',' && depth === 0) {
      parts.push(inner.slice(start, i));
      start = i + 1;
    }
  }
  if (depth !== 0) return null;
  const last = inner.slice(start);
  if (last.trim() !== '' || parts.length > 0) parts.push(last);
  return parts.map((p) => p.trim()).filter((p, idx, arr) => p !== '' || idx < arr.length - 1);
}

/** Types a list of parsed items: `linkList` when every item is a link, else `list`. */
function listOf(items: YamlValue[]): YamlValue {
  const ok = items.every((i) => i.ok);
  if (items.length > 0 && items.every((i) => i.type === 'link')) {
    return { value: items.map((i) => i.value), type: 'linkList', ok };
  }
  return { value: items.map((i) => i.value), type: 'list', ok };
}

/**
 * Parses one YAML value written on a single line: quoted or plain scalar,
 * or flow list. Quoted strings are text unless they are exactly a wiki link.
 */
export function parseYamlValue(raw: string): YamlValue {
  const t = raw.trim();
  if (t.startsWith('"') || t.startsWith("'")) {
    const q = readQuoted(t);
    if (!q) return { value: t, type: 'text', ok: false };
    const rest = stripComment(t.slice(q.end)).trim();
    const w = WIKI_ONLY_RE.exec(q.text);
    const v: YamlValue = w
      ? { value: w[1]!, type: 'link', ok: true }
      : { value: q.text, type: 'text', ok: true };
    if (rest !== '') v.ok = false;
    return v;
  }
  if (t.startsWith('[')) {
    const w = WIKI_ONLY_RE.exec(stripComment(t).trim());
    if (w) return { value: w[1]!, type: 'link', ok: true };
    const close = findFlowEnd(t);
    if (close < 0) return { value: t, type: 'text', ok: false };
    const rest = stripComment(t.slice(close + 1)).trim();
    const parts = splitFlow(t.slice(1, close));
    if (!parts || rest !== '') return { value: t, type: 'text', ok: false };
    return listOf(parts.map((p) => parseYamlValue(p)));
  }
  if (t.startsWith('{')) {
    return { value: stripComment(t).trim(), type: 'text', ok: findFlowEnd(t) >= 0 };
  }
  const s = typePlainScalar(stripComment(t));
  return { ...s, ok: true };
}

/** Index of the bracket closing the flow collection that opens at `s[0]`, or -1. */
export function findFlowEnd(s: string): number {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") {
      const q = readQuoted(s.slice(i));
      if (!q) return -1;
      i += q.end - 1;
    } else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

export function indentOf(line: string): number {
  let i = 0;
  while (i < line.length && (line[i] === ' ' || line[i] === '\t')) i++;
  return i;
}

function isBlank(line: string): boolean {
  return line.trim() === '';
}

/** Finds the `:` that ends a mapping key (followed by space, tab or end of line). */
export function keyColon(line: string): number {
  if (line.startsWith('"') || line.startsWith("'")) {
    const q = readQuoted(line);
    if (!q) return -1;
    return line[q.end] === ':' && (q.end + 1 === line.length || /[ \t]/.test(line[q.end + 1]!))
      ? q.end
      : -1;
  }
  for (let i = 0; i < line.length; i++) {
    if (line[i] === ':' && (i + 1 === line.length || line[i + 1] === ' ' || line[i + 1] === '\t'))
      return i;
    if (line[i] === '#' && i > 0 && (line[i - 1] === ' ' || line[i - 1] === '\t')) return -1;
  }
  return -1;
}

function warn(code: ParseWarning['code'], line: number, message: string): ParseWarning {
  return { code, line, message };
}

/**
 * Parses the front matter at the top of `lines` (BOM already removed).
 * The block opens with `---` on line 0 and closes with `---` or `...`.
 */
export function parseFrontmatterLines(lines: readonly string[]): FrontmatterResult {
  const result: FrontmatterResult = {
    present: false,
    bodyStart: 0,
    properties: [],
    propertyEndLines: [],
    warnings: [],
  };
  if (lines.length === 0 || lines[0]!.trimEnd() !== '---') return result;
  let close = -1;
  for (let i = 1; i < lines.length; i++) {
    const t = lines[i]!.trimEnd();
    if (t === '---' || t === '...') {
      close = i;
      break;
    }
  }
  if (close < 0) {
    result.warnings.push(
      warn(
        'frontmatter-unclosed',
        0,
        'Front matter opened with --- is never closed; read as body text.',
      ),
    );
    return result;
  }
  result.present = true;
  result.bodyStart = close + 1;
  let i = 1;
  while (i < close) {
    const line = lines[i]!;
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      i++;
      continue;
    }
    if (indentOf(line) > 0 || trimmed === '-' || trimmed.startsWith('- ')) {
      result.warnings.push(
        warn('frontmatter-malformed', i, `Unexpected line in front matter: "${trimmed}".`),
      );
      i++;
      continue;
    }
    const colon = keyColon(line);
    if (colon <= 0) {
      result.warnings.push(
        warn('frontmatter-malformed', i, `Expected "key: value" in front matter: "${trimmed}".`),
      );
      i++;
      continue;
    }
    let key = line.slice(0, colon).trim();
    if (key.startsWith('"') || key.startsWith("'")) key = readQuoted(key)?.text ?? key;
    const rest = line.slice(colon + 1).trim();
    const startLine = i;
    // Lines that belong to this key: indented, list items or blank.
    let j = i + 1;
    let last = i;
    while (j < close) {
      const l = lines[j]!;
      if (isBlank(l)) {
        j++;
        continue;
      }
      if (indentOf(l) > 0 || l.trim() === '-' || l.startsWith('- ')) {
        last = j;
        j++;
        continue;
      }
      break;
    }
    const child = lines.slice(i + 1, last + 1);
    const value = readEntryValue(rest, child);
    if (!value.ok) {
      result.warnings.push(
        warn('frontmatter-malformed', startLine, `Malformed value for "${key}" in front matter.`),
      );
    }
    result.properties.push({
      key,
      value: value.value,
      type: value.type,
      source: 'frontmatter',
      line: startLine,
    });
    result.propertyEndLines.push(last);
    i = last + 1;
  }
  return result;
}

/** Value of a mapping entry: inline part `rest` plus its indented child lines. */
function readEntryValue(rest: string, child: string[]): YamlValue {
  const inline = stripComment(rest).trim();
  const nonBlank = child.filter((l) => !isBlank(l));
  if (inline === '' || /^[|>][+-]?$/.test(inline)) {
    if (nonBlank.length === 0) return { value: null, type: 'text', ok: true };
    if (inline.startsWith('|') || inline.startsWith('>')) {
      const min = Math.min(...nonBlank.map(indentOf));
      const body = child.map((l) => (isBlank(l) ? '' : l.slice(min)));
      while (body.length > 0 && body[body.length - 1] === '') body.pop();
      const text = inline.startsWith('|')
        ? body.join('\n')
        : body.join(' ').replace(/ {2,}/g, ' ').trim();
      return { value: text, type: 'text', ok: true };
    }
    const first = nonBlank[0]!.trim();
    if (first === '-' || first.startsWith('- ')) {
      const itemIndent = indentOf(nonBlank[0]!);
      const items: YamlValue[] = [];
      let ok = true;
      for (const l of nonBlank) {
        const t = l.trim();
        if (indentOf(l) === itemIndent && (t === '-' || t.startsWith('- '))) {
          const itemRaw = t.slice(1).trim();
          if (keyColon(itemRaw) > 0 && !itemRaw.startsWith('[')) {
            items.push({ value: itemRaw, type: 'text', ok: true });
          } else items.push(parseYamlValue(itemRaw));
        } else if (indentOf(l) <= itemIndent) ok = false;
      }
      const list = listOf(items);
      list.ok = list.ok && ok;
      return list;
    }
    // Nested mapping: not representable as a property value.
    return { value: null, type: 'text', ok: true };
  }
  if (nonBlank.length > 0) {
    if (/^["'[{]/.test(inline)) {
      // Flow collection or quoted scalar spanning several lines.
      return parseYamlValue([inline, ...nonBlank.map((l) => l.trim())].join(' '));
    }
    // Plain multi-line scalar: folded with spaces.
    return {
      value: [inline, ...nonBlank.map((l) => stripComment(l).trim())].join(' '),
      type: 'text',
      ok: true,
    };
  }
  return parseYamlValue(rest);
}

/** Convenience wrapper: parses the front matter of a whole source string (BOM and CRLF accepted). */
export function parseFrontmatter(source: string): FrontmatterResult {
  const s = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;
  return parseFrontmatterLines(s.split(/\r\n|\r|\n/));
}

/** The text of a note without its front matter: what a printed page shows. */
export function noteBody(source: string): string {
  const frontmatter = parseFrontmatter(source);
  return frontmatter.present ? source.split('\n').slice(frontmatter.bodyStart).join('\n') : source;
}
