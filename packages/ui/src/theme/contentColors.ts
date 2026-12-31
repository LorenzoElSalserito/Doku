/**
 * Owns: the colours a person picks for the content of a note (links, headings,
 *   tables, formulas, code, quotes), made readable on the page they sit on.
 * Exposes: `contentPalette`, `contentColorVariables`, `DOCUMENT_PAGES`.
 * Does not: touch the DOM or the settings. The preview applies the variables,
 *   the web/print PDF receives the palette of the light page.
 *
 * One choice serves the light and the dark page: the hue is kept, only the
 * lightness moves when the text would not read there.
 */
import { contrastRatio, ensureContrast } from './accessibleTheme.js';

export interface ContentColorChoices {
  link?: string | null;
  heading?: string | null;
  code?: string | null;
  quote?: string | null;
  tableHeader?: string | null;
  tableText?: string | null;
  math?: string | null;
}

export interface ContentPalette {
  link?: string;
  heading?: string;
  math?: string;
  tableText?: string;
  tableHead?: string;
  tableHeadInk?: string;
  code?: string;
  codeInk?: string;
  quote?: string;
  quoteInk?: string;
}

export interface DocumentPage {
  mode: 'light' | 'dark';
  /** Every background text sits on while no other is picked: the page, a quote, a table header. */
  backgrounds: readonly string[];
}

/**
 * The built-in pages: `--color-doc-paper`, the warmer surface Split shows in light, then
 * `--color-doc-quote` and `--color-doc-table-head`.
 */
export const DOCUMENT_PAGES: Record<'light' | 'dark', DocumentPage> = {
  light: { mode: 'light', backgrounds: ['#ffffff', '#fdfbf7', '#eff7f9', '#ebf6fa'] },
  dark: { mode: 'dark', backgrounds: ['#1f1f22', '#20282d', '#212a32'] },
};

const INK = '#1a1816';
const WHITE = '#ffffff';

/** Ink or white, whichever reads better on a picked background; on the few mid tones where neither reaches 4.5:1, black does. */
function inkOn(background: string): string {
  const best = contrastRatio(INK, background) >= contrastRatio(WHITE, background) ? INK : WHITE;
  return contrastRatio(best, background) >= 4.5 ? best : '#000000';
}

export function contentPalette(colors: ContentColorChoices, page: DocumentPage): ContentPalette {
  const away = page.mode === 'light' ? 'dark' : 'light';
  const text = (color: string, ratio = 4.5) => ensureContrast(color, page.backgrounds, ratio, away);
  return {
    ...(colors.link ? { link: text(colors.link) } : {}),
    // Headings are large text: 3:1 is enough.
    ...(colors.heading ? { heading: text(colors.heading, 3) } : {}),
    ...(colors.math ? { math: text(colors.math) } : {}),
    ...(colors.tableText ? { tableText: text(colors.tableText) } : {}),
    ...(colors.tableHeader ? { tableHead: colors.tableHeader, tableHeadInk: inkOn(colors.tableHeader) } : {}),
    ...(colors.code ? { code: colors.code, codeInk: inkOn(colors.code) } : {}),
    ...(colors.quote ? { quote: colors.quote, quoteInk: inkOn(colors.quote) } : {}),
  };
}

const VARIABLES: Record<keyof ContentPalette, string> = {
  link: '--content-color-link',
  heading: '--content-color-heading',
  math: '--content-color-math',
  tableText: '--content-color-table-text',
  tableHead: '--content-color-table-head-bg',
  tableHeadInk: '--content-color-table-head-ink',
  code: '--content-color-code-bg',
  codeInk: '--content-color-code-ink',
  quote: '--content-color-quote-bg',
  quoteInk: '--content-color-quote-ink',
};

/** The CSS variables the preview rules read, one per colour of the palette. */
export function contentColorVariables(palette: ContentPalette): Record<string, string> {
  return Object.fromEntries(
    (Object.keys(VARIABLES) as Array<keyof ContentPalette>)
      .filter((key) => palette[key])
      .map((key) => [VARIABLES[key], palette[key]!]),
  );
}
