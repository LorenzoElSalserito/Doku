/**
 * Where a parsed link sits in its source line (PLAN K2.1).
 *
 * The parser reports the line and start column of every link; rewriting a
 * link (rename, move) needs the exact columns of its target as written, so
 * that alias, heading, `^id`, brackets and spacing stay untouched.
 */
import type { Link } from '../vault/types';

export interface LinkSpan {
  /** Columns (UTF-16) of the whole link, end exclusive. */
  start: number;
  end: number;
  /** Columns of the target as written, end exclusive (no heading, alias or title). */
  targetStart: number;
  targetEnd: number;
  /** `wiki` for `[[...]]`, `paren` for `[...](...)`, `ref` for `((...))`. */
  syntax: 'wiki' | 'paren' | 'ref';
  /** Paren destinations written as `<...>`. */
  angle: boolean;
}

/** Span of `link` in `lineText`, or null when the line does not match. */
export function linkSpanAt(lineText: string, link: Pick<Link, 'column'>): LinkSpan | null {
  let p = link.column;
  if (lineText[p] === '!') p += 1;
  if (lineText.startsWith('[[', p)) return wikiSpan(lineText, link.column, p);
  if (lineText.startsWith('((', p)) return refSpan(lineText, link.column, p);
  if (lineText[p] === '[') return parenSpan(lineText, link.column, p);
  return null;
}

function wikiSpan(s: string, start: number, open: number): LinkSpan | null {
  const close = s.indexOf(']]', open + 2);
  if (close < 0) return null;
  let targetEnd = open + 2;
  while (targetEnd < close && s[targetEnd] !== '#' && s[targetEnd] !== '|') targetEnd += 1;
  if (s[targetEnd] === '|' && s[targetEnd - 1] === '\\') targetEnd -= 1; // `[[A\|b]]` in tables
  return { start, end: close + 2, ...trim(s, open + 2, targetEnd), syntax: 'wiki', angle: false };
}

function refSpan(s: string, start: number, open: number): LinkSpan | null {
  const close = s.indexOf('))', open + 2);
  if (close < 0) return null;
  return { start, end: close + 2, ...trim(s, open + 2, close), syntax: 'ref', angle: false };
}

function parenSpan(s: string, start: number, open: number): LinkSpan | null {
  const textClose = matching(s, open, '[', ']');
  if (textClose < 0 || s[textClose + 1] !== '(') return null;
  const destClose = matching(s, textClose + 1, '(', ')');
  if (destClose < 0) return null;
  let i = textClose + 2;
  while (i < destClose && (s[i] === ' ' || s[i] === '\t')) i += 1;
  if (s[i] === '<') {
    const angleClose = s.indexOf('>', i + 1);
    const limit = angleClose < 0 || angleClose > destClose ? destClose : angleClose;
    let end = i + 1;
    while (end < limit && s[end] !== '#') end += 1;
    return { start, end: destClose + 1, targetStart: i + 1, targetEnd: end, syntax: 'paren', angle: true };
  }
  let end = i;
  while (end < destClose && s[end] !== '#' && s[end] !== ' ' && s[end] !== '\t') end += 1;
  return { start, end: destClose + 1, targetStart: i, targetEnd: end, syntax: 'paren', angle: false };
}

/** Index of the bracket closing the one at `open`, skipping escapes; -1 when none. */
function matching(s: string, open: number, opener: string, closer: string): number {
  let depth = 0;
  for (let i = open; i < s.length; i += 1) {
    const c = s[i];
    if (c === '\\') i += 1;
    else if (c === opener) depth += 1;
    else if (c === closer) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function trim(s: string, from: number, to: number): { targetStart: number; targetEnd: number } {
  let a = from;
  let b = to;
  while (a < b && /\s/.test(s[a]!)) a += 1;
  while (b > a && /\s/.test(s[b - 1]!)) b -= 1;
  return { targetStart: a, targetEnd: b };
}
