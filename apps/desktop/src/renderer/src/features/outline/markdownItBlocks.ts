import type MarkdownIt from 'markdown-it';
import { isPicturePath, matchCalloutHead, matchEmbedLine } from '@doku/domain';

type StateCore = Parameters<Parameters<MarkdownIt['core']['ruler']['after']>[2]>[0];

/**
 * markdown-it rules of the outline feature (PRD V2.6.3):
 * - a paragraph that is only an embed (`{{embed ((id))}}`, `{{embed [[Note]]}}`,
 *   `![[Note]]`, `![[Note#Heading]]`, `![[Note#^id]]`) becomes a
 *   `doku_embed` token whose `meta.ref` the preview loads and draws;
 * - a quote that opens with `[!note]`, `[!tip]`, `[!important]`,
 *   `[!warning]` or `[!caution]` becomes a callout (`meta.callout` on the
 *   `blockquote_open` token, with the optional title in `meta.title`).
 * Installed only with the feature on, after the note link rules.
 */
export function markdownItBlocks(md: MarkdownIt): void {
  md.core.ruler.after('inline', 'doku_embed', embeds);
  md.core.ruler.after('inline', 'doku_callout', callouts);
}

function embeds(state: StateCore): void {
  const tokens = state.tokens;
  for (let index = 0; index + 2 < tokens.length; index += 1) {
    const open = tokens[index]!;
    const inline = tokens[index + 1]!;
    const close = tokens[index + 2]!;
    if (open.type !== 'paragraph_open' || inline.type !== 'inline' || close.type !== 'paragraph_close') continue;
    const match = matchEmbedLine(inline.content.trim());
    if (!match || match.prefix !== '') continue;
    // `![[map.png]]` is a picture, drawn by the link rules, not a note to frame.
    if (match.ref.kind === 'note' && isPicturePath(match.ref.target)) continue;
    const token = new state.Token('doku_embed', 'div', 0);
    token.meta = { ref: match.ref };
    token.map = open.map;
    token.block = true;
    tokens.splice(index, 3, token);
  }
}

function callouts(state: StateCore): void {
  const tokens = state.tokens;
  for (let index = 0; index + 2 < tokens.length; index += 1) {
    const quote = tokens[index]!;
    if (quote.type !== 'blockquote_open') continue;
    const paragraph = tokens[index + 1]!;
    const inline = tokens[index + 2]!;
    if (paragraph.type !== 'paragraph_open' || inline.type !== 'inline') continue;
    // markdown-it has already taken the `>` off the line: put it back for the shared reader.
    const head = matchCalloutHead(`> ${inline.content.split('\n', 1)[0]!}`);
    if (!head) continue;
    quote.meta = { callout: head.type, title: head.title };
    dropFirstLine(inline);
    // A callout with only its marker line keeps no empty paragraph.
    if ((inline.children?.length ?? 0) === 0) {
      paragraph.hidden = true;
      inline.content = '';
      const close = tokens[index + 3];
      if (close?.type === 'paragraph_close') close.hidden = true;
    }
  }
}

/** Removes the `[!type] title` line from the paragraph's inline tokens. */
function dropFirstLine(inline: StateCore['tokens'][number]): void {
  const children = inline.children ?? [];
  const lineBreak = children.findIndex((child) => child.type === 'softbreak' || child.type === 'hardbreak');
  inline.children = lineBreak < 0 ? [] : children.slice(lineBreak + 1);
  const newline = inline.content.indexOf('\n');
  inline.content = newline < 0 ? '' : inline.content.slice(newline + 1);
}
