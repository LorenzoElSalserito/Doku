import type MarkdownIt from 'markdown-it';
import { matchQueryMacro } from '@doku/domain';

type StateCore = Parameters<Parameters<MarkdownIt['core']['ruler']['after']>[2]>[0];
type Token = StateCore['tokens'][number];

/** What a `doku_query` token carries to the preview. */
export interface QueryTokenMeta {
  syntax: 'simple' | 'doku' | 'advanced';
  text: string;
  /** 0-based line of the query text's first line in the note, and the column (0-based) its lines start at there. */
  line: number;
  column: number;
}

/**
 * Query blocks of the preview (PRD V2.10): a ```` ```doku-query ```` fence,
 * a paragraph (or its last line) that is `{{query …}}`, and Logseq's
 * `#+BEGIN_QUERY … #+END_QUERY`, each become one `doku_query` token that
 * the preview runs and draws.
 */
export function markdownItQueries(md: MarkdownIt): void {
  md.core.ruler.after('inline', 'doku_query', queries);
}

function queryToken(state: StateCore, meta: QueryTokenMeta, map: Token['map']): Token {
  const token = new state.Token('doku_query', 'div', 0);
  token.meta = meta;
  token.map = map;
  token.block = true;
  return token;
}

/** Removes the last line of a paragraph's inline tokens. */
function dropLastLine(inline: Token): void {
  const children = inline.children ?? [];
  let lineBreak = -1;
  for (let i = children.length - 1; i >= 0; i -= 1) {
    if (children[i]!.type === 'softbreak' || children[i]!.type === 'hardbreak') {
      lineBreak = i;
      break;
    }
  }
  inline.children = lineBreak < 0 ? [] : children.slice(0, lineBreak);
  const newline = inline.content.lastIndexOf('\n');
  inline.content = newline < 0 ? '' : inline.content.slice(0, newline);
}

function queries(state: StateCore): void {
  const tokens = state.tokens;
  const source = state.src.split(/\r?\n|\r/);
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]!;
    if (token.type === 'fence' && token.info.trim().toLowerCase() === 'doku-query') {
      const fenceLine = token.map?.[0] ?? 0;
      // In a list item markdown-it strips the indentation up to the fence from every line.
      const column = Math.max(0, (source[fenceLine] ?? '').search(/[`~]/));
      tokens.splice(index, 1, queryToken(state, { syntax: 'doku', text: token.content, line: fenceLine + 1, column }, token.map));
      continue;
    }
    if (token.type !== 'paragraph_open') continue;
    const inline = tokens[index + 1];
    const close = tokens[index + 2];
    if (inline?.type !== 'inline' || close?.type !== 'paragraph_close') continue;
    const lines = inline.content.split('\n');
    const first = token.map?.[0] ?? 0;

    if (/^#\+BEGIN_QUERY\s*$/i.test(lines[0]!.trim())) {
      const end = lines.findIndex((line) => /^#\+END_QUERY\s*$/i.test(line.trim()));
      const text = lines.slice(1, end < 0 ? undefined : end).join('\n');
      tokens.splice(index, 3, queryToken(state, { syntax: 'advanced', text, line: first + 1, column: 0 }, token.map));
      continue;
    }

    const last = lines.length - 1;
    const text = matchQueryMacro(lines[last]!);
    if (text === null) continue;
    const line = first + last;
    const written = source[line] ?? '';
    const macro = written.indexOf('{{query');
    const column = Math.max(0, written.indexOf(text, macro < 0 ? 0 : macro + '{{query'.length));
    const query = queryToken(state, { syntax: 'simple', text, line, column }, [line, line + 1]);
    if (last === 0) {
      tokens.splice(index, 3, query);
    } else {
      // "Query block:\n{{query …}}": the words stay a paragraph, the query follows it.
      dropLastLine(inline);
      tokens.splice(index + 3, 0, query);
      index += 3;
    }
  }
}
