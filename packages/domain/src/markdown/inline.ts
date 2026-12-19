/**
 * Inline scanner for one source line: links of every V2.5.1 syntax and tags
 * (V2.8.2), skipping code spans and backslash escapes.
 *
 * Linear in the line length: bracket and code-span pairs are precomputed
 * with a stack, and every forward search for a closer is cached so no
 * character is scanned more than a constant number of times.
 *
 * Tag rule: `#` at line start or after whitespace, then a Unicode letter,
 * `_` or emoji, then letters, digits, marks, `_`, `-`, `/` or emoji
 * (`#tag`, `#nested/tag`, `#città`, `#[[tag con spazi]]`). So `#123`,
 * `# Heading`, `a#b`, URL anchors and `[#A]` are not tags; hex colours that
 * contain a digit (`#a1b2c3`, `#f00`) are not tags; `#fff` is a tag.
 */
import type { Link, LinkKind } from '../vault/types';

const TAG_RE =
  /[\p{L}_\p{Extended_Pictographic}](?:[\p{L}\p{N}\p{M}_\-/\p{Extended_Pictographic}]|\u200d|\ufe0f)*/uy;
const HEX_COLOUR_RE = /^(?=.*\d)[0-9a-f]{3}(?:[0-9a-f]{1}|[0-9a-f]{3}|[0-9a-f]{5})?$/i;
const BLOCK_ID_RE = /^[A-Za-z0-9_-]+$/;
const SCHEME_RE = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const ASCII_PUNCT = '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';

/** Normalized tag name: no `#`, NFC, lower case, no trailing `/`. Empty when invalid. */
export function normalizeTag(tag: string): string {
  let t = tag.trim();
  if (t.startsWith('#')) t = t.slice(1);
  if (t.startsWith('[[') && t.endsWith(']]')) t = t.slice(2, -2);
  return t.normalize('NFC').toLowerCase().replace(/\/+$/, '').trim();
}

/**
 * The tag written at `s[at]` (which must be `#`), read as `scanInline` reads
 * it: `#tag`, `#a/b`, `#[[two words]]`; null for `#123`, hex colours and a
 * lone `#`. What comes before `#` is the caller's check. `end` is the index
 * after the tag.
 */
export function matchTag(s: string, at: number): { tag: string; end: number } | null {
  if (s[at] !== '#') return null;
  if (s.startsWith('[[', at + 1)) {
    const close = s.indexOf(']]', at + 3);
    if (close < 0) return null;
    const tag = normalizeTag(s.slice(at + 3, close));
    return tag !== '' && !tag.includes('[') ? { tag, end: close + 2 } : null;
  }
  TAG_RE.lastIndex = at + 1;
  const m = TAG_RE.exec(s);
  if (!m || HEX_COLOUR_RE.test(m[0])) return null;
  const tag = normalizeTag(m[0]);
  return tag !== '' ? { tag, end: at + 1 + m[0].length } : null;
}

/** Splits the inside of `[[...]]` into target, heading, block id and alias. */
export function parseWikiInner(inner: string): {
  target: string;
  heading: string | null;
  blockId: string | null;
  alias: string | null;
} {
  let ref = inner;
  let alias: string | null = null;
  const bar = inner.indexOf('|');
  if (bar >= 0) {
    ref = inner.slice(0, bar);
    alias = inner.slice(bar + 1).trim();
    if (ref.endsWith('\\')) ref = ref.slice(0, -1); // `[[A\|b]]` inside tables
  }
  let heading: string | null = null;
  let blockId: string | null = null;
  const hash = ref.indexOf('#');
  if (hash >= 0) {
    const frag = ref.slice(hash + 1).trim();
    ref = ref.slice(0, hash);
    if (frag.startsWith('^')) blockId = frag.slice(1);
    else heading = frag;
  }
  return { target: ref.trim(), heading, blockId, alias };
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/**
 * Target of a Markdown link destination, or null when it is not a vault
 * link: URLs and any `scheme:` (`https:`, `mailto:`, `C:`), protocol-relative
 * `//`, root-absolute `/x` and pure anchors `#x` are rejected. Path and
 * fragment are URL-decoded separately.
 */
export function parseMarkdownDestination(
  dest: string,
): { target: string; heading: string | null; blockId: string | null } | null {
  let d = dest.trim();
  if (d.startsWith('<')) {
    const end = d.indexOf('>');
    d = end < 0 ? d.slice(1) : d.slice(1, end);
  } else {
    const ws = d.search(/[ \t]/);
    if (ws >= 0) d = d.slice(0, ws);
  }
  if (d === '' || d.startsWith('#') || d.startsWith('/') || SCHEME_RE.test(d)) return null;
  const hash = d.indexOf('#');
  const path = hash >= 0 ? d.slice(0, hash) : d;
  const frag = hash >= 0 ? safeDecode(d.slice(hash + 1)) : null;
  const target = safeDecode(path);
  if (target === '') return null;
  if (frag === null || frag === '') return { target, heading: null, blockId: null };
  if (frag.startsWith('^')) return { target, heading: null, blockId: frag.slice(1) };
  return { target, heading: frag, blockId: null };
}

/** Pairs of `[`/`]` and `(`/`)` on a line, ignoring escaped characters: index → matching index. */
function matchPairs(s: string, open: string, close: string): Int32Array {
  const match = new Int32Array(s.length).fill(-1);
  const stack: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') i++;
    else if (c === open) stack.push(i);
    else if (c === close && stack.length > 0) match[stack.pop()!] = i;
  }
  return match;
}

