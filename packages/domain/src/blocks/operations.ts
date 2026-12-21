/**
 * Outliner operations (PRD V2.6.2) as text → text transformations. Each one
 * moves or re-indents whole lines of a block and its descendants, so line
 * endings, markers, properties and code inside the blocks stay as written;
 * the caret comes back on the same text.
 */
import { setBlockProperty } from '../markdown/frontmatterEdit';
import { matchBlockProperty } from '../markdown/properties';
import {
  blockAtLine,
  joinTextLines,
  normalizeLineEnds,
  parseOutline,
  siblingsOf,
  type Outline,
  type OutlineBlock,
  type TextLine,
} from './tree';

/** 0-based caret position. */
export interface Caret {
  line: number;
  column: number;
}

export interface BlockEdit {
  text: string;
  caret: Caret;
  /** Lines of the block that moved, with its descendants, after the edit. */
  startLine: number;
  endLine: number;
}

function usesTabs(outline: Outline): boolean {
  return outline.blocks.some((block) => block.indent.includes('\t'));
}

/** Indentation of a new child of `parent`: its first child's, else aligned on the parent's text. */
function childIndent(outline: Outline, parent: OutlineBlock): string {
  const first = parent.children[0];
  if (first !== undefined) return outline.blocks[first]!.indent;
  if (usesTabs(outline)) return `${parent.indent}\t`;
  const width = Math.max(parent.contentStart - parent.indent.length, parent.marker.length + 1);
  return parent.indent + ' '.repeat(width);
}

/** Replaces the leading `from` indentation by `to` on every line of the range that has it. */
function reindent(lines: TextLine[], start: number, end: number, from: string, to: string): void {
  for (let i = start; i <= end; i += 1) {
    const line = lines[i]!;
    if (line.text.startsWith(from)) line.text = to + line.text.slice(from.length);
    else if (line.text.trim() !== '' && to.length > from.length && /^[ \t]*$/.test(from)) {
      // A lazy continuation line written with less indentation follows its block.
      line.text = to.slice(from.length) + line.text;
    }
  }
}

function edit(outline: Outline, lines: TextLine[], caret: Caret, startLine: number, endLine: number): BlockEdit {
  normalizeLineEnds(lines, outline.eol);
  return { text: joinTextLines(lines), caret, startLine, endLine };
}

function cloneLines(outline: Outline): TextLine[] {
  return outline.lines.map((line) => ({ ...line }));
}

function shiftedCaret(caret: Caret, lineDelta: number, columnDelta: number): Caret {
  return { line: caret.line + lineDelta, column: Math.max(0, caret.column + columnDelta) };
}

/** Tab: the block, with its children, becomes the last child of its previous sibling. */
export function indentBlock(text: string, caret: Caret): BlockEdit | null {
  const outline = parseOutline(text);
  const block = blockAtLine(outline, caret.line);
  if (!block) return null;
  const siblings = siblingsOf(outline, block);
  const position = siblings.indexOf(block.index);
  if (position <= 0) return null;
  const previous = outline.blocks[siblings[position - 1]!]!;
  const target = childIndent(outline, previous);
  const lines = cloneLines(outline);
  reindent(lines, block.startLine, block.subtreeEnd, block.indent, target);
  return edit(
    outline,
    lines,
    shiftedCaret(caret, 0, target.length - block.indent.length),
    block.startLine,
    block.subtreeEnd,
  );
}

/**
 * Shift+Tab: the block moves one level left where it stands, as Logseq does
 * by default; the siblings that followed it become its children.
 */
export function outdentBlock(text: string, caret: Caret): BlockEdit | null {
  const outline = parseOutline(text);
  const block = blockAtLine(outline, caret.line);
  if (!block || block.parent === null) return null;
  const parent = outline.blocks[block.parent]!;
  const siblings = parent.children;
  const after = siblings.slice(siblings.indexOf(block.index) + 1);
  const end = after.length > 0 ? outline.blocks[after[after.length - 1]!]!.subtreeEnd : block.subtreeEnd;
  const lines = cloneLines(outline);
  reindent(lines, block.startLine, block.subtreeEnd, block.indent, parent.indent);
  if (after.length > 0) {
    // The followers become the block's children, at its children's indentation
    // (taken before the block moved left).
    const followerIndent = parent.indent + childIndent(outline, block).slice(block.indent.length);
    reindent(lines, block.subtreeEnd + 1, end, block.indent, followerIndent);
  }
  return edit(
    outline,
    lines,
    shiftedCaret(caret, 0, parent.indent.length - block.indent.length),
    block.startLine,
    end,
  );
}

