import { describe, expect, it } from 'vitest';
import { CanvasFileSchema } from './canvas.js';

describe('CanvasFileSchema', () => {
  it('reads an empty board saved as {}', () => {
    expect(CanvasFileSchema.parse({})).toEqual({ nodes: [], edges: [] });
  });

  it('keeps fields outside the specification', () => {
    const file = {
      nodes: [{ id: 'a', type: 'text', text: 'Hi', x: 0, y: 0, width: 10, height: 10, styleAttributes: { shape: 'pill' } }],
      edges: [{ id: 'e', fromNode: 'a', toNode: 'a', plugin: true }],
      metadata: { version: '1.0-1.0' },
    };
    expect(CanvasFileSchema.parse(file)).toEqual(file);
  });

  it('accepts the four node types and edges with sides, ends, colors and labels', () => {
    const file = {
      nodes: [
        { id: 't', type: 'text', text: '', x: -1.5, y: 0, width: 1, height: 1, color: '1' },
        { id: 'f', type: 'file', file: 'A.md', subpath: '#H', x: 0, y: 0, width: 1, height: 1 },
        { id: 'l', type: 'link', url: 'https://example.org', x: 0, y: 0, width: 1, height: 1 },
        { id: 'g', type: 'group', label: 'G', background: 'bg.png', backgroundStyle: 'cover', x: 0, y: 0, width: 1, height: 1 },
      ],
      edges: [{ id: 'e', fromNode: 't', fromSide: 'top', fromEnd: 'arrow', toNode: 'f', toSide: 'left', toEnd: 'none', color: '#123456', label: 'x' }],
    };
    expect(CanvasFileSchema.safeParse(file).success).toBe(true);
  });

  it('refuses what is not JSON Canvas', () => {
    const node = { id: 'a', x: 0, y: 0, width: 1, height: 1 };
    expect(CanvasFileSchema.safeParse({ nodes: [{ ...node, type: 'sticker' }] }).success).toBe(false);
    expect(CanvasFileSchema.safeParse({ nodes: [{ ...node, type: 'text' }] }).success).toBe(false);
    expect(CanvasFileSchema.safeParse({ nodes: [{ ...node, type: 'text', text: '', x: 'left' }] }).success).toBe(false);
    expect(CanvasFileSchema.safeParse({ nodes: [{ ...node, type: 'text', text: '', width: -1 }] }).success).toBe(false);
    expect(CanvasFileSchema.safeParse({ edges: [{ id: 'e', fromNode: 'a', toNode: 'b', fromSide: 'middle' }] }).success).toBe(false);
    expect(CanvasFileSchema.safeParse({ nodes: 'none' }).success).toBe(false);
    expect(CanvasFileSchema.safeParse([]).success).toBe(false);
  });
});
