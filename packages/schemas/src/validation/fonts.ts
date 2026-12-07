import { z } from 'zod';

export const DokuFontFamilySchema = z.enum([
  'Inter',
  'Roboto',
  'Open Sans',
  'IBM Plex Sans',
  'Ubuntu',
  'Source Sans 3',
  'Work Sans',
  'Nunito',
  'Manrope',
  'Noto Sans',
  'Montserrat',
  'Raleway',
  'Rubik',
  'Karla',
  'Public Sans',
  'Outfit',
  'DM Sans',
  'Figtree',
  'Source Serif 4',
  'Merriweather',
  'Lora',
  'Libre Baskerville',
  'EB Garamond',
  'Crimson Pro',
  'Playfair Display',
  'Noto Serif',
  'Literata',
  'Bitter',
  'Alegreya',
  'Vollkorn',
  'Newsreader',
  'Cormorant Garamond',
  'JetBrains Mono',
  'Fira Code',
  'Roboto Mono',
  'Source Code Pro',
  'Inconsolata',
  'Red Hat Mono',
  'OpenDyslexic',
  'Atkinson Hyperlegible',
  'Lexend',
  'Atkinson Hyperlegible Next',
]);
export type DokuFontFamily = z.infer<typeof DokuFontFamilySchema>;

export const DokuFontProfileSchema = z.enum(['professional', 'allPurpose']);
export type DokuFontProfile = z.infer<typeof DokuFontProfileSchema>;

export const DokuTypographySchema = z.object({
  profile: DokuFontProfileSchema,
  uiFontFamily: DokuFontFamilySchema,
  pdfFontFamily: DokuFontFamilySchema,
  monospaceFontFamily: DokuFontFamilySchema,
  accessibilityFontFamily: DokuFontFamilySchema,
  accessibilityMode: z.boolean(),
});
export type DokuTypography = z.infer<typeof DokuTypographySchema>;

export interface DokuFontDefinition {
  family: DokuFontFamily;
  category: 'sans' | 'serif' | 'monospace' | 'accessibility';
  license: string;
  recommendedUse: string;
  previewText: string;
  fileName: string;
  /** True italic face, when the family has one; otherwise italic is the roman slanted. */
  italicFileName?: string;
  /**
   * Bold and bold italic faces of the static (non-variable) families; the
   * variable ones take every weight from their `wght` axis.
   */
  boldFileName?: string;
  boldItalicFileName?: string;
}

