import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DEFAULT_DOKU_TYPOGRAPHY, DOKU_FONT_CATALOG } from '@doku/schemas';
import { describe, expect, it } from 'vitest';
import {
  buildLatexFontVariables,
  buildWeasyTypographyCss,
  latexFontOptions,
  resolvePdfTypography,
} from './pdfTypography.js';

describe('PDF typography', () => {
  it('encodes portable Windows font URLs including spaces and URL delimiters', () => {
    const css = buildWeasyTypographyCss(resolvePdfTypography(undefined), 'C:\\Doku portabile #1\\fonts');
    expect(css).toContain('file:///C:/Doku%20portabile%20%231/fonts/Inter.ttf');
  });

  it('normalizes typography to one selected font for every output surface', () => {
    const typography = resolvePdfTypography({
      profile: 'professional',
      uiFontFamily: 'Lora',
      pdfFontFamily: 'Source Serif 4',
      monospaceFontFamily: 'JetBrains Mono',
      accessibilityFontFamily: 'OpenDyslexic',
      accessibilityMode: true,
    });

    expect(typography).toEqual(
      expect.objectContaining({
        uiFontFamily: 'Lora',
        pdfFontFamily: 'Lora',
        // Code keeps a monospace: the embedded JetBrains Mono (D-19).
        monospaceFontFamily: 'JetBrains Mono',
        accessibilityFontFamily: 'Lora',
        accessibilityMode: false,
      }),
    );
  });

  it('builds LuaLaTeX and Weasy font instructions from the unified font', () => {
    const typography = resolvePdfTypography({
      profile: 'professional',
      uiFontFamily: 'Atkinson Hyperlegible',
      pdfFontFamily: 'Inter',
      monospaceFontFamily: 'Roboto Mono',
      accessibilityFontFamily: 'OpenDyslexic',
      accessibilityMode: false,
    });

    expect(buildLatexFontVariables(typography).slice(0, 6)).toEqual([
      '--variable',
      'mainfont=Atkinson Hyperlegible',
      '--variable',
      'sansfont=Atkinson Hyperlegible',
      '--variable',
      'monofont=JetBrains Mono',
    ]);
    expect(buildLatexFontVariables(typography)).toContain(
      `--variable=mainfontoptions:${latexFontOptions('Atkinson Hyperlegible')}`,
    );

    expect(buildWeasyTypographyCss(typography)).toContain(
      '--print-font-body: "Atkinson Hyperlegible"',
    );
    expect(buildWeasyTypographyCss(typography)).toContain(
      '--print-font-code: "JetBrains Mono"',
    );
  });

  it('keeps a monospace font of the catalogue for code too', () => {
    const typography = resolvePdfTypography({
      profile: 'professional',
      uiFontFamily: 'Roboto Mono',
      pdfFontFamily: 'Roboto Mono',
      monospaceFontFamily: 'JetBrains Mono',
      accessibilityFontFamily: 'Roboto Mono',
      accessibilityMode: false,
    });
    expect(typography.monospaceFontFamily).toBe('Roboto Mono');
  });

  it('uses the true italic file when the family has one, a slanted roman otherwise', () => {
    expect(latexFontOptions('Inter')).toContain('ItalicFont={Inter-Italic.ttf}');
    expect(latexFontOptions('Inter')).not.toContain('FakeSlant');
    expect(latexFontOptions('Manrope')).toContain('ItalicFeatures={FakeSlant=0.25}');
    // Static families have no weight axis: their bold faces are files.
    expect(latexFontOptions('Ubuntu')).toBe(
      'BoldFont={Ubuntu-Bold.ttf},ItalicFont={Ubuntu-Italic.ttf},BoldItalicFont={Ubuntu-BoldItalic.ttf}',
    );

    const withItalic = buildWeasyTypographyCss(resolvePdfTypography(undefined), '/fonts');
    expect(withItalic).toMatch(/Inter-Italic\.ttf"\) format\("truetype"\);\n {2}font-style: italic;/);
    expect(withItalic).not.toContain('skewX');

    const manrope = resolvePdfTypography({ ...DEFAULT_DOKU_TYPOGRAPHY, uiFontFamily: 'Manrope' });
    expect(buildWeasyTypographyCss(manrope)).toContain('transform: skewX(-14deg)');
  });

  it('ships every font file of the catalogue, italics included, for the app and the export', () => {
    const folders = ['../../../ui/src/fonts/', './fonts/'].map((folder) => new URL(folder, import.meta.url));
    const files = DOKU_FONT_CATALOG.flatMap((font) =>
      [font.fileName, font.italicFileName, font.boldFileName, font.boldItalicFileName].filter(
        (file): file is string => Boolean(file),
      ),
    );
    const missing = folders.flatMap((folder) =>
      files.filter((file) => !existsSync(fileURLToPath(new URL(file, folder)))),
    );
    expect(missing).toEqual([]);
    expect(DOKU_FONT_CATALOG.filter((font) => font.italicFileName).length).toBe(37);
  });
});
