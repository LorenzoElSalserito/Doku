import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  customThemeAdjustments,
  customThemeVariables,
  ensureContrast,
} from './accessibleTheme.js';
import type { CustomTheme } from './ThemeProvider.js';

const LIGHT: CustomTheme = {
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

const DARK: CustomTheme = {
  mode: 'dark',
  base: '#121214',
  surface: '#1A1A1E',
  elevated: '#242428',
  accent: '#7C5CFF',
  accentSoft: '#2A2440',
  textPrimary: '#E8E6E2',
  textSecondary: '#6F6A66',
  border: '#2E2E34',
  focusRing: '#3A3550',
};

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1);
    expect(contrastRatio('#00a3ee', '#ffffff')).toBeCloseTo(2.81, 2);
  });

  it('treats unparseable colours as no contrast', () => {
    expect(contrastRatio('red', '#ffffff')).toBe(1);
  });
});

describe('ensureContrast', () => {
  it('keeps a colour that already passes', () => {
    expect(ensureContrast('#1a1816', ['#ffffff'], 4.5, 'dark')).toBe('#1a1816');
  });

  it('moves only the lightness until the ratio is reached', () => {
    const fixed = ensureContrast('#00a3ee', ['#ffffff', '#f6f3ee'], 4.5, 'dark');
    expect(contrastRatio(fixed, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(fixed, '#f6f3ee')).toBeGreaterThanOrEqual(4.5);
    expect(fixed).not.toBe('#00a3ee');
  });
});

describe('customThemeVariables', () => {
  for (const theme of [LIGHT, DARK]) {
    it(`derives readable variables for a ${theme.mode} custom theme`, () => {
      const vars = customThemeVariables(theme);
      for (const surface of [theme.base, theme.surface, theme.elevated]) {
        expect(contrastRatio(vars['--color-text-primary'], surface)).toBeGreaterThanOrEqual(7);
        expect(contrastRatio(vars['--color-text-secondary'], surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(vars['--color-text-muted'], surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(vars['--color-accent-strong'], surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(vars['--color-focus-ring'], surface)).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(vars['--color-border-strong'], surface)).toBeGreaterThanOrEqual(3);
      }
      expect(
        contrastRatio(vars['--color-text-on-accent'], vars['--color-accent-fill']),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(vars['--color-text-on-accent'], vars['--color-accent-fill-hover']),
      ).toBeGreaterThanOrEqual(4.5);
      // The brand accent itself is kept for decoration.
      expect(vars['--color-accent']).toBe(theme.accent);
    });
  }
});

describe('customThemeAdjustments', () => {
  it('reports only the colours that were moved, with their reached contrast', () => {
    const readable: CustomTheme = {
      ...LIGHT,
      textPrimary: '#000000',
      textSecondary: '#3a3a3a',
      accent: '#004466',
      border: '#6f6f6f',
      focusRing: '#004466',
    };
    expect(customThemeAdjustments(readable)).toEqual({});

    const faint: CustomTheme = { ...readable, textSecondary: '#c8c8c8' };
    const adjustments = customThemeAdjustments(faint);
    expect(Object.keys(adjustments)).toEqual(['textSecondary']);
    expect(adjustments.textSecondary!.value).not.toBe('#c8c8c8');
    expect(adjustments.textSecondary!.ratio).toBeGreaterThanOrEqual(4.5);
  });
});
