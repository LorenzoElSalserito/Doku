// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { CanvasData } from '@doku/domain';
import { arrowHead, canvasSvg, plainLines, resolveCanvasColor, wrapLines, type CanvasTheme } from './canvasSvg.js';

const THEME: CanvasTheme = {
  surface: '#f7f5f2',
  card: '#ffffff',
  border: '#8a8580',
  text: '#1a1816',
  muted: '#5c5752',
  edge: '#5c5752',
  font: 'Inter',
  presets: ['#ac4536', '#b3541e', '#8a6a00', '#2f7d4f', '#1f7f86', '#8a4fb3'],
};

const BOARD: CanvasData = {
  nodes: [
    { id: 'g', type: 'group', label: 'Trip <2027>', x: -40, y: -80, width: 760, height: 300, color: '4' },
    { id: 'a', type: 'text', text: '# Plan\n- see [[Rome|the city]] & **eat**', x: 0, y: 0, width: 260, height: 140 },
    { id: 'b', type: 'file', file: 'Places/Rome.md', x: 400, y: 0, width: 300, height: 140, color: '#ff8800' },
    { id: 'c', type: 'link', url: 'https://example.org/x', x: 0, y: 300, width: 260, height: 100 },
  ],
  edges: [
    { id: 'e', fromNode: 'a', fromSide: 'right', toNode: 'b', toSide: 'left', label: 'then', fromEnd: 'arrow' },
    { id: 'f', fromNode: 'a', toNode: 'gone' },
  ],
};

describe('canvas as SVG', () => {
  it('draws groups, edges and cards in the theme, every text escaped', () => {
    const svg = canvasSvg(BOARD, THEME);
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
    expect(svg).toContain('Trip &lt;2027&gt;');
    expect(svg).toContain('see the city &amp; eat');
    expect(svg).toContain('>Rome<');
    expect(svg).toContain('example.org');
    expect(svg).toContain('>then<');
    expect(svg).toContain('#2f7d4f');
    expect(svg).toContain('#ff8800');
    // Two arrow heads on the edge with both ends, none for an edge to a missing node.
    expect(svg.match(/<polygon/g)).toHaveLength(2);
    expect(svg.indexOf('Trip &lt;2027&gt;')).toBeLessThan(svg.indexOf('see the city'));
  });

  it('leaves room above for group names and a margin around', () => {
    const svg = canvasSvg(BOARD, THEME);
    // Width 760 + 2 × 40; height from the group name (y −108) to the link card's bottom (400), plus margins.
    expect(svg).toMatch(/width="840" height="588"/);
  });

  it('draws an empty board as a small blank image', () => {
    expect(canvasSvg({ nodes: [], edges: [] }, THEME)).toMatch(/width="80" height="80"/);
  });

  it('turns Markdown into plain lines and wraps them', () => {
    expect(plainLines('## Title\n- [ ] task\n> quote with `code` and {{cloze word}}')).toEqual(['Title', '☐ task', 'quote with code and word']);
    expect(plainLines('MARK_CARD and snake_case, 2 * 3, _soft_ *it* __b__ ~~x~~ ==y==')).toEqual(['MARK_CARD and snake_case, 2 * 3, soft it b x y']);
    expect(wrapLines(['one two three four five six'], 80, 10, 5)).toEqual(['one two three', 'four five six']);
    expect(wrapLines(['a b c d e f g h i j k l m n o p'], 30, 10, 2)).toHaveLength(2);
    expect(wrapLines(['a b c d e f g h i j k l m n o p'], 30, 10, 2)[1]).toMatch(/…$/);
  });

  it('resolves preset and hex colours', () => {
    expect(resolveCanvasColor('1', THEME.presets)).toBe('#ac4536');
    expect(resolveCanvasColor('#abc', THEME.presets)).toBe('#abc');
    expect(resolveCanvasColor('red', THEME.presets)).toBeNull();
    expect(resolveCanvasColor(undefined, THEME.presets)).toBeNull();
  });

  it('points arrow heads into the node', () => {
    expect(arrowHead({ x: 100, y: 50 }, 'left', 10)).toBe('100,50 90,44.5 90,55.5');
  });
});
