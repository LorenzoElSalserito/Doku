import {
  DOKU_FONT_CATALOG,
  DEFAULT_DOKU_TYPOGRAPHY,
  monospaceFontFor,
  type DokuTypography,
  type PdfContentPalette,
} from '@doku/schemas';

export function resolvePdfTypography(input: DokuTypography | undefined): DokuTypography {
  const typography = input ?? DEFAULT_DOKU_TYPOGRAPHY;
  const fontFamily = typography.uiFontFamily;

  return {
    ...typography,
    pdfFontFamily: fontFamily,
    monospaceFontFamily: monospaceFontFor(fontFamily),
    accessibilityFontFamily: fontFamily,
    accessibilityMode: false,
  };
}

export function resolveReadableTextFont(typography: DokuTypography): string {
  return typography.accessibilityMode
    ? typography.accessibilityFontFamily
    : typography.pdfFontFamily;
}

/** Catalog entry of a bundled family (every family the schema accepts is in it). */
function catalogEntry(family: string) {
  return DOKU_FONT_CATALOG.find((font) => font.family === family);
}

export function buildWeasyTypographyCss(typography: DokuTypography, fontAssetsDir?: string): string {
  const textFont = quoteCssFont(resolveReadableTextFont(typography));
  const uiFont = quoteCssFont(
    typography.accessibilityMode ? typography.accessibilityFontFamily : typography.uiFontFamily,
  );
  const monoFont = quoteCssFont(typography.monospaceFontFamily);
  const fontFaces = fontAssetsDir ? buildBundledFontFaces(fontAssetsDir) : '';

  return `
${fontFaces}
:root {
  --print-font-body: ${textFont}, ${uiFont}, serif;
  --print-font-heading: ${textFont}, ${uiFont}, serif;
  --print-font-code: ${monoFont}, monospace;
}
${catalogEntry(resolveReadableTextFont(typography))?.italicFileName ? '' : SYNTHETIC_ITALIC_CSS}`;
}

const PALETTE_VARIABLES: Record<keyof PdfContentPalette, string> = {
  link: '--print-link',
  heading: '--print-heading',
  math: '--print-math',
  tableText: '--print-table-text',
  tableHead: '--print-table-head-bg',
  tableHeadInk: '--print-table-head-ink',
  code: '--print-code-bg',
  codeInk: '--print-code-ink',
  quote: '--print-quote-bg',
  quoteInk: '--print-quote-ink',
};

/** What printStylesheet.css gives a colour of its own and may be in a quote, except what has its own background. */
const ON_A_QUOTE = [
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'dl', 'table', 'caption', 'figure', 'figcaption', 'a', '.doku-note-link', '.katex',
];

/** The colours picked in the app, over the ones of printStylesheet.css. */
export function buildWeasyPaletteCss(palette: PdfContentPalette): string {
  const rules = (Object.keys(PALETTE_VARIABLES) as Array<keyof PdfContentPalette>)
    .filter((key) => palette[key])
    .map((key) => `  ${PALETTE_VARIABLES[key]}: ${palette[key]};`);
  // One "code" colour serves the blocks and the code inside a line, as in the preview.
  if (palette.code) rules.push(`  --print-inline-code-bg: ${palette.code};`);
  if (palette.codeInk) rules.push(`  --print-inline-code-ink: ${palette.codeInk};`);
  if (rules.length === 0) return '';
  // On a background that was picked, only the ink made for it is sure to read; a
  // formula colour also applies in headings and links, as in the preview.
  const inks = [
    palette.math ? 'h1 .katex, h2 .katex, h3 .katex, h4 .katex, h5 .katex, h6 .katex, a .katex { color: var(--print-math); }' : '',
    palette.math ? '' : 'td .katex { color: inherit; }',
    palette.quoteInk ? `${ON_A_QUOTE.map((selector) => `blockquote ${selector}`).join(', ')} { color: var(--print-quote-ink); }` : '',
    palette.quoteInk ? 'blockquote .doku-task:not(.doku-task--checked) { border-color: var(--print-quote-ink); }' : '',
    // A table header keeps its own background, inside a quote too.
    palette.quoteInk ? 'blockquote th p, blockquote th .katex { color: inherit; }' : '',
    palette.quoteInk ? 'blockquote th a, blockquote th .doku-note-link { color: var(--print-link); }' : '',
    palette.tableHeadInk ? 'th a, th .doku-note-link, blockquote th a, blockquote th .doku-note-link { color: var(--print-table-head-ink); }' : '',
  ].filter(Boolean);
  return `\n:root {\n${rules.join('\n')}\n}\n${inks.join('\n')}\n`;
}

