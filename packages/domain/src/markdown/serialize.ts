/**
 * Lossless source model of a Markdown note (PLAN K1.1, PRD V2.3.2).
 *
 * Doku never reformats the user's Markdown. A note is kept as an optional
 * byte-order mark plus a list of lines, each with its own line ending, so
 * that `serializeDocument(parseDocument(s)) === s` for every string `s`,
 * whatever mix of `\n`, `\r\n` and lone `\r` it contains, with or without a
 * final newline.
 */

/** Line terminator as found in the source; `''` only on the last line. */
export type LineEnding = '\n' | '\r\n' | '\r' | '';

/** One physical line: its text (no terminator) and the terminator that followed it. */
export interface SourceLine {
  text: string;
  eol: LineEnding;
}

/**
 * Lossless document: `bom` is true when the source started with U+FEFF.
 * There is always at least one line; the last line has `eol === ''`
 * (a source ending with a newline therefore ends with an empty line).
 */
export interface MarkdownDocument {
  bom: boolean;
  lines: SourceLine[];
}

const BOM = '﻿';

/** Splits `source` into lines, keeping BOM and every line ending. Linear time. */
export function parseDocument(source: string): MarkdownDocument {
  const bom = source.charCodeAt(0) === 0xfeff;
  const lines: SourceLine[] = [];
  let start = bom ? 1 : 0;
  const n = source.length;
  for (let i = start; i < n; i++) {
    const c = source.charCodeAt(i);
    if (c === 10) {
      lines.push({ text: source.slice(start, i), eol: '\n' });
      start = i + 1;
    } else if (c === 13) {
      if (i + 1 < n && source.charCodeAt(i + 1) === 10) {
        lines.push({ text: source.slice(start, i), eol: '\r\n' });
        i++;
      } else {
        lines.push({ text: source.slice(start, i), eol: '\r' });
      }
      start = i + 1;
    }
  }
  lines.push({ text: source.slice(start), eol: '' });
  return { bom, lines };
}

/** Rebuilds the exact source text of a document produced by `parseDocument`. */
export function serializeDocument(doc: MarkdownDocument): string {
  let out = doc.bom ? BOM : '';
  for (const line of doc.lines) out += line.text + line.eol;
  return out;
}

/** Line texts of `source` exactly as `parseDocument` would split them (BOM removed), without building a document. */
export function splitLines(source: string): string[] {
  return (source.charCodeAt(0) === 0xfeff ? source.slice(1) : source).split(/\r\n|\r|\n/);
}

/** Returns the line texts of a document (no terminators, BOM excluded). */
export function documentLines(doc: MarkdownDocument): string[] {
  return doc.lines.map((l) => l.text);
}

/**
 * Most frequent line ending of the document, used when Doku has to insert
 * new lines; `'\n'` when the document has a single line.
 */
export function dominantLineEnding(doc: MarkdownDocument): '\n' | '\r\n' | '\r' {
  let lf = 0;
  let crlf = 0;
  let cr = 0;
  for (const l of doc.lines) {
    if (l.eol === '\n') lf++;
    else if (l.eol === '\r\n') crlf++;
    else if (l.eol === '\r') cr++;
  }
  if (crlf > lf && crlf >= cr) return '\r\n';
  if (cr > lf && cr > crlf) return '\r';
  return '\n';
}
