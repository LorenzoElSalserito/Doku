// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../theme/accessibleTheme.js';

/**
 * The canvas preset colours stand out at 3:1 on every surface of both themes (WCAG 1.4.11), and
 * text keeps 4.5:1 on a card tinted with them (8% of the colour over the surface, as the canvas draws it).
 */
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf-8');

function themeTokens(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries(
    [...block.matchAll(/--(color-[\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1]!, m[2]!]),
  );
}

function mix(color: string, base: string, amount: number): string {
  const channel = (hex: string, index: number) => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
  return `#${[0, 1, 2]
    .map((index) => Math.round(channel(color, index) * amount + channel(base, index) * (1 - amount)))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}

const SURFACES = ['color-base', 'color-surface', 'color-elevated'];
const CANVAS = Array.from({ length: 6 }, (_, index) => `color-canvas-${index + 1}`);

describe.each([
  ['light', "[data-theme='light']"],
  ['dark', "[data-theme='dark']"],
])('%s theme canvas colours', (_name, selector) => {
  const t = themeTokens(selector);

  it.each(CANVAS)('%s stands out at 3:1 on every surface', (token) => {
    expect(t[token], token).toBeDefined();
    for (const surface of SURFACES) {
      expect(contrastRatio(t[token]!, t[surface]!), `${token} on ${surface}`).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(CANVAS)('text stays readable on a card tinted with %s', (token) => {
    const tinted = mix(t[token]!, t['color-surface']!, 0.08);
    expect(contrastRatio(t['color-text-primary']!, tinted)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t['color-text-secondary']!, tinted)).toBeGreaterThanOrEqual(4.5);
  });

  it('has six different colours', () => {
    expect(new Set(CANVAS.map((token) => t[token])).size).toBe(6);
  });
});