/** Alt+Up / Alt+Down: swaps the block, with its children, with the sibling above or below. */
export function moveBlock(text: string, caret: Caret, direction: 'up' | 'down'): BlockEdit | null {
  const outline = parseOutline(text);
  const block = blockAtLine(outline, caret.line);
  if (!block) return null;
  const siblings = siblingsOf(outline, block);
  const position = siblings.indexOf(block.index);
  const otherIndex = siblings[direction === 'up' ? position - 1 : position + 1];
  if (otherIndex === undefined) return null;
  const other = outline.blocks[otherIndex]!;
  const [first, second] = direction === 'up' ? [other, block] : [block, other];
  const lines = cloneLines(outline);
  const firstLines = lines.slice(first.startLine, first.subtreeEnd + 1);
  const gap = lines.slice(first.subtreeEnd + 1, second.startLine);
  const secondLines = lines.slice(second.startLine, second.subtreeEnd + 1);
  lines.splice(first.startLine, second.subtreeEnd - first.startLine + 1, ...secondLines, ...gap, ...firstLines);
  const size = block.subtreeEnd - block.startLine + 1;
  const newStart = direction === 'up' ? first.startLine : first.startLine + secondLines.length + gap.length;
  return edit(outline, lines, shiftedCaret(caret, newStart - block.startLine, 0), newStart, newStart + size - 1);
}

/**
 * Drag and drop: the block at `fromLine`, with its children, goes before or
 * after the block at `toLine` (after its children), at that block's level.
 * Dropping a block into itself or its own children does nothing.
 */
export function moveBlockTo(
  text: string,
  fromLine: number,
  toLine: number,
  position: 'before' | 'after',
): BlockEdit | null {
  const outline = parseOutline(text);
  const block = blockAtLine(outline, fromLine);
  const target = blockAtLine(outline, toLine);
  if (!block || !target) return null;
  if (target.startLine >= block.startLine && target.startLine <= block.subtreeEnd) return null;
  const lines = cloneLines(outline);
  const moving = lines.slice(block.startLine, block.subtreeEnd + 1);
  reindent(moving, 0, moving.length - 1, block.indent, target.indent);
  const insertAt = position === 'before' ? target.startLine : target.subtreeEnd + 1;
  const inPlace = insertAt === block.startLine || insertAt === block.subtreeEnd + 1;
  if (inPlace && block.indent === target.indent) return null;
  lines.splice(block.startLine, moving.length);
  const at = insertAt > block.startLine ? insertAt - moving.length : insertAt;
  if (at > 0 && lines[at - 1]!.eol === '') lines[at - 1]!.eol = outline.eol;
  lines.splice(at, 0, ...moving);
  const columnDelta = target.indent.length - block.indent.length;
  return edit(outline, lines, { line: at, column: block.contentStart + columnDelta }, at, at + moving.length - 1);
}

/** Collapse state as the `collapsed:: true` property Logseq writes; expanding removes it. */
export function setBlockCollapsed(text: string, line: number, collapsed: boolean): string | null {
  const outline = parseOutline(text);
  const block = blockAtLine(outline, line);
  if (!block || block.children.length === 0) return null;
  if (isCollapsed(outline, block) === collapsed) return null;
  return setBlockProperty(text, block, 'collapsed', collapsed ? { value: true, type: 'boolean' } : null);
}

function isCollapsed(outline: Outline, block: OutlineBlock): boolean {
  for (let i = block.startLine + 1; i <= block.endLine; i += 1) {
    if (/^\s*collapsed::\s*true\s*$/i.test(outline.lines[i]!.text)) return true;
  }
  return false;
}

/** Lines of the blocks written `collapsed:: true` (their first line). */
export function collapsedBlockLines(text: string): number[] {
  const outline = parseOutline(text);
  return outline.blocks
    .filter((block) => block.children.length > 0 && isCollapsed(outline, block))
    .map((block) => block.startLine);
}

const BLOCK_ID_RE = /(?:^|[ \t])\^([A-Za-z0-9-]+)[ \t]*$/;
const ID_PROPERTY_RE = /^\s*id::\s*(\S+)\s*$/i;

/** The block's id (`^id` at the end of its last text line, or `id::`), if any. */
export function blockIdAt(text: string, line: number): string | null {
  const outline = parseOutline(text);
  const block = blockAtLine(outline, line);
  return block ? existingId(outline, block) : null;
}

function existingId(outline: Outline, block: OutlineBlock): string | null {
  const last = lastTextLine(outline, block);
  const tail = last === null ? null : BLOCK_ID_RE.exec(outline.lines[last]!.text);
  if (tail) return tail[1]!;
  for (let i = block.startLine; i <= block.endLine; i += 1) {
    const m = ID_PROPERTY_RE.exec(outline.lines[i]!.text);
    if (m) return m[1]!;
  }
  return null;
}

/** Last line of the block that is text: not a property, not code. */
function lastTextLine(outline: Outline, block: OutlineBlock): number | null {
  for (let i = block.endLine; i >= block.startLine; i -= 1) {
    const line = outline.lines[i]!.text;
    if (line.trim() === '' || outline.code[i] !== 0) continue;
    if (i !== block.startLine && matchBlockProperty(line) !== null) continue;
    return i;
  }
  return null;
}

