import { markdownItMath, parseFrontmatter } from '@doku/domain';
import type { PdfExportRequest } from '@doku/schemas';
import MarkdownIt from 'markdown-it';
import markdownItFootnote from 'markdown-it-footnote';

/**
 * How pandoc reads the note in both PDF profiles: the preview's dialect, GFM
 * without raw HTML or implicit figures. When the preview draws note links
 * (`noteLinks`, a note of the open vault), `[[wikilinks]]` are read too and
 * `tableWidths.lua` prints every note link as its label without a URL, and
 * hides the `^id` that ends a block (PRD V2.5.2). Otherwise the PDF keeps
 * them as written, exactly like the preview.
 */
export function pandocInputFormat(input: Pick<PdfExportRequest, 'noteLinks' | 'book'>): string {
  // A book gives each chapter heading its anchor (`# Title {#doku-note-1}`).
  const book = input.book ? '+attributes' : '';
  return input.noteLinks
    ? `--from=gfm+wikilinks_title_after_pipe${book}-raw_html-implicit_figures`
    : `--from=gfm${book}-raw_html-implicit_figures`;
}

/** Finds the formulas as the preview does (`MarkdownPreview.tsx`): in quotes, lists and footnotes too. */
const reader = new MarkdownIt({ html: false })
  // The plugin ships typings for an older @types/markdown-it; the runtime API is the same.
  .use(markdownItFootnote as unknown as Parameters<MarkdownIt['use']>[0])
  .use(markdownItMath);
// The blocks are enough, in the order they are written (footnotes would move to the end).
reader.core.ruler.enableOnly(['normalize', 'block']);

/** A line of a formula without its comment; in an address `%` is a character like the others. */
function withoutComment(line: string): string {
  return line
    .replace(/\\(?:href|url|includegraphics)\s*\{[^}]*\}|\\.|%.*/g, (part) => (part.startsWith('%') ? '' : part))
    .trim();
}

/** Where a chapter of a book starts, or its tag index (`assembleBook`). */
const CHAPTER_RE = /^(?=# .*\{#doku-(?:note-\d|tag-index))/m;

/** What pandoc would take for more of the formula's paragraph, unless a blank line comes first. */
const NEEDS_BLANK_LINE = new Set(['table_open', 'hr', 'heading_open', 'ordered_list_open', 'code_block']);
/** The address of a link (`[site]: https://…`), which leaves no token. */
const LINK_DEFINITION_RE = /^[\s>]*\[(?!\^)[^\]]+\]:/;

/**
 * The note with each `$$` block on one line, apart from what follows. The preview reads the block
 * as a whole; pandoc would take a blank line in it for the end of the paragraph, and a line that
 * starts with `+`, `-` or `>` for a list or a quote. The chapters of a book are read one by one, as
 * the preview reads their notes: a `$$` left open in one does not reach the next.
 */
export function joinFormulaLines(markdown: string): string {
  if (!markdown.includes('$$')) return markdown;
  return markdown.replace(/\r\n?/g, '\n').split(CHAPTER_RE).map(joinInNote).join('');
}

function joinInNote(note: string): string {
  const lines = note.split('\n');
  // The front matter is no part of the text; blank lines keep the line numbers.
  const text = [...lines].fill('', 0, parseFrontmatter(note).bodyStart);
  const tokens = reader.parse(text.join('\n'), {});
  const joined: string[] = [];
  let from = 0;
  tokens.forEach(({ type, map, content }, at) => {
    if (type !== 'doku_math_block' || !map) return;
    const [start, end] = map;
    const formula = content.split('\n').map(withoutComment).filter((line) => line !== '');
    if (end - start > 1 && formula.length > 0) {
      const opening = lines[start]!;
      joined.push(...lines.slice(from, start), `${opening.slice(0, opening.indexOf('$$'))}$$ ${formula.join(' ')} $$`);
      from = end;
    }
    let below = at + 1;
    while (tokens[below] && tokens[below]!.nesting < 0) below += 1;
    const next = tokens[below];
    const outside = below > at + 1 && (next?.type === 'paragraph_open' || next?.type === 'doku_math_block');
    if (next?.map?.[0] === end ? outside || NEEDS_BLANK_LINE.has(next!.type) : LINK_DEFINITION_RE.test(lines[end] ?? '')) {
      // In a quote the blank line is part of it.
      joined.push(...lines.slice(from, end), /^(?:\s*>)*/.exec(lines[end]!)![0]);
      from = end;
    }
  });
  return [...joined, ...lines.slice(from)].join('\n');
}

/** Environment switches read by `tableWidths.lua` (`DOKU_NOTE_LINKS`, `DOKU_BOOK`). */
export function pandocFilterEnv(input: Pick<PdfExportRequest, 'noteLinks' | 'book'>): NodeJS.ProcessEnv {
  return { DOKU_NOTE_LINKS: input.noteLinks ? '1' : '0', DOKU_BOOK: input.book ? '1' : '0' };
}
