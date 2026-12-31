/**
 * Formulas in the preview, with the syntax GitHub, Obsidian and the PDF
 * exports share (`tex_math_dollars`, on by default in pandoc's `gfm`):
 * `$E = mc^2$` in a line, `$$ … $$` on its own. Only the source is kept in
 * the token (`doku_math_inline`, `doku_math_block`): the preview draws it, and
 * the exports find the blocks of a note with the same rule (`pandocInput.ts`).
 *
 * A dollar opens a formula when no blank follows it, and closes it when no
 * blank comes before it and no digit follows: "it costs $5 and $6" stays text.
 */
import type MarkdownIt from 'markdown-it';

type StateInline = Parameters<Parameters<MarkdownIt['inline']['ruler']['before']>[2]>[0];
type StateBlock = Parameters<Parameters<MarkdownIt['block']['ruler']['before']>[2]>[0];

const DOLLAR = 0x24;
const BACKSLASH = 0x5c;
const BLANK_RE = /\s/;
const DIGIT_RE = /[0-9]/;

export function markdownItMath(md: MarkdownIt): void {
  // Before `escape`: backslashes inside a formula belong to TeX.
  md.inline.ruler.before('escape', 'doku_math_inline', mathInline);
  md.block.ruler.before('fence', 'doku_math_block', mathBlock, {
    alt: ['paragraph', 'reference', 'blockquote', 'list'],
  });
}

/** Position of the next `marker` at or after `from` that no backslash escapes, or -1. */
function findClosing(source: string, marker: string, from: number, end: number): number {
  for (let at = from; at + marker.length <= end; at += 1) {
    if (source.charCodeAt(at) === BACKSLASH) {
      at += 1;
      continue;
    }
    if (source.startsWith(marker, at)) return at;
  }
  return -1;
}

function mathInline(state: StateInline, silent: boolean): boolean {
  const { src, pos, posMax } = state;
  if (src.charCodeAt(pos) !== DOLLAR) return false;
  const display = src.charCodeAt(pos + 1) === DOLLAR;
  const marker = display ? '$$' : '$';
  const start = pos + marker.length;
  if (start >= posMax || (!display && BLANK_RE.test(src[start]!))) return false;
  const close = findClosing(src, marker, start, posMax);
  if (close <= start) return false;
  const after = src[close + marker.length];
  if (!display && (BLANK_RE.test(src[close - 1]!) || (after !== undefined && DIGIT_RE.test(after)))) return false;
  const content = src.slice(start, close).trim();
  if (content === '') return false;
  if (!silent) {
    const token = state.push('doku_math_inline', 'span', 0);
    token.content = content;
    token.meta = { display };
  }
  state.pos = close + marker.length;
  return true;
}

function mathBlock(state: StateBlock, startLine: number, endLine: number, silent: boolean): boolean {
  if (state.sCount[startLine]! - state.blkIndent >= 4) return false;
  const lineText = (line: number): string => state.src.slice(state.bMarks[line]! + state.tShift[line]!, state.eMarks[line]!);
  const first = lineText(startLine);
  if (!first.startsWith('$$')) return false;

  const opening = first.slice(2);
  const sameLine = findClosing(opening, '$$', 0, opening.length);
  // `$$x$$ and more words` is a paragraph with a formula in it.
  if (sameLine >= 0 && opening.slice(sameLine + 2).trim() !== '') return false;

  const body: string[] = [];
  let next = startLine + 1;
  if (sameLine >= 0) {
    body.push(opening.slice(0, sameLine));
  } else {
    body.push(opening);
    let closed = false;
    for (; next < endLine; next += 1) {
      // Out of the list item or quote that holds the formula.
      if (state.sCount[next]! < state.blkIndent && !state.isEmpty(next)) break;
      const text = lineText(next);
      const end = findClosing(text, '$$', 0, text.length);
      if (end >= 0) {
        if (text.slice(end + 2).trim() !== '') return false;
        body.push(text.slice(0, end));
        closed = true;
        next += 1;
        break;
      }
      body.push(text);
    }
    // Still being written: leave it as text rather than swallow the rest of the note.
    if (!closed) return false;
  }

  const content = body.join('\n').trim();
  if (content === '') return false;
  if (silent) return true;
  const token = state.push('doku_math_block', 'div', 0);
  token.block = true;
  token.content = content;
  token.map = [startLine, next];
  state.line = next;
  return true;
}
