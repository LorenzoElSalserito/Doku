// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, customThemeVariables } from './accessibleTheme.js';
import { DOCUMENT_PAGES, contentColorVariables, contentPalette } from './contentColors.js';
import type { CustomTheme } from './ThemeProvider.js';

const css = readFileSync(new URL('../tokens/tokens.css', import.meta.url), 'utf-8');

/** The `#rrggbb` tokens of a built-in theme. */
function themeTokens(mode: 'light' | 'dark'): Record<string, string> {
  const start = css.indexOf(`[data-theme='${mode}']`);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...block.matchAll(/--(color-[\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1]!, m[2]!]));
}

const MID_TONES = ['#808080', '#767676', '#c04040', '#2f7d4f', '#ffd23f', '#1a1816', '#ffffff', '#00a3ee'];

describe.each(['light', 'dark'] as const)('document tokens of the %s theme', (mode) => {
  const t = themeTokens(mode);

  it('table text and formulas read at 7:1 on the page and on every tinted block', () => {
    for (const fill of ['color-doc-paper', 'color-surface', 'color-doc-table-head', 'color-doc-quote', 'color-doc-code']) {
      expect(t[fill], fill).toBeTruthy();
      expect(contrastRatio(t['color-text-primary']!, t[fill]!), `primary on ${fill}`).toBeGreaterThanOrEqual(7);
    }
  });

  it('running text and links read at 4.5:1 on every tinted block', () => {
    for (const fill of ['color-doc-paper', 'color-doc-quote', 'color-doc-code', 'color-doc-inline-code']) {
      expect(contrastRatio(t['color-text-secondary']!, t[fill]!), `secondary on ${fill}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const fill of ['color-doc-paper', 'color-doc-quote', 'color-doc-table-head']) {
      expect(contrastRatio(t['color-accent-strong']!, t[fill]!), `link on ${fill}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('the page known to the colour picker is the page of the tokens', () => {
    for (const fill of ['color-doc-paper', 'color-doc-quote', 'color-doc-table-head']) {
      expect(DOCUMENT_PAGES[mode].backgrounds, fill).toContain(t[fill]);
    }
  });
});

describe('contentPalette', () => {
  it('is empty while nothing is picked', () => {
    expect(contentPalette({ link: null, heading: null, code: null, quote: null }, DOCUMENT_PAGES.light)).toEqual({});
  });

  it.each(['light', 'dark'] as const)('keeps picked text colours readable on the %s page', (mode) => {
    const page = DOCUMENT_PAGES[mode];
    for (const color of MID_TONES) {
      const palette = contentPalette({ tableText: color, math: color, link: color, heading: color }, page);
      for (const background of page.backgrounds) {
        for (const [name, used] of Object.entries(palette)) {
          const floor = name === 'heading' ? 3 : 4.5;
          expect(contrastRatio(used, background), `${name} ${color} on ${background}`).toBeGreaterThanOrEqual(floor);
        }
      }
    }
  });

  it('keeps a colour that already reads well exactly as picked', () => {
    expect(contentPalette({ math: '#7A1F5C', tableText: '#0B3D2E' }, DOCUMENT_PAGES.light)).toEqual({
      math: '#7A1F5C',
      tableText: '#0B3D2E',
    });
    // Pure red is 4:1 on white: enough for a heading, not for a link inside the text.
    expect(contentPalette({ heading: '#FF0000', link: '#FF0000' }, DOCUMENT_PAGES.light)).toEqual({ heading: '#FF0000', link: '#e00000' });
  });

  it('puts a readable ink on any picked background', () => {
    for (const color of MID_TONES) {
      const palette = contentPalette({ tableHeader: color, code: color, quote: color }, DOCUMENT_PAGES.dark);
      expect(palette.tableHead).toBe(color);
      for (const [fill, ink] of [
        [palette.tableHead, palette.tableHeadInk],
        [palette.code, palette.codeInk],
        [palette.quote, palette.quoteInk],
      ]) {
        expect(contrastRatio(ink!, fill!), `ink on ${fill}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('has a readable ink for every grey', () => {
    for (let level = 0; level < 256; level += 1) {
      const fill = `#${level.toString(16).padStart(2, '0').repeat(3)}`;
      const { quoteInk } = contentPalette({ quote: fill }, DOCUMENT_PAGES.light);
      expect(contrastRatio(quoteInk!, fill), fill).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('a heading picked for the light page stays visible on the dark one', () => {
    const { heading } = contentPalette({ heading: '#1A1816' }, DOCUMENT_PAGES.dark);
    expect(contrastRatio(heading!, DOCUMENT_PAGES.dark.backgrounds[0]!)).toBeGreaterThanOrEqual(3);
  });
});

describe('contentColorVariables', () => {
  it('names one variable per colour and leaves the others out', () => {
    expect(contentColorVariables({ link: '#FF0000', tableHead: '#102030', tableHeadInk: '#ffffff', math: '#7A1F5C' })).toEqual({
      '--content-color-link': '#FF0000',
      '--content-color-table-head-bg': '#102030',
      '--content-color-table-head-ink': '#ffffff',
      '--content-color-math': '#7A1F5C',
    });
  });
});

describe('document fills of a custom theme', () => {
  const theme: CustomTheme = {
    mode: 'light',
    base: '#F6F3EE',
    surface: '#FDFBF7',
    elevated: '#FFFFFF',
    accent: '#00A3EE',
    accentSoft: '#EEF8FF',
    textPrimary: '#1A1816',
    textSecondary: '#6B6560',
    border: '#E5E0D8',
    focusRing: '#66CBF5',
  };

  it.each(['#EEF8FF', '#103050', '#808080'])('table header and quote stay readable with the soft accent %s', (accentSoft) => {
    const vars = customThemeVariables({ ...theme, accentSoft });
    for (const fill of ['--color-doc-table-head', '--color-doc-quote', '--color-doc-inline-code', '--color-doc-code'] as const) {
      expect(contrastRatio(vars['--color-text-primary'], vars[fill]), `primary on ${fill}`).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(vars['--color-text-secondary'], vars[fill]), `secondary on ${fill}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
