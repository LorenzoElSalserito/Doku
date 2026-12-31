import type MarkdownIt from 'markdown-it';
import { parseWikiInner, type WrittenLink } from './linkSyntax.js';

type InlineRule = Parameters<MarkdownIt['inline']['ruler']['before']>[2];

/**
 * markdown-it rules for `[[Nota]]`, `![[Nota]]` and `((id))` (PRD V2.5.1). Emits a `doku_wikilink` token whose `meta` is a `WrittenLink`;
 * the preview decides how to draw it. A block id written at the end of a
 * paragraph or list item (`testo ^id`) is an anchor, not text: it is hidden. Only installed when the `links` flag
 * is on, so the v1 preview is unchanged.
 */
export function markdownItWikilinks(md: MarkdownIt): void {
  const rule: InlineRule = (state, silent) => {
    const src = state.src;
    let pos = state.pos;
    let embed = false;
    if (src.charCodeAt(pos) === 0x21 && src.startsWith('[[', pos + 1)) {
      embed = true;
      pos += 1;
    }
    if (src.startsWith('[[', pos)) {
      const close = src.indexOf(']]', pos + 2);
      if (close < 0) return false;
      const inner = src.slice(pos + 2, close);
      if (inner.trim() === '' || inner.includes('\n') || inner.includes('[')) return false;
      if (!silent) {
        const token = state.push('doku_wikilink', '', 0);
        const meta: WrittenLink = { kind: embed ? 'embed' : 'wiki', ...parseWikiInner(inner) };
        token.meta = meta;
        token.content = inner;
      }
      state.pos = close + 2;
      return true;
    }
    return false;
  };
  md.inline.ruler.before('link', 'doku_wikilink', rule);
  md.core.ruler.after('inline', 'doku_blockref', splitBlockRefs);
  md.core.ruler.after('doku_blockref', 'doku_block_id', hideBlockIds);
}

/** Same rule as the domain parser (`BLOCK_ID_TAIL_RE`). */
const BLOCK_ID_TAIL = /(?:^|[ \t])\^([A-Za-z0-9-]+)[ \t]*$/;

/** The place of a hidden block id (`meta.id`), where the preview shows how often the block is quoted. */
export function blockIdToken(state: StateCore, id: string): Token {
  const token = new state.Token('doku_block_id', '', 0);
  token.meta = { id };
  return token;
}

/** Drops the `^id` that ends a block: the anchor stays in the file only. As in the domain parser, it wins over `id::`. */
function hideBlockIds(state: StateCore): void {
  for (const block of state.tokens) {
    if (block.type !== 'inline' || !block.children?.length) continue;
    const { children } = block;
    const end = children.length - (children[children.length - 1]!.type === 'doku_block_id' ? 1 : 0);
    const last = children[end - 1];
    const id = last?.type === 'text' ? BLOCK_ID_TAIL.exec(last.content)?.[1] : undefined;
    if (last && id) {
      last.content = last.content.replace(BLOCK_ID_TAIL, '');
      children.splice(end, 1, blockIdToken(state, id));
    }
  }
}

type StateCore = Parameters<Parameters<MarkdownIt['core']['ruler']['after']>[2]>[0];
type Token = StateCore['tokens'][number];

const BLOCK_REF = /\(\(([A-Za-z0-9_-]+)\)\)/g;

/**
 * `((id))` inside plain text: `(` does not end a text run in markdown-it, so
 * block references are split out of the text tokens after inline parsing.
 */
function splitBlockRefs(state: StateCore): void {
  for (const block of state.tokens) {
    if (block.type !== 'inline' || !block.children) continue;
    const out: Token[] = [];
    let changed = false;
    for (const child of block.children) {
      if (child.type !== 'text' || !child.content.includes('((')) {
        out.push(child);
        continue;
      }
      let last = 0;
      for (const match of child.content.matchAll(BLOCK_REF)) {
        const at = match.index ?? 0;
        if (at > last) out.push(textToken(state, child.content.slice(last, at)));
        const token = new state.Token('doku_wikilink', '', 0);
        const id = match[1]!;
        const meta: WrittenLink = { kind: 'blockRef', target: id, heading: null, blockId: id, alias: null };
        token.meta = meta;
        token.content = id;
        out.push(token);
        last = at + match[0].length;
        changed = true;
      }
      if (last === 0) out.push(child);
      else if (last < child.content.length) out.push(textToken(state, child.content.slice(last)));
    }
    if (changed) block.children = out;
  }
}

function textToken(state: StateCore, content: string): Token {
  const token = new state.Token('text', '', 0);
  token.content = content;
  return token;
}
