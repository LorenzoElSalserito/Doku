// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../theme/accessibleTheme.js';

/**
 * Guards WCAG AA for the built-in themes: every text token >= 4.5:1 on every
 * surface, focus ring and form-control borders >= 3:1, text on the accent
 * fill >= 4.5:1. A token change that breaks a ratio fails here.
 */
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf-8');

function themeTokens(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries(
    [...block.matchAll(/--(color-[\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1]!, m[2]!]),
  );
}

/** `rgba(r, g, b, a)` token of the theme block, composited over `background`. */
function composite(selector: string, token: string, background: string): string {
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf('}', start));
  const m = new RegExp(`--${token}:\\s*rgba\\((\\d+),\\s*(\\d+),\\s*(\\d+),\\s*([\\d.]+)\\)`).exec(block);
  if (!m) throw new Error(`${token} is not an rgba() token in ${selector}`);
  const alpha = Number(m[4]);
  const bg = [1, 3, 5].map((i) => Number.parseInt(background.slice(i, i + 2), 16));
  return `#${[1, 2, 3]
    .map((i, k) => Math.round(Number(m[i]) * alpha + bg[k]! * (1 - alpha)).toString(16).padStart(2, '0'))
    .join('')}`;
}

const SURFACES = ['color-base', 'color-surface', 'color-elevated', 'color-accent-surface'];
const TEXT = [
  'color-text-primary',
  'color-text-secondary',
  'color-text-muted',
  'color-accent-strong',
  'color-danger',
  'color-warning',
  'color-success',
];

describe.each([
  ['light', "[data-theme='light']"],
  ['dark', "[data-theme='dark']"],
])('%s theme tokens', (_name, selector) => {
  const t = themeTokens(selector);

  it.each(TEXT)('%s reads at 4.5:1 on every surface', (token) => {
    for (const surface of SURFACES) {
      expect(contrastRatio(t[token]!, t[surface]!), `${token} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['color-focus-ring', 'color-border-strong', 'color-accent-fill'])(
    '%s stands out at 3:1 on every surface',
    (token) => {
      for (const surface of SURFACES) {
        expect(contrastRatio(t[token]!, t[surface]!), `${token} on ${surface}`).toBeGreaterThanOrEqual(3);
      }
    },
  );

  it('secondary text reads at 4.5:1 on the neutral hover and pressed fills', () => {
    for (const fill of ['color-fill-hover', 'color-fill-pressed']) {
      for (const surface of ['color-surface', 'color-elevated']) {
        const over = composite(selector, fill, t[surface]!);
        expect(contrastRatio(t['color-text-secondary']!, over), `${fill} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('text on the danger button reads at 4.5:1', () => {
    expect(contrastRatio(t['color-text-on-danger']!, t['color-danger']!)).toBeGreaterThanOrEqual(4.5);
  });

  it('text on the accent fill reads at 4.5:1, also on hover', () => {
    expect(contrastRatio(t['color-text-on-accent']!, t['color-accent-fill']!)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t['color-text-on-accent']!, t['color-accent-fill-hover']!)).toBeGreaterThanOrEqual(4.5);
  });
});
