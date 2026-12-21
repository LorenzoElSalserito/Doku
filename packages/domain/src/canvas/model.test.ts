import { describe, expect, it } from 'vitest';
import {
  canvasFilePaths,
  canvasPreset,
  canvasTexts,
  drawingOrder,
  isCanvasHexColor,
  isCanvasPath,
  newCanvasId,
  removeFromCanvas,
  renameCanvasFile,
  serializeCanvas,
  updateNodes,
  type CanvasData,
} from './model';

// As Obsidian 1.x writes a board: tab indentation, a field of a plugin on a node, a key of its own on the file.
const OBSIDIAN = `{
\t"nodes":[
\t\t{"id":"5a1c2b3d4e5f6a7b","type":"group","x":-400,"y":-300,"width":900,"height":620,"label":"Trip","color":"4"},
\t\t{"id":"0f1e2d3c4b5a6978","type":"text","text":"# Plan\\n\\n- [[Rome]] first\\n- then **Naples**","x":-360,"y":-240,"width":340,"height":220,"styleAttributes":{"shape":"pill"}},
\t\t{"id":"1a2b3c4d5e6f7a8b","type":"file","file":"Places/Rome.md","subpath":"#Food","x":60,"y":-240,"width":400,"height":400,"color":"#ff8800"},
\t\t{"id":"9a8b7c6d5e4f3a2b","type":"link","url":"https://example.org/naples","x":-360,"y":20,"width":340,"height":200},
\t\t{"id":"aaaabbbbccccdddd","type":"file","file":"Attachments/map.png","x":600,"y":0,"width":300,"height":200}
\t],
\t"edges":[
\t\t{"id":"e1e1e1e1e1e1e1e1","fromNode":"0f1e2d3c4b5a6978","fromSide":"right","toNode":"1a2b3c4d5e6f7a8b","toSide":"left","label":"then"},
\t\t{"id":"e2e2e2e2e2e2e2e2","fromNode":"9a8b7c6d5e4f3a2b","toNode":"aaaabbbbccccdddd","fromEnd":"arrow","toEnd":"none","color":"2"}
\t],
\t"metadata":{"version":"1.0-1.0","frontmatter":{}}
}`;

function parse(text: string): CanvasData {
  return JSON.parse(text) as CanvasData;
}

describe('JSON Canvas model', () => {
  it('reads a board written by Obsidian and writes back every field, its own ones too', () => {
    const canvas = parse(OBSIDIAN);
    expect(canvas.nodes.map((node) => node.type)).toEqual(['group', 'text', 'file', 'link', 'file']);
    expect(JSON.parse(serializeCanvas(canvas))).toEqual(JSON.parse(OBSIDIAN));
    // A change keeps what Doku does not know about.
    const moved = updateNodes(canvas, new Set(['0f1e2d3c4b5a6978']), (node) => ({ ...node, x: 0 }));
    expect(JSON.parse(serializeCanvas(moved)).nodes[1]).toMatchObject({ x: 0, styleAttributes: { shape: 'pill' } });
  });

  it('writes with tabs, so a file saved by Obsidian and opened unchanged stays the same', () => {
    const text = serializeCanvas(parse(OBSIDIAN));
    expect(serializeCanvas(parse(text))).toBe(text);
    expect(text.split('\n')[1]).toBe('\t"nodes": [');
  });

  it('lists the files and texts a board shows, for its links', () => {
    const canvas = parse(OBSIDIAN);
    expect(canvasFilePaths(canvas)).toEqual(['Places/Rome.md', 'Attachments/map.png']);
    expect(canvasTexts(canvas)).toEqual(['# Plan\n\n- [[Rome]] first\n- then **Naples**']);
  });

  it('follows a renamed note in file nodes only', () => {
    const canvas = parse(OBSIDIAN);
    const renamed = renameCanvasFile(canvas, 'Places/Rome.md', 'Italy/Rome.md');
    expect(canvasFilePaths(renamed)).toEqual(['Italy/Rome.md', 'Attachments/map.png']);
    expect(renameCanvasFile(canvas, 'Other.md', 'X.md')).toBe(canvas);
  });

  it('removes edges with the nodes they join', () => {
    const canvas = parse(OBSIDIAN);
    const left = removeFromCanvas(canvas, new Set(['1a2b3c4d5e6f7a8b']));
    expect(left.nodes).toHaveLength(4);
    expect(left.edges.map((edge) => edge.id)).toEqual(['e2e2e2e2e2e2e2e2']);
    expect(removeFromCanvas(canvas, new Set(['e2e2e2e2e2e2e2e2'])).edges).toHaveLength(1);
  });

  it('draws groups under the other nodes', () => {
    const nodes = parse(OBSIDIAN).nodes;
    expect(drawingOrder([...nodes].reverse()).map((node) => node.type)).toEqual(['group', 'file', 'link', 'file', 'text']);
  });

  it('gives new ids in the shape Obsidian uses, never one already there', () => {
    const values = [0, 0.99, 0.5];
    let call = 0;
    const random = () => values[Math.min(2, Math.floor(call++ / 16))]!;
    const taken = new Set(['0000000000000000']);
    expect(newCanvasId(taken, random)).toBe('ffffffffffffffff');
    expect(newCanvasId(new Set())).toMatch(/^[0-9a-f]{16}$/);
  });

  it('tells preset colors from hex colors', () => {
    expect(canvasPreset('4')).toBe(4);
    expect(canvasPreset('#ff8800')).toBeNull();
    expect(canvasPreset(undefined)).toBeNull();
    expect(isCanvasHexColor('#ff8800')).toBe(true);
    expect(isCanvasHexColor('#f80')).toBe(true);
    expect(isCanvasHexColor('red')).toBe(false);
  });

  it('knows a canvas by its extension', () => {
    expect(isCanvasPath('Boards/Trip.canvas')).toBe(true);
    expect(isCanvasPath('Boards/Trip.CANVAS')).toBe(true);
    expect(isCanvasPath('Trip.canvas.md')).toBe(false);
  });
});