/**
 * A family without an italic face: WeasyPrint does not synthesize one, so
 * each emphasized word (wrapped by tableWidths.lua) is slanted by a quarter,
 * as Chromium does in the preview.
 */
const SYNTHETIC_ITALIC_CSS = `
em {
  font-style: normal;
}

.doku-slant {
  display: inline-block;
  transform: skewX(-14deg);
  transform-origin: 0 75%;
}
`;

export function buildLatexFontVariables(typography: DokuTypography): string[] {
  const textFont = resolveReadableTextFont(typography);
  const uiFont = typography.accessibilityMode
    ? typography.accessibilityFontFamily
    : typography.uiFontFamily;
  const monoFont = typography.monospaceFontFamily;

  return [
    '--variable',
    `mainfont=${textFont}`,
    '--variable',
    `sansfont=${uiFont}`,
    '--variable',
    `monofont=${monoFont}`,
    `--variable=mainfontoptions:${latexFontOptions(textFont)}`,
    `--variable=sansfontoptions:${latexFontOptions(uiFont)}`,
    `--variable=monofontoptions:${latexFontOptions(monoFont)}`,
  ];
}

/**
 * fontspec faces of a bundled family. Bold comes from the weight axis of the
 * variable file. Italic is the family's true italic file when it has one
 * (bold italic from its weight axis), otherwise the roman slanted by a
 * quarter, like the preview's synthetic italic.
 */
export function latexFontOptions(family: string): string {
  const font = catalogEntry(family);
  // Static families ship their bold faces as files.
  if (font?.boldFileName && font.italicFileName && font.boldItalicFileName) {
    return `BoldFont={${font.boldFileName}},ItalicFont={${font.italicFileName}},BoldItalicFont={${font.boldItalicFileName}}`;
  }
  const bold = 'BoldFont={*},BoldFeatures={RawFeature={axis={wght=700}}}';
  const italic = font?.italicFileName
    ? `ItalicFont={${font.italicFileName}},BoldItalicFont={${font.italicFileName}},BoldItalicFeatures={RawFeature={axis={wght=700}}}`
    : 'ItalicFont={*},ItalicFeatures={FakeSlant=0.25},BoldItalicFont={*},BoldItalicFeatures={RawFeature={axis={wght=700}},FakeSlant=0.25}';
  return `${bold},${italic}`;
}

function quoteCssFont(value: string): string {
  return `"${value.replace(/"/g, '\\"')}"`;
}

/** Every face file of the catalog: roman, true italic, static bolds. */
function buildBundledFontFaces(fontAssetsDir: string): string {
  return DOKU_FONT_CATALOG.flatMap((font) => {
    const format = font.fileName.endsWith('.otf') ? 'opentype' : 'truetype';
    const faces: [string | undefined, string][] = [
      [font.fileName, ''],
      [font.italicFileName, '\n  font-style: italic;'],
      [font.boldFileName, '\n  font-weight: 700;'],
      [font.boldItalicFileName, '\n  font-weight: 700;\n  font-style: italic;'],
    ];
    return faces
      .filter((face): face is [string, string] => Boolean(face[0]))
      .map(
        ([fileName, descriptors]) => `@font-face {
  font-family: ${quoteCssFont(font.family)};
  src: url("${fileUrl(`${fontAssetsDir}/${fileName}`)}") format("${format}");${descriptors}
  font-display: swap;
}`,
      );
  }).join('\n');
}

/** A local path as a `file:` URL, Windows drives included. */
export function fileUrl(path: string): string {
  const normalized = path.replace(/\\/g, '/');
  const absolute = /^[A-Za-z]:\//.test(normalized) ? `/${normalized}` : normalized;
  return `file://${encodeURI(absolute).replace(/#/g, '%23').replace(/\?/g, '%3F')}`;
}
