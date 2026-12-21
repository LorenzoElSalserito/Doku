// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../theme/accessibleTheme.js';

/** The graph colours (folders or tags) stand out at 3:1 on every surface of both themes (WCAG 1.4.11). */
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf-8');

function themeTokens(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries(
    [...block.matchAll(/--(color-[\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1]!, m[2]!]),
  );
}

const SURFACES = ['color-base', 'color-surface', 'color-elevated', 'color-accent-surface'];
const GRAPH = Array.from({ length: 8 }, (_, index) => `color-graph-${index + 1}`);

describe.each([
  ['light', "[data-theme='light']"],
  ['dark', "[data-theme='dark']"],
])('%s theme graph colours', (_name, selector) => {
  const t = themeTokens(selector);

  it.each(GRAPH)('%s stands out at 3:1 on every surface', (token) => {
    expect(t[token], token).toBeDefined();
    for (const surface of SURFACES) {
      expect(contrastRatio(t[token]!, t[surface]!), `${token} on ${surface}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('has eight different colours', () => {
    expect(new Set(GRAPH.map((token) => t[token])).size).toBe(8);
  });
});
