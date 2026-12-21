import type { PdfExportRequest } from '@doku/schemas';

/**
 * A book (PRD V2.18), in both PDF profiles: a title page with the subtitle and
 * the author, the table of contents of the chapters, each chapter on a new
 * page (`tableWidths.lua`, `DOKU_BOOK`), page numbers after the links of the
 * tag index.
 */
export function bookPandocArgs(input: PdfExportRequest): string[] {
  const book = input.book;
  if (!book) return [];
  const title = input.title?.trim();
  return [
    ...(title ? ['--metadata', `title=${title}`] : []),
    ...(book.subtitle?.trim() ? ['--metadata', `subtitle=${book.subtitle.trim()}`] : []),
    ...(book.author?.trim() ? ['--metadata', `author=${book.author.trim()}`] : []),
    ...(book.contents ? ['--toc', '--toc-depth=1', '--metadata', `toc-title=${book.contents}`] : []),
  ];
}

/**
 * Added to the LaTeX preamble of a book: the title alone on its page, in the
 * text block's optical centre, with the subtitle under it and the author
 * lower; the pages after it are numbered from 1.
 */
export const BOOK_LATEX_PREAMBLE = String.raw`
\makeatletter
% Declared before pandoc's own \subtitle (a \providecommand), which would
% set it in the title's bold.
\def\dokusubtitle{}
\newcommand{\subtitle}[1]{\gdef\dokusubtitle{#1}}
\renewcommand{\maketitle}{%
  \begin{titlepage}%
    \null\vskip 0pt plus 1fill
    \begin{center}%
      {\Huge\bfseries\linespread{1.05}\selectfont\@title\par}%
      \ifx\dokusubtitle\@empty\else\vskip 1.2em{\Large\dokusubtitle\par}\fi
      \ifx\@author\@empty\else\vskip 3em{\large\@author\par}\fi
    \end{center}%
    \vskip 0pt plus 1.6fill
  \end{titlepage}}
\makeatother
`;

/** Added to the print stylesheet of a book (WeasyPrint). */
export const BOOK_WEASY_CSS = `
/* ------------------------------------------------------------------ book */

@page title {
  @bottom-center { content: none; }
}

header#title-block-header {
  page: title;
  break-after: page;
  margin: 0;
  padding-top: 34%;
  text-align: center;
}

header#title-block-header .title {
  margin: 0 0 0.5em;
  font-size: 2.3em;
  line-height: 1.15;
}

header#title-block-header .subtitle {
  margin: 0;
  font-size: 1.2em;
  color: var(--print-text-secondary);
}

header#title-block-header .author {
  margin: 4em 0 0;
  color: var(--print-text-secondary);
}

nav#TOC {
  break-after: page;
}

nav#TOC ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

nav#TOC li {
  margin: 0 0 0.45em;
}

nav#TOC a {
  color: inherit;
  text-decoration: none;
}

nav#TOC a::after {
  content: leader('.') target-counter(attr(href), page);
}

h1:not(.title) {
  break-before: page;
}

a.doku-page-ref::after {
  content: ", " target-counter(attr(href), page);
  color: var(--print-text-secondary);
}
`;
