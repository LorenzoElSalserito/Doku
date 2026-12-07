/**
 * Line-based block structure of a note body (PRD V2.3.2, V2.6).
 *
 * One pass over the lines, no backtracking. Blocks are list items at any
 * depth and top-level paragraphs (including quotes, tables and HTML),
 * headings and code (fenced ``` / ~~~, Logseq `#+BEGIN_X`/`#+END_X`,
 * indented code). Rules chosen for outliner files:
 * - list markers `-`, `*`, `+`, `1.`, `1)`; indentation measured in columns
 *   with tabs every 4 columns;
 * - an item is the child of the nearest open item whose marker is less
 *   indented (so 2 spaces, 4 spaces and tabs all nest);
 * - a non-item line that is indented past the first open marker, or that
 *   directly follows an item (lazy continuation), belongs to the most
 *   recent item, which keeps block lines contiguous;
 * - a fence opened inside an item ends at its closer or at the first
 *   non-blank line indented less than the fence; a top-level fence runs to
 *   its closer or to the end of the note.
 */

export type RawBlockKind = 'item' | 'paragraph' | 'heading' | 'code';

export interface RawBlock {
  kind: RawBlockKind;
  level: number;
  parent: number | null;
  startLine: number;
  endLine: number;
  /** Column (UTF-16) where the content of the first line starts. */
  contentStart: number;
  /** 1–6 for headings (ATX or setext), else 0. */
  headingLevel: number;
}

/** Per-line code flags: 0 = text, 1 = code content, 2 = code delimiter. */
export type CodeMap = Uint8Array;

export interface BlockStructure {
  blocks: RawBlock[];
  code: CodeMap;
}