/** Code spans: start of an opening backtick run → index just after the closing run. */
function codeSpans(s: string): Map<number, number> {
  const spans = new Map<number, number>();
  const runs: Array<[number, number]> = [];
  for (let i = 0; i < s.length; ) {
    if (s[i] === '\\' && s[i + 1] === '`') {
      i += 2;
      continue;
    }
    if (s[i] !== '`') {
      i++;
      continue;
    }
    let j = i;
    while (j < s.length && s[j] === '`') j++;
    runs.push([i, j - i]);
    i = j;
  }
  if (runs.length < 2) return spans;
  // next[r]: index of the next run with the same length (computed right to left).
  const next = new Int32Array(runs.length).fill(-1);
  const lastByLen = new Map<number, number>();
  for (let r = runs.length - 1; r >= 0; r--) {
    const len = runs[r]![1];
    next[r] = lastByLen.get(len) ?? -1;
    lastByLen.set(len, r);
  }
  let r = 0;
  while (r < runs.length) {
    const n = next[r]!;
    if (n < 0) {
      r++;
      continue;
    }
    spans.set(runs[r]![0], runs[n]![0] + runs[n]![1]);
    r = n + 1;
  }
  return spans;
}

/** Collected inline items of one line. */
export interface InlineSink {
  links: Link[];
  tags: string[];
}

function pushLink(
  sink: InlineSink,
  kind: LinkKind,
  parts: Omit<Link, 'kind' | 'line' | 'column'>,
  line: number,
  column: number,
): void {
  sink.links.push({ kind, ...parts, line, column });
}

/**
 * Scans `s` (one source line, number `line`) from column `from` and appends
 * links and normalized tags to `sink`. Content of code spans is ignored.
 */
export function scanInline(s: string, line: number, sink: InlineSink, from = 0): void {
  if (!/[[#(`\\]/.test(s)) return;
  const spans = s.includes('`') ? codeSpans(s) : null;
  const hasMd = s.includes('](');
  const brackets = hasMd ? matchPairs(s, '[', ']') : null;
  const parens = hasMd ? matchPairs(s, '(', ')') : null;
  let wikiClose = -2; // cached index of the next `]]` (-1: none left)
  let refClose = -2; // cached index of the next `))`
  const n = s.length;
  let i = from;
  while (i < n) {
    const c = s[i];
    if (c === '\\') {
      i += ASCII_PUNCT.includes(s[i + 1] ?? '') ? 2 : 1;
      continue;
    }
    if (c === '`') {
      const end = spans?.get(i);
      if (end !== undefined) {
        i = end;
        continue;
      }
      while (i < n && s[i] === '`') i++;
      continue;
    }
    if (c === '#') {
      const prev = i === 0 ? ' ' : s[i - 1]!;
      if (prev === ' ' || prev === '\t') {
        if (s.startsWith('[[', i + 1)) {
          if (wikiClose !== -1 && wikiClose < i + 3) wikiClose = s.indexOf(']]', i + 3);
          if (wikiClose >= 0) {
            const tag = normalizeTag(s.slice(i + 3, wikiClose));
            if (tag !== '' && !tag.includes('[')) sink.tags.push(tag);
            i = wikiClose + 2;
            continue;
          }
        } else {
          TAG_RE.lastIndex = i + 1;
          const m = TAG_RE.exec(s);
          if (m) {
            const raw = m[0];
            if (!HEX_COLOUR_RE.test(raw)) {
              const tag = normalizeTag(raw);
              if (tag !== '') sink.tags.push(tag);
            }
            i += 1 + raw.length;
            continue;
          }
        }
      }
      i++;
      continue;
    }
    if (c === '[' && s[i + 1] === '[') {
      if (wikiClose !== -1 && wikiClose < i + 2) wikiClose = s.indexOf(']]', i + 2);
      if (wikiClose < 0) {
        i += 2;
        continue;
      }
      const start = Math.max(i, s.lastIndexOf('[[', wikiClose - 2));
      const inner = s.slice(start + 2, wikiClose);
      if (inner.trim() !== '') {
        const parts = parseWikiInner(inner);
        const bang = start > 0 && s[start - 1] === '!';
        const macro = !bang && /\{\{embed\s*$/.test(s.slice(Math.max(0, start - 12), start));
        pushLink(sink, bang || macro ? 'embed' : 'wiki', parts, line, bang ? start - 1 : start);
      }
      i = wikiClose + 2;
      continue;
    }
    if (c === '(' && s[i + 1] === '(') {
      if (refClose !== -1 && refClose < i + 2) refClose = s.indexOf('))', i + 2);
      if (refClose < 0) {
        i += 2;
        continue;
      }
      const id = s.slice(i + 2, refClose).trim();
      if (BLOCK_ID_RE.test(id)) {
        const macro = /\{\{embed\s*$/.test(s.slice(Math.max(0, i - 12), i));
        pushLink(
          sink,
          macro ? 'embed' : 'blockRef',
          { target: id, heading: null, blockId: id, alias: null },
          line,
          i,
        );
        i = refClose + 2;
        continue;
      }
      i++;
      continue;
    }
    if (c === '[' && brackets && parens) {
      const close = brackets[i]!;
      if (close > 0 && s[close + 1] === '(') {
        const pclose = parens[close + 1]!;
        if (pclose > 0) {
          const dest = parseMarkdownDestination(s.slice(close + 2, pclose));
          if (dest) {
            const image = i > 0 && s[i - 1] === '!';
            const text = s.slice(i + 1, close).trim();
            pushLink(
              sink,
              image ? 'embed' : 'markdown',
              { ...dest, alias: text === '' ? null : text },
              line,
              image ? i - 1 : i,
            );
          }
          i = pclose + 1;
          continue;
        }
      }
    }
    i++;
  }
}
