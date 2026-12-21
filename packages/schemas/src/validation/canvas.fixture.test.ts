import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readCanvasFile } from './canvas.js';

const FIXTURE = join(__dirname, '../../../../tests/e2e/fixtures/vault-small/canvas/Atlas Board.canvas');

/** A board as Obsidian writes it: tab indentation, its own key order, fields outside the specification. */
const OBSIDIAN = `{
\t"nodes":[
\t\t{"id":"6f0ad84f44ce9c17","type":"text","text":"# Plan\\n\\n- [[Atlas]]","styleAttributes":{},"x":-280,"y":-120,"width":250,"height":60,"color":"4"},
\t\t{"id":"b2f1c3a4d5e6f708","type":"file","file":"projects/Atlas.md","subpath":"#Goals","x":40,"y":-120,"width":400,"height":400},
\t\t{"id":"c1d2e3f4a5b6c7d8","type":"link","url":"https://obsidian.md","x":-280,"y":0,"width":250,"height":120},
\t\t{"id":"d9e8f7a6b5c4d3e2","type":"group","label":"Area","background":"img.png","backgroundStyle":"cover","x":-320,"y":-180,"width":800,"height":500}
\t],
\t"edges":[
\t\t{"id":"0a1b2c3d4e5f6a7b","fromNode":"6f0ad84f44ce9c17","fromSide":"right","toNode":"b2f1c3a4d5e6f708","toSide":"left","toEnd":"arrow","label":"leads to"}
\t],
\t"metadata":{"version":"1.0-1.0","frontmatter":{}}
}`;

describe('canvas files as Obsidian and the test vault write them', () => {
  it('reads the canvas of the test vault and writes back the same board', () => {
    const text = readFileSync(FIXTURE, 'utf-8');
    const file = readCanvasFile(JSON.parse(text));
    expect(file).not.toBeNull();
    expect(file!.nodes.map((node) => node.id)).toEqual(['n1', 'n2', 'n3']);
    expect(JSON.stringify(file, null, 2)).toBe(text.trim());
  });

  it('keeps the key order and every field of an Obsidian board', () => {
    const raw = JSON.parse(OBSIDIAN);
    const file = readCanvasFile(raw);
    expect(JSON.stringify(file)).toBe(JSON.stringify(raw));
    expect(Object.keys(file!.nodes[0]!)).toEqual(['id', 'type', 'text', 'styleAttributes', 'x', 'y', 'width', 'height', 'color']);
  });

  it('fills in missing lists and refuses what is not a canvas', () => {
    expect(readCanvasFile({ metadata: { a: 1 } })).toEqual({ metadata: { a: 1 }, nodes: [], edges: [] });
    expect(readCanvasFile({ nodes: [{ id: 'a', type: 'text' }] })).toBeNull();
    expect(readCanvasFile(null)).toBeNull();
    expect(readCanvasFile([])).toBeNull();
  });
});