const ITEM_RE = /^([ \t]*)([-*+]|\d{1,9}[.)])(?:([ \t]+)|$)/;
const THEMATIC_RE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const ATX_RE = /^ {0,3}(#{1,6})(?:[ \t]|$)/;
const FENCE_RE = /^(`{3,}|~{3,})(.*)$/;
const ORG_BEGIN_RE = /^#\+BEGIN_([A-Za-z0-9_-]+)/i;

/** Visual width of leading whitespace, tabs to the next multiple of 4. */
function indentWidth(line: string): number {
  let col = 0;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === ' ') col++;
    else if (c === '\t') col += 4 - (col % 4);
    else break;
  }
  return col;
}

function leadingLength(line: string): number {
  let i = 0;
  while (i < line.length && (line[i] === ' ' || line[i] === '\t')) i++;
  return i;
}

interface Fence {
  /** Backtick or tilde fence: char and length; org block: `end` marker. */
  char: string;
  len: number;
  orgEnd: string | null;
  indent: number;
  inItem: boolean;
  owner: number;
}

/** Cheap pre-check: a fence can only start with a backtick, a tilde or `#` (org blocks). */
function mayOpenFence(line: string, at: number): boolean {
  const c = line.charCodeAt(at);
  return c === 0x60 || c === 0x7e || c === 0x23;
}

/** Fence opener at the start of `text` (already stripped of indentation), or null. */
function openFence(text: string): Pick<Fence, 'char' | 'len' | 'orgEnd'> | null {
  if (!mayOpenFence(text, 0)) return null;
  const m = FENCE_RE.exec(text);
  if (m) {
    const marker = m[1]!;
    if (marker[0] === '`' && m[2]!.includes('`')) return null;
    return { char: marker[0]!, len: marker.length, orgEnd: null };
  }
  const o = ORG_BEGIN_RE.exec(text);
  if (o) return { char: '', len: 0, orgEnd: `#+END_${o[1]!.toUpperCase()}` };
  return null;
}

function closesFence(f: Fence, line: string): boolean {
  const t = line.trim();
  if (f.orgEnd !== null) return t.toUpperCase().startsWith(f.orgEnd);
  if (t.length < f.len) return false;
  for (let i = 0; i < t.length; i++) if (t[i] !== f.char) return false;
  return true;
}

/** Setext underline level (1 for `===`, 2 for `---`), or 0. */
function setextLevel(line: string): number {
  if (indentWidth(line) > 3) return 0;
  const t = line.trim();
  if (/^=+$/.test(t)) return 1;
  if (/^-+$/.test(t)) return 2;
  return 0;
}

/** Splits body lines `[from, lines.length)` into raw blocks. Linear in the number of lines. */
export function scanBlocks(lines: readonly string[], from: number): BlockStructure {
  const blocks: RawBlock[] = [];
  const code: CodeMap = new Uint8Array(lines.length);
  const stack: Array<{ index: number; indent: number }> = [];
  let current: RawBlock | null = null; // open paragraph, item or indented code
  let fence: Fence | null = null;
  let blankBefore = false;

  const startFence = (
    text: string,
    indent: number,
    inItem: boolean,
    owner: number,
    line: number,
  ): boolean => {
    const f = openFence(text);
    if (!f) return false;
    fence = { ...f, indent, inItem, owner };
    code[line] = 2;
    return true;
  };

  for (let i = from; i < lines.length; i++) {
    const line = lines[i]!;
    if (fence !== null) {
      const f: Fence = fence;
      const blank = line.trim() === '';
      if (!(f.inItem && !blank && indentWidth(line) < f.indent)) {
        const owner = blocks[f.owner]!;
        if (closesFence(f, line)) {
          code[i] = 2;
          owner.endLine = i;
          fence = null;
        } else {
          code[i] = 1;
          if (!blank) owner.endLine = i;
        }
        continue;
      }
      fence = null; // implicitly closed: the line is processed normally
    }
    if (line.trim() === '') {
      blankBefore = true;
      if (current && current.kind !== 'item' && current.kind !== 'code') current = null;
      continue;
    }
    const ind = indentWidth(line);
    const lead = leadingLength(line);
    const item = ind <= 3 || stack.length > 0 ? ITEM_RE.exec(line) : null;
    if (
      item &&
      !THEMATIC_RE.test(line) &&
      !(current?.kind === 'paragraph' && setextLevel(line) === 2 && !item[3])
    ) {
      while (stack.length > 0 && stack[stack.length - 1]!.indent >= ind) stack.pop();
      const parent = stack.length > 0 ? stack[stack.length - 1]!.index : null;
      const contentStart = item[0].length;
      const block: RawBlock = {
        kind: 'item',
        level: stack.length,
        parent,
        startLine: i,
        endLine: i,
        contentStart,
        headingLevel: 0,
      };
      const h = ATX_RE.exec(line.slice(contentStart));
      if (h) block.headingLevel = h[1]!.length;
      blocks.push(block);
      stack.push({ index: blocks.length - 1, indent: ind });
      current = block;
      blankBefore = false;
      if (mayOpenFence(line, contentStart)) {
        startFence(
          line.slice(contentStart),
          indentWidth(line.slice(0, contentStart).replace(/[^\t]/g, ' ')),
          true,
          blocks.length - 1,
          i,
        );
      }
      continue;
    }
    if (stack.length > 0) {
      const interrupts =
        ind <= 3 &&
        (ATX_RE.test(line) ||
          THEMATIC_RE.test(line) ||
          (mayOpenFence(line, lead) && openFence(line.slice(lead)) !== null));
      if (ind > stack[0]!.indent || (!blankBefore && !interrupts)) {
        const owner = blocks[stack[stack.length - 1]!.index]!;
        owner.endLine = i;
        blankBefore = false;
        if (mayOpenFence(line, lead))
          startFence(line.slice(lead), ind, true, stack[stack.length - 1]!.index, i);
        continue;
      }
      stack.length = 0;
      current = null;
    }
    // Top level.
    if (current?.kind === 'code') {
      if (ind >= 4) {
        for (let k = current.endLine + 1; k <= i; k++) code[k] = 1;
        current.endLine = i;
        continue;
      }
      current = null;
    }
    if (ind <= 3) {
      const h = ATX_RE.exec(line);
      if (h) {
        blocks.push({
          kind: 'heading',
          level: 0,
          parent: null,
          startLine: i,
          endLine: i,
          contentStart: h[0].length,
          headingLevel: h[1]!.length,
        });
        current = null;
        blankBefore = false;
        continue;
      }
      if (current?.kind === 'paragraph') {
        const sl = setextLevel(line);
        if (sl > 0) {
          current.kind = 'heading';
          current.headingLevel = sl;
          current.endLine = i;
          current = null;
          continue;
        }
      }
      if (THEMATIC_RE.test(line)) {
        current = null;
        blankBefore = false;
        continue;
      }
      if (openFence(line.slice(lead))) {
        blocks.push({
          kind: 'code',
          level: 0,
          parent: null,
          startLine: i,
          endLine: i,
          contentStart: 0,
          headingLevel: 0,
        });
        startFence(line.slice(lead), ind, false, blocks.length - 1, i);
        current = null;
        blankBefore = false;
        continue;
      }
    }
    if (current?.kind === 'paragraph') {
      current.endLine = i;
      continue;
    }
    if (ind >= 4) {
      const block: RawBlock = {
        kind: 'code',
        level: 0,
        parent: null,
        startLine: i,
        endLine: i,
        contentStart: 0,
        headingLevel: 0,
      };
      code[i] = 1;
      blocks.push(block);
      current = block;
      blankBefore = false;
      continue;
    }
    const para: RawBlock = {
      kind: 'paragraph',
      level: 0,
      parent: null,
      startLine: i,
      endLine: i,
      contentStart: lead,
      headingLevel: 0,
    };
    blocks.push(para);
    current = para;
    blankBefore = false;
  }
  return { blocks, code };
}
