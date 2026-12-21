import type { PdfExportRequest } from '@doku/schemas';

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

/** Environment switches read by `tableWidths.lua` (`DOKU_NOTE_LINKS`, `DOKU_BOOK`). */
export function pandocFilterEnv(input: Pick<PdfExportRequest, 'noteLinks' | 'book'>): NodeJS.ProcessEnv {
  return { DOKU_NOTE_LINKS: input.noteLinks ? '1' : '0', DOKU_BOOK: input.book ? '1' : '0' };
}