export const DOKU_FONT_CATALOG: DokuFontDefinition[] = [
  { family: 'Inter', category: 'sans', license: 'SIL OFL', recommendedUse: 'UI moderne, dashboard, desktop app', previewText: 'Clean interface writing', fileName: 'Inter.ttf', italicFileName: 'Inter-Italic.ttf' },
  { family: 'Roboto', category: 'sans', license: 'Apache 2.0 / OFL', recommendedUse: 'UI general purpose', previewText: 'Neutral everyday notes', fileName: 'Roboto.ttf', italicFileName: 'Roboto-Italic.ttf' },
  { family: 'Open Sans', category: 'sans', license: 'SIL OFL', recommendedUse: 'App professionali, documenti', previewText: 'Balanced document text', fileName: 'OpenSans.ttf', italicFileName: 'OpenSans-Italic.ttf' },
  { family: 'IBM Plex Sans', category: 'sans', license: 'SIL OFL', recommendedUse: 'Software enterprise', previewText: 'Precise product writing', fileName: 'IBMPlexSans.ttf', italicFileName: 'IBMPlexSans-Italic.ttf' },
  { family: 'Ubuntu', category: 'sans', license: 'Ubuntu Font License', recommendedUse: 'Desktop app', previewText: 'Friendly desktop notes', fileName: 'Ubuntu.ttf', italicFileName: 'Ubuntu-Italic.ttf', boldFileName: 'Ubuntu-Bold.ttf', boldItalicFileName: 'Ubuntu-BoldItalic.ttf' },
  { family: 'Source Sans 3', category: 'sans', license: 'SIL OFL', recommendedUse: 'Documenti e interfacce, testo lungo', previewText: 'Versatile everyday prose', fileName: 'SourceSans3.ttf', italicFileName: 'SourceSans3-Italic.ttf' },
  { family: 'Work Sans', category: 'sans', license: 'SIL OFL', recommendedUse: 'Titoli e UI a schermo', previewText: 'Confident screen headings', fileName: 'WorkSans.ttf', italicFileName: 'WorkSans-Italic.ttf' },
  { family: 'Nunito', category: 'sans', license: 'SIL OFL', recommendedUse: 'Note informali, testo morbido', previewText: 'Soft and friendly notes', fileName: 'Nunito.ttf', italicFileName: 'Nunito-Italic.ttf' },
  { family: 'Manrope', category: 'sans', license: 'SIL OFL', recommendedUse: 'UI minimali, dashboard', previewText: 'Minimal geometric interface', fileName: 'Manrope.ttf' },
  { family: 'Noto Sans', category: 'sans', license: 'SIL OFL', recommendedUse: 'Copertura universale, ogni lingua', previewText: 'Clean interface writing', fileName: 'NotoSans.ttf', italicFileName: 'NotoSans-Italic.ttf' },
  { family: 'Montserrat', category: 'sans', license: 'SIL OFL', recommendedUse: 'Titoli geometrici e poster', previewText: 'Clean interface writing', fileName: 'Montserrat.ttf', italicFileName: 'Montserrat-Italic.ttf' },
  { family: 'Raleway', category: 'sans', license: 'SIL OFL', recommendedUse: 'Titoli eleganti e copertine', previewText: 'Clean interface writing', fileName: 'Raleway.ttf', italicFileName: 'Raleway-Italic.ttf' },
  { family: 'Rubik', category: 'sans', license: 'SIL OFL', recommendedUse: 'Interfacce arrotondate e amichevoli', previewText: 'Clean interface writing', fileName: 'Rubik.ttf', italicFileName: 'Rubik-Italic.ttf' },
  { family: 'Karla', category: 'sans', license: 'SIL OFL', recommendedUse: 'Grottesco compatto per appunti', previewText: 'Clean interface writing', fileName: 'Karla.ttf', italicFileName: 'Karla-Italic.ttf' },
  { family: 'Public Sans', category: 'sans', license: 'SIL OFL', recommendedUse: 'Documenti istituzionali neutri', previewText: 'Clean interface writing', fileName: 'PublicSans.ttf', italicFileName: 'PublicSans-Italic.ttf' },
  { family: 'Outfit', category: 'sans', license: 'SIL OFL', recommendedUse: 'Titoli geometrici moderni', previewText: 'Clean interface writing', fileName: 'Outfit.ttf' },
  { family: 'DM Sans', category: 'sans', license: 'SIL OFL', recommendedUse: 'Interfaccia e testo puliti', previewText: 'Clean interface writing', fileName: 'DMSans.ttf', italicFileName: 'DMSans-Italic.ttf' },
  { family: 'Figtree', category: 'sans', license: 'SIL OFL', recommendedUse: 'Testo d’interfaccia leggero e amichevole', previewText: 'Clean interface writing', fileName: 'Figtree.ttf', italicFileName: 'Figtree-Italic.ttf' },
  { family: 'Source Serif 4', category: 'serif', license: 'SIL OFL', recommendedUse: 'Report, manuali, PDF professionali', previewText: 'Editorial report prose', fileName: 'SourceSerif4.ttf', italicFileName: 'SourceSerif4-Italic.ttf' },
  { family: 'Merriweather', category: 'serif', license: 'SIL OFL', recommendedUse: 'PDF leggibili, stampa', previewText: 'Readable printed pages', fileName: 'Merriweather.ttf', italicFileName: 'Merriweather-Italic.ttf' },
  { family: 'Lora', category: 'serif', license: 'SIL OFL', recommendedUse: 'Documenti editoriali', previewText: 'Narrative long-form text', fileName: 'Lora.ttf', italicFileName: 'Lora-Italic.ttf' },
  { family: 'Libre Baskerville', category: 'serif', license: 'SIL OFL', recommendedUse: 'PDF classici', previewText: 'Classic formal documents', fileName: 'LibreBaskerville.ttf', italicFileName: 'LibreBaskerville-Italic.ttf' },
  { family: 'EB Garamond', category: 'serif', license: 'SIL OFL', recommendedUse: 'Libri, saggi, PDF classici', previewText: 'Timeless book typography', fileName: 'EBGaramond.ttf', italicFileName: 'EBGaramond-Italic.ttf' },
  { family: 'Crimson Pro', category: 'serif', license: 'SIL OFL', recommendedUse: 'Narrativa, manoscritti', previewText: 'Warm literary manuscript', fileName: 'CrimsonPro.ttf', italicFileName: 'CrimsonPro-Italic.ttf' },
  { family: 'Playfair Display', category: 'serif', license: 'SIL OFL', recommendedUse: 'Titoli editoriali, copertine', previewText: 'Elegant editorial display', fileName: 'PlayfairDisplay.ttf', italicFileName: 'PlayfairDisplay-Italic.ttf' },
  { family: 'Noto Serif', category: 'serif', license: 'SIL OFL', recommendedUse: 'Serif universale per ogni lingua', previewText: 'Editorial long-form prose', fileName: 'NotoSerif.ttf', italicFileName: 'NotoSerif-Italic.ttf' },
  { family: 'Literata', category: 'serif', license: 'SIL OFL', recommendedUse: 'Lettura lunga ed e-book', previewText: 'Editorial long-form prose', fileName: 'Literata.ttf', italicFileName: 'Literata-Italic.ttf' },
  { family: 'Bitter', category: 'serif', license: 'SIL OFL', recommendedUse: 'Slab serif per lettura a schermo', previewText: 'Editorial long-form prose', fileName: 'Bitter.ttf', italicFileName: 'Bitter-Italic.ttf' },
  { family: 'Alegreya', category: 'serif', license: 'SIL OFL', recommendedUse: 'Prosa letteraria e saggi', previewText: 'Editorial long-form prose', fileName: 'Alegreya.ttf', italicFileName: 'Alegreya-Italic.ttf' },
  { family: 'Vollkorn', category: 'serif', license: 'SIL OFL', recommendedUse: 'Testo classico e caldo', previewText: 'Editorial long-form prose', fileName: 'Vollkorn.ttf', italicFileName: 'Vollkorn-Italic.ttf' },
  { family: 'Newsreader', category: 'serif', license: 'SIL OFL', recommendedUse: 'Tipografia editoriale e giornalistica', previewText: 'Editorial long-form prose', fileName: 'Newsreader.ttf', italicFileName: 'Newsreader-Italic.ttf' },
  { family: 'Cormorant Garamond', category: 'serif', license: 'SIL OFL', recommendedUse: 'Serif display per copertine', previewText: 'Editorial long-form prose', fileName: 'CormorantGaramond.ttf', italicFileName: 'CormorantGaramond-Italic.ttf' },
  { family: 'JetBrains Mono', category: 'monospace', license: 'SIL OFL', recommendedUse: 'Codice, dati tecnici', previewText: 'Code, tables, metadata', fileName: 'JetBrainsMono.ttf', italicFileName: 'JetBrainsMono-Italic.ttf' },
  { family: 'Fira Code', category: 'monospace', license: 'SIL OFL', recommendedUse: 'Codice con ligature', previewText: 'Technical markdown blocks', fileName: 'FiraCode.ttf' },
  { family: 'Roboto Mono', category: 'monospace', license: 'Apache 2.0 / OFL', recommendedUse: 'Tabelle, codice', previewText: 'Structured technical notes', fileName: 'RobotoMono.ttf', italicFileName: 'RobotoMono-Italic.ttf' },
  { family: 'Source Code Pro', category: 'monospace', license: 'SIL OFL', recommendedUse: 'Codice, documentazione tecnica', previewText: 'Readable source listings', fileName: 'SourceCodePro.ttf', italicFileName: 'SourceCodePro-Italic.ttf' },
  { family: 'Inconsolata', category: 'monospace', license: 'SIL OFL', recommendedUse: 'Codice compatto, tabelle', previewText: 'Compact terminal notes', fileName: 'Inconsolata.ttf' },
  { family: 'Red Hat Mono', category: 'monospace', license: 'SIL OFL', recommendedUse: 'Codice compatto e leggibile', previewText: 'Code, tables, metadata', fileName: 'RedHatMono.ttf', italicFileName: 'RedHatMono-Italic.ttf' },
  { family: 'OpenDyslexic', category: 'accessibility', license: 'SIL OFL', recommendedUse: 'Modalita dislessia', previewText: 'Accessible reading flow', fileName: 'OpenDyslexic.otf', italicFileName: 'OpenDyslexic-Italic.otf', boldFileName: 'OpenDyslexic-Bold.otf', boldItalicFileName: 'OpenDyslexic-BoldItalic.otf' },
  { family: 'Atkinson Hyperlegible', category: 'accessibility', license: 'SIL OFL', recommendedUse: 'Alta leggibilita generale', previewText: 'High-legibility writing', fileName: 'AtkinsonHyperlegible.ttf', italicFileName: 'AtkinsonHyperlegible-Italic.ttf', boldFileName: 'AtkinsonHyperlegible-Bold.ttf', boldItalicFileName: 'AtkinsonHyperlegible-BoldItalic.ttf' },
  { family: 'Lexend', category: 'accessibility', license: 'SIL OFL', recommendedUse: 'Lettura fluida, affaticamento ridotto', previewText: 'Effortless reading flow', fileName: 'Lexend.ttf' },
  { family: 'Atkinson Hyperlegible Next', category: 'accessibility', license: 'SIL OFL', recommendedUse: 'Massima leggibilità, più pesi', previewText: 'Accessible reading flow', fileName: 'AtkinsonHyperlegibleNext.ttf', italicFileName: 'AtkinsonHyperlegibleNext-Italic.ttf' },
];