/**
 * Gives the block at `line` an id, only when it has none: ` ^id` at the end
 * of its last text line, or an `id::` line when the block ends in code.
 */
export function assignBlockId(
  text: string,
  line: number,
  makeId: () => string,
): { text: string; id: string } | null {
  const outline = parseOutline(text);
  const block = blockAtLine(outline, line);
  if (!block) return null;
  const existing = existingId(outline, block);
  if (existing) return { text, id: existing };
  const id = makeId();
  const last = lastTextLine(outline, block);
  if (last === null || outline.code[block.endLine] !== 0) {
    return { text: setBlockProperty(text, block, 'id', { value: id, type: 'text' }), id };
  }
  const lines = cloneLines(outline);
  lines[last]!.text = `${lines[last]!.text.replace(/[ \t]+$/, '')} ^${id}`;
  return { text: joinTextLines(lines), id };
}

const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

/**
 * A new 8-character block id (lower-case letters and digits, valid in both
 * `^id` and `((id))`), retried while `taken` says it is in use.
 */
export function newBlockId(taken: (id: string) => boolean, random: () => number = Math.random): string {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    let id = '';
    for (let i = 0; i < 8; i += 1) id += ID_ALPHABET[Math.floor(random() * ID_ALPHABET.length)];
    if (!taken(id)) return id;
  }
  throw new Error('block-id-exhausted');
}

/**
 * Turns the text outside lists into top-level blocks: each paragraph,
 * heading or code block becomes a `- ` item, its other lines indented under
 * the marker. Front matter and existing lists stay as they are.
 */
export function convertToBlocks(text: string): string {
  const outline = parseOutline(text);
  if (outline.looseBlocks.length === 0) return text;
  const lines = cloneLines(outline);
  const indent = usesTabs(outline) ? '\t' : '  ';
  for (const loose of outline.looseBlocks) {
    const first = lines[loose.startLine]!;
    first.text = `- ${first.text.replace(/^[ \t]+/, '')}`;
    for (let i = loose.startLine + 1; i <= loose.endLine; i += 1) {
      if (lines[i]!.text !== '') lines[i]!.text = indent + lines[i]!.text;
    }
  }
  return joinTextLines(lines);
}

/**
 * Enter on the first line of an item, as in Logseq:
 * - at the start of a non-empty block, a new empty block goes above it;
 * - otherwise the text after the caret goes into a new block below: the
 *   first child when the block has visible children, else the next sibling
 *   after the block's children;
 * - on an empty nested block without children, the block moves one level left.
 * Returns null when Enter should keep its plain behaviour (other lines, code).
 */
export function splitBlock(
  text: string,
  caret: Caret,
  options: { childrenHidden?: boolean } = {},
): BlockEdit | null {
  const outline = parseOutline(text);
  const block = blockAtLine(outline, caret.line);
  if (!block || caret.line !== block.startLine || caret.column < block.contentStart) return null;
  if (outline.code[caret.line] !== 0) return null;
  const line = outline.lines[caret.line]!.text;
  const content = line.slice(block.contentStart);
  const lines = cloneLines(outline);
  if (content.trim() === '') {
    if (block.parent !== null && block.children.length === 0 && block.endLine === block.startLine) {
      return outdentBlock(text, caret);
    }
  } else if (caret.column === block.contentStart) {
    const head = `${block.indent}${block.marker} `;
    lines.splice(block.startLine, 0, { text: head, eol: outline.eol });
    return edit(outline, lines, { line: caret.line + 1, column: caret.column }, block.startLine, block.startLine);
  }
  const markerEnd = line.slice(0, block.contentStart).replace(/[ \t]+$/, '');
  const before = line.slice(0, caret.column).replace(/[ \t]+$/, '');
  lines[caret.line]!.text = before.length > markerEnd.length ? before : `${markerEnd} `;
  const after = line.slice(caret.column).replace(/^[ \t]+/, '');
  const asChild = block.children.length > 0 && !options.childrenHidden;
  const head = asChild
    ? `${childIndent(outline, block)}${nextMarker(outline.blocks[block.children[0]!]!.marker, true)} `
    : `${block.indent}${nextMarker(block.marker, false)} `;
  const at = (asChild ? block.endLine : block.subtreeEnd) + 1;
  if (lines[at - 1]!.eol === '') lines[at - 1]!.eol = outline.eol;
  lines.splice(at, 0, { text: head + after, eol: outline.eol });
  return edit(outline, lines, { line: at, column: head.length }, at, at);
}

/** Marker for a new block next to one written with `marker`: same bullet, next number. */
function nextMarker(marker: string, first: boolean): string {
  const numbered = /^(\d+)([.)])$/.exec(marker);
  if (!numbered) return marker;
  return first ? `1${numbered[2]}` : `${Number(numbered[1]) + 1}${numbered[2]}`;
}
