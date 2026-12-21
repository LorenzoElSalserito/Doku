/**
 * Flashcards in the preview (PRD V2.12): `{{cloze words}}` becomes a
 * `doku_cloze_open … doku_cloze_close` pair around its words, parsed as
 * Markdown like the rest of the line (shown highlighted, or hidden on the
 * front of a card in review), and a paragraph that is only `{{cards query}}`
 * becomes a `doku_cards` token that the preview draws as the deck's counts
 * with a button to review it.
 */
import type MarkdownIt from 'markdown-it';

type StateCore = Parameters<Parameters<MarkdownIt['core']['ruler']['after']>[2]>[0];
type StateInline = Parameters<Parameters<MarkdownIt['inline']['ruler']['before']>[2]>[0];

const CARDS_MACRO_RE = /^\{\{cards(?:\s+([\s\S]*?))?\s*\}\}$/i;
// Same syntax as the domain's cloze parser (cards/cloze.ts), anchored at the inline cursor.
const CLOZE_AT_RE = /^\{\{cloze\s+([^}]*?)\s*\}\}/i;

/** The query of a `{{cards …}}` macro (null for every card), or undefined when `text` is not one. */
export function matchCardsMacro(text: string): string | null | undefined {
  const match = CARDS_MACRO_RE.exec(text.trim());
  if (!match) return undefined;
  return match[1]?.trim() || null;
}

export function markdownItCards(md: MarkdownIt): void {
  // Before linkify and emphasis: a link or bold text inside a cloze stays inside it.
  md.inline.ruler.before('linkify', 'doku_cloze', cloze);
  md.core.ruler.after('inline', 'doku_cards', cards);
}

function cloze(state: StateInline, silent: boolean): boolean {
  if (state.src.charCodeAt(state.pos) !== 0x7b /* { */) return false;
  const match = CLOZE_AT_RE.exec(state.src.slice(state.pos, state.posMax));
  if (!match) return false;
  const begin = state.pos;
  if (!silent) {
    const inner = match[1]!;
    const start = begin + match[0].indexOf(inner, '{{cloze'.length);
    state.push('doku_cloze_open', 'span', 1);
    const posMax = state.posMax;
    state.pos = start;
    state.posMax = start + inner.length;
    state.md.inline.tokenize(state);
    state.posMax = posMax;
    state.push('doku_cloze_close', 'span', -1);
  }
  state.pos = begin + match[0].length;
  return true;
}

function cards(state: StateCore): void {
  const tokens = state.tokens;
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]!;
    if (token.type !== 'paragraph_open' || tokens[index + 1]?.type !== 'inline' || tokens[index + 2]?.type !== 'paragraph_close') continue;
    const query = matchCardsMacro(tokens[index + 1]!.content);
    if (query === undefined) continue;
    const macro = new state.Token('doku_cards', 'div', 0);
    macro.meta = { query };
    macro.map = token.map;
    macro.block = true;
    tokens.splice(index, 3, macro);
  }
}