export const DOKU_FONT_PROFILES: Record<DokuFontProfile, DokuTypography> = {
  professional: {
    profile: 'professional',
    uiFontFamily: 'Inter',
    pdfFontFamily: 'Inter',
    monospaceFontFamily: 'Inter',
    accessibilityFontFamily: 'Inter',
    accessibilityMode: false,
  },
  allPurpose: {
    profile: 'allPurpose',
    uiFontFamily: 'Open Sans',
    pdfFontFamily: 'Open Sans',
    monospaceFontFamily: 'Open Sans',
    accessibilityFontFamily: 'Open Sans',
    accessibilityMode: false,
  },
};

export const DEFAULT_DOKU_TYPOGRAPHY: DokuTypography = DOKU_FONT_PROFILES.professional;

/**
 * Font for code and monospaced tables: the chosen font when it is a
 * monospace, otherwise the embedded JetBrains Mono. With a proportional font
 * (the default Inter) code blocks would otherwise lose their alignment.
 */
export function monospaceFontFor(fontFamily: DokuFontFamily): DokuFontFamily {
  const definition = DOKU_FONT_CATALOG.find((font) => font.family === fontFamily);
  return definition?.category === 'monospace' ? fontFamily : 'JetBrains Mono';
}

export function buildUnifiedDokuTypography(fontFamily: DokuFontFamily): DokuTypography {
  return {
    profile: 'professional',
    uiFontFamily: fontFamily,
    pdfFontFamily: fontFamily,
    monospaceFontFamily: monospaceFontFor(fontFamily),
    accessibilityFontFamily: fontFamily,
    accessibilityMode: false,
  };
}
