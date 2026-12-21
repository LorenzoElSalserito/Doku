/**
 * The outline of a note (PRD V2.6): its list items as a tree, read from the
 * same line scanner as the index. Every block operation in `operations.ts`
 * works on this view and returns new text, so the file stays plain Markdown.
 */
import { parseFrontmatterLines } from '../markdown/frontmatter';
import { scanBlocks, type CodeMap } from '../markdown/blocks';

export interface TextLine {
  text: string;
  /** Line terminator after this line (`''` for the last line). */
  eol: string;
}

export interface OutlineBlock {
  /** Index in `Outline.blocks`. */
  index: number;
  /** Index of the parent item, or null at top level. */
  parent: number | null;
  level: number;
  /** First and last line (inclusive) of the block itself, children excluded. */
  startLine: number;
  endLine: number;
  /** Last line of the block with all its descendants. */
  subtreeEnd: number;
  /** Leading whitespace before the list marker, as written. */
  indent: string;
  /** List marker as written (`-`, `*`, `+`, `1.`, `1)`). */
  marker: string;
  /** Column where the text starts after marker and spaces. */
  contentStart: number;
  children: number[];
}

export interface Outline {
  lines: TextLine[];
  /** Terminator used for new lines: the first one found, else `\n`. */
  eol: string;
  /** First body line (after the front matter). */
  bodyStart: number;
  /** List items only, in document order. */
  blocks: OutlineBlock[];
  /** Paragraphs, headings and code outside any list, as line ranges. */
  looseBlocks: Array<{ startLine: number; endLine: number }>;
  code: CodeMap;
}

const ITEM_HEAD_RE = /^([ \t]*)([-*+]|\d{1,9}[.)])([ \t]+|$)/;

/** A task keyword at the start of a block's text, with the spaces after it. */
export const TASK_KEYWORD_RE = /^(?:TODO|DOING|DONE|LATER|NOW|WAITING|CANCELED|CANCELLED)\s+/;

function splitTextLines(text: string): TextLine[] {
  const out: TextLine[] = [];
  const re = /\r\n|\n|\r/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    out.push({ text: text.slice(last, m.index), eol: m[0] });
    last = (m.index ?? 0) + m[0].length;
  }
  out.push({ text: text.slice(last), eol: '' });
  return out;
}

export function joinTextLines(lines: readonly TextLine[]): string {
  let s = '';
  for (const line of lines) s += line.text + line.eol;
  return s;
}

/**
 * After lines move, every line but the last needs a terminator and the last
 * keeps the file's ending: with a trailing newline the last line is the empty
 * one after it, which never belongs to a block.
 */
export function normalizeLineEnds(lines: TextLine[], eol: string): void {
  for (let i = 0; i < lines.length - 1; i += 1) if (lines[i]!.eol === '') lines[i]!.eol = eol;
  if (lines.length > 0) lines[lines.length - 1]!.eol = '';
}

export function parseOutline(text: string): Outline {
  const lines = splitTextLines(text);
  const eol = lines.find((line) => line.eol !== '')?.eol ?? '\n';
  const plain = lines.map((line) => line.text);
  const fm = parseFrontmatterLines(plain);
  const structure = scanBlocks(plain, fm.bodyStart);
  const blocks: OutlineBlock[] = [];
  const indexOf = new Map<number, number>();
  const looseBlocks: Outline['looseBlocks'] = [];
  structure.blocks.forEach((raw, rawIndex) => {
    if (raw.kind !== 'item') {
      if (raw.parent === null) looseBlocks.push({ startLine: raw.startLine, endLine: raw.endLine });
      return;
    }
    const head = ITEM_HEAD_RE.exec(plain[raw.startLine]!);
    const index = blocks.length;
    indexOf.set(rawIndex, index);
    const parent = raw.parent === null ? null : (indexOf.get(raw.parent) ?? null);
    blocks.push({
      index,
      parent,
      level: raw.level,
      startLine: raw.startLine,
      endLine: raw.endLine,
      subtreeEnd: raw.endLine,
      indent: head?.[1] ?? '',
      marker: head?.[2] ?? '-',
      contentStart: raw.contentStart,
      children: [],
    });
    if (parent !== null) blocks[parent]!.children.push(index);
  });
  for (let i = blocks.length - 1; i >= 0; i -= 1) {
    const block = blocks[i]!;
    const lastChild = block.children[block.children.length - 1];
    if (lastChild !== undefined) block.subtreeEnd = Math.max(block.endLine, blocks[lastChild]!.subtreeEnd);
  }
  return { lines, eol, bodyStart: fm.bodyStart, blocks, looseBlocks, code: structure.code };
}

/** The innermost item whose own lines contain `line`, or null. */
export function blockAtLine(outline: Outline, line: number): OutlineBlock | null {
  let found: OutlineBlock | null = null;
  for (const block of outline.blocks) {
    if (block.startLine > line) break;
    if (line <= block.endLine) found = block;
  }
  return found;
}

/** Siblings of a block (itself included), in order. */
export function siblingsOf(outline: Outline, block: OutlineBlock): number[] {
  if (block.parent !== null) return outline.blocks[block.parent]!.children;
  return outline.blocks.filter((b) => b.parent === null).map((b) => b.index);
}

/** Ancestors from the top level down to the parent. */
export function ancestorsOf(outline: Outline, block: OutlineBlock): OutlineBlock[] {
  const out: OutlineBlock[] = [];
  let parent = block.parent;
  while (parent !== null) {
    const p = outline.blocks[parent]!;
    out.unshift(p);
    parent = p.parent;
  }
  return out;
}

/** The first line of a block without marker, task marker, `^id` and markup noise. */
export function blockTitle(outline: Outline, block: OutlineBlock): string {
  const first = outline.lines[block.startLine]!.text.slice(block.contentStart);
  return first
    .replace(TASK_KEYWORD_RE, '')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/(?:^|\s)\^[A-Za-z0-9-]+\s*$/, '')
    .trim();
}
