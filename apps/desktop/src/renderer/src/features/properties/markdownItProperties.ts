import type MarkdownIt from 'markdown-it';
import { matchBlockProperty, matchTag } from '@doku/domain';
import { blockIdToken } from '../links/markdownItWikilinks.js';

type InlineRule = Parameters<MarkdownIt['inline']['ruler']['before']>[2];
type StateCore = Parameters<Parameters<MarkdownIt['core']['ruler']['after']>[2]>[0];
type Token = StateCore['tokens'][number];

/** A `key:: value` line moved out of a paragraph, drawn as a compact row (PRD V2.8.1). */
export interface PreviewBlockProperty {
  key: string;
  raw: string;
}

/** Keys that stay in the file only, like the `^id` anchor. */
const HIDDEN_KEYS = new Set(['id']);

/**
 * markdown-it rules of the Properties feature:
 * - `#tag`, `#a/b`, `#[[two words]]` become `doku_tag` tokens (`meta.tag`
 *   normalized), with the same rule as the index;
 * - `key:: value` lines leave their paragraph and follow it as one
 *   `doku_block_props` token (`meta.properties`); `id::` is hidden.
 * Installed only with the `properties` flag, so the preview is otherwise unchanged.
 */
export function markdownItProperties(md: MarkdownIt): void {
  const tagRule: InlineRule = (state, silent) => {
    const { src, pos } = state;
    if (src.charCodeAt(pos) !== 0x23) return false;
    const before = pos === 0 ? ' ' : src[pos - 1]!;
    if (before !== ' ' && before !== '\t' && before !== '\n') return false;
    const match = matchTag(src, pos);
    if (!match) return false;
    if (!silent) {
      const token = state.push('doku_tag', '', 0);
      token.meta = { tag: match.tag };
      token.content = src.slice(pos, match.end);
    }
    state.pos = match.end;
    return true;
  };
  md.inline.ruler.before('link', 'doku_tag', tagRule);
  md.core.ruler.after('inline', 'doku_block_props', moveBlockProperties);
}

/** Splits inline children at line breaks; null when they do not match the source lines. */
function childLines(children: Token[], lineCount: number): Token[][] | null {
  const lines: Token[][] = [[]];
  for (const child of children) {
    if (child.type === 'softbreak' || child.type === 'hardbreak') lines.push([]);
    else lines[lines.length - 1]!.push(child);
  }
  return lines.length === lineCount ? lines : null;
}

function moveBlockProperties(state: StateCore): void {
  const tokens = state.tokens;
  for (let index = tokens.length - 2; index > 0; index -= 1) {
    const inline = tokens[index]!;
    if (inline.type !== 'inline' || tokens[index - 1]!.type !== 'paragraph_open' || !inline.children) continue;
    const sourceLines = inline.content.split('\n');
    const matches = sourceLines.map((line) => matchBlockProperty(line));
    if (!matches.some(Boolean)) continue;
    const lines = childLines(inline.children, sourceLines.length);
    if (!lines) continue;

    const properties: PreviewBlockProperty[] = [];
    const kept: Token[][] = [];
    let blockId = '';
    lines.forEach((line, i) => {
      const match = matches[i];
      if (match?.key.toLowerCase() === 'id') blockId = match.raw.trim();
      if (!match) kept.push(line);
      else if (!HIDDEN_KEYS.has(match.key.toLowerCase())) properties.push({ key: match.key, raw: match.raw });
    });

    const row = new state.Token('doku_block_props', '', 0);
    row.meta = { properties };
    row.level = inline.level;
    if (kept.length === 0) {
      // Only properties: the paragraph goes, the row takes its place.
      tokens.splice(index - 1, 3, ...(properties.length > 0 ? [row] : []));
      continue;
    }
    const children: Token[] = [];
    kept.forEach((line, i) => {
      if (i > 0) children.push(new state.Token('softbreak', 'br', 0));
      children.push(...line);
    });
    if (blockId) children.push(blockIdToken(state, blockId));
    inline.children = children;
    if (properties.length > 0) tokens.splice(index + 2, 0, row);
  }
}
