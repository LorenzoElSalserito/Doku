/**
 * Owns: WCAG contrast math and the CSS variables of a custom theme.
 * Exposes: `contrastRatio`, `ensureContrast`, `customThemeVariables`,
 *   `customThemeAdjustments`.
 * Does not: touch the DOM. `ThemeProvider` applies the returned variables.
 *
 * A custom theme is whatever the user picks, so readable variants are derived
 * from it: text >= 4.5:1, focus ring and control borders >= 3:1 against every
 * surface (WCAG 1.4.3, 1.4.11, 2.4.13). The user's colours are kept when they
 * already pass; otherwise only their lightness moves.
 */
import type { CustomTheme } from './ThemeProvider.js';

type Rgb = readonly [number, number, number];

const WHITE = '#ffffff';
const INK = '#1a1816';

function toRgb(hex: string): Rgb | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const value = Number.parseInt(match[1]!, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;
}

function luminance([r, g, b]: Rgb): number {
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** WCAG 2 contrast ratio between two `#rrggbb` colours (1 when unparseable). */
export function contrastRatio(a: string, b: string): number {
  const ra = toRgb(a);
  const rb = toRgb(b);
  if (!ra || !rb) return 1;
  const [high, low] = [luminance(ra), luminance(rb)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === rn
      ? (gn - bn) / d + (gn < bn ? 6 : 0)
      : max === gn
        ? (bn - rn) / d + 2
        : (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t: number) => {
    const u = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  return [channel(h + 1 / 3) * 255, channel(h) * 255, channel(h - 1 / 3) * 255];
}

/**
 * Returns `color` itself when it reaches `ratio` against every background,
 * else the same hue moved darker (`toward: 'dark'`) or lighter until it does.
 */
export function ensureContrast(
  color: string,
  backgrounds: readonly string[],
  ratio: number,
  toward: 'dark' | 'light',
): string {
  const passes = (candidate: string) =>
    backgrounds.every((background) => contrastRatio(candidate, background) >= ratio);
  if (passes(color)) return color;
  const rgb = toRgb(color);
  if (!rgb) return color;
  const [h, s, l] = rgbToHsl(rgb);
  const step = toward === 'dark' ? -0.01 : 0.01;
  for (let next = l + step; next >= 0 && next <= 1; next += step) {
    const candidate = toHex(hslToRgb(h, s, next));
    if (passes(candidate)) return candidate;
  }
  return toward === 'dark' ? '#000000' : WHITE;
}

/** Every colour variable a custom theme sets on `:root`. */
export const CUSTOM_THEME_VARIABLE_NAMES = [
  '--color-base',
  '--color-surface',
  '--color-elevated',
  '--color-accent',
  '--color-accent-soft',
  '--color-accent-strong',
  '--color-accent-fill',
  '--color-accent-fill-hover',
  '--color-text-primary',
  '--color-text-secondary',
  '--color-text-muted',
  '--color-text-on-accent',
  '--color-border',
  '--color-border-strong',
  '--color-focus-ring',
  '--color-doc-line',
  '--color-doc-table-head',
  '--color-doc-quote',
  '--color-doc-code',
  '--color-doc-inline-code',
] as const;

/**
 * `surface` tinted with `share` of `tint`, less of it when the texts would no
 * longer read on the result (primary 7:1, secondary 4.5:1): a dark soft accent
 * on a light theme gives a faint tint, never an unreadable table header.
 */
function readableTint(tint: string, surface: string, share: number, primary: string, secondary: string): string {
  const from = toRgb(tint);
  const to = toRgb(surface);
  if (!from || !to) return surface;
  for (let amount = share; amount > 0; amount -= 0.05) {
    const mixed = toHex([0, 1, 2].map((i) => from[i]! * amount + to[i]! * (1 - amount)) as unknown as Rgb);
    if (contrastRatio(primary, mixed) >= 7 && contrastRatio(secondary, mixed) >= 4.5) return mixed;
  }
  return surface;
}

export function customThemeVariables(
  theme: CustomTheme,
): Record<(typeof CUSTOM_THEME_VARIABLE_NAMES)[number], string> {
  const surfaces = [theme.base, theme.surface, theme.elevated];
  // Text and lines must move away from the backgrounds: darker on light themes.
  const away = theme.mode === 'light' ? 'dark' : 'light';
  const textPrimary = ensureContrast(theme.textPrimary, surfaces, 7, away);
  const textSecondary = ensureContrast(theme.textSecondary, surfaces, 4.5, away);
  const accentStrong = ensureContrast(theme.accent, surfaces, 4.5, away);

  // Text on the accent fill: white or ink, whichever reads better; then the
  // fill itself moves until that text reaches 4.5:1.
  const onAccent =
    contrastRatio(WHITE, theme.accent) >= contrastRatio(INK, theme.accent) ? WHITE : INK;
  const fillToward = onAccent === WHITE ? 'dark' : 'light';
  const fill = ensureContrast(theme.accent, [onAccent], 4.5, fillToward);
  const fillHover = ensureContrast(
    fill,
    [onAccent],
    Math.min(contrastRatio(fill, onAccent) + 1.2, 12),
    fillToward,
  );
  const tint = (color: string, share: number) =>
    readableTint(color, theme.surface, share, textPrimary, textSecondary);

  return {
    '--color-base': theme.base,
    '--color-surface': theme.surface,
    '--color-elevated': theme.elevated,
    '--color-accent': theme.accent,
    '--color-accent-soft': theme.accentSoft,
    '--color-accent-strong': accentStrong,
    '--color-accent-fill': fill,
    '--color-accent-fill-hover': fillHover,
    '--color-text-primary': textPrimary,
    '--color-text-secondary': textSecondary,
    '--color-text-muted': textSecondary,
    '--color-text-on-accent': onAccent,
    '--color-border': theme.border,
    '--color-border-strong': ensureContrast(theme.border, surfaces, 3, away),
    '--color-focus-ring': ensureContrast(theme.focusRing, surfaces, 3, away),
    '--color-doc-line': ensureContrast(theme.border, surfaces, 1.5, away),
    '--color-doc-table-head': tint(theme.accentSoft, 0.54),
    '--color-doc-quote': tint(theme.accentSoft, 0.4),
    '--color-doc-code': tint(textPrimary, 0.04),
    '--color-doc-inline-code': tint(theme.accentSoft, 1),
  };
}

/** A colour the user picked that Doku moves to stay readable. */
export interface ThemeAdjustment {
  /** The colour actually used. */
  value: string;
  /** Its lowest contrast against the backgrounds it sits on. */
  ratio: number;
}

/**
 * Which picked colours `customThemeVariables` changes, and to what, so the
 * dialog can say so next to each field instead of adjusting silently.
 */
export function customThemeAdjustments(
  theme: CustomTheme,
): Partial<
  Record<'textPrimary' | 'textSecondary' | 'accent' | 'border' | 'focusRing', ThemeAdjustment>
> {
  const surfaces = [theme.base, theme.surface, theme.elevated];
  const variables = customThemeVariables(theme);
  const used = {
    textPrimary: variables['--color-text-primary'],
    textSecondary: variables['--color-text-secondary'],
    accent: variables['--color-accent-strong'],
    border: variables['--color-border-strong'],
    focusRing: variables['--color-focus-ring'],
  } as const;
  const result: ReturnType<typeof customThemeAdjustments> = {};
  for (const field of Object.keys(used) as Array<keyof typeof used>) {
    const value = used[field];
    if (value.toLowerCase() === theme[field].toLowerCase()) continue;
    result[field] = {
      value,
      ratio: Math.min(...surfaces.map((surface) => contrastRatio(value, surface))),
    };
  }
  return result;
}
