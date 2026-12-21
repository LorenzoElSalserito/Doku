import { describe, expect, it } from 'vitest';
import type { CanvasData } from '@doku/domain';
import {
  arrowStep,
  clearSpot,
  commit,
  connectNodes,
  edgeEnds,
  fileNodeAt,
  isImagePath,
  linkNodeAt,
  nearestSide,
  normalizeUrl,
  noteNameFromText,
  parseCanvasContent,
  redo,
  setColor,
  setLabel,
  startHistory,
  textNodeAt,
  textToFile,
  undo,
  wrapInGroup,
} from './canvasInteractions.js';

const zero = () => 0;

const BOARD: CanvasData = {
  nodes: [
    { id: 'a', type: 'text', text: 'A', x: 0, y: 0, width: 100, height: 60, color: '2' },
    { id: 'b', type: 'text', text: 'B', x: 300, y: 0, width: 100, height: 60 },
    { id: 'g', type: 'group', label: 'G', x: -40, y: -40, width: 480, height: 140 },
  ],
  edges: [{ id: 'e', fromNode: 'a', toNode: 'b', label: 'x' }],
};

describe('canvas interactions', () => {
  it('reads a file, an empty file and refuses what is not JSON Canvas', () => {
    expect(parseCanvasContent(JSON.stringify(BOARD))).toEqual({ ok: true, canvas: BOARD });
    expect(parseCanvasContent('  ')).toEqual({ ok: true, canvas: { nodes: [], edges: [] } });
    expect(parseCanvasContent('{ broken')).toEqual({ ok: false });
    expect(parseCanvasContent('{"nodes":[{"id":"a"}]}')).toEqual({ ok: false });
  });

  it('places new nodes centred on the point, on the grid, with new ids', () => {
    expect(textNodeAt(BOARD, { x: 133, y: 77 }, '', zero)).toEqual({
      id: '0000000000000000',
      type: 'text',
      text: '',
      x: 0,
      y: 0,
      width: 260,
      height: 140,
    });
    expect(fileNodeAt(BOARD, { x: 0, y: 0 }, 'Notes/A.md', zero)).toMatchObject({ type: 'file', file: 'Notes/A.md', width: 400, height: 300 });
    expect(fileNodeAt(BOARD, { x: 0, y: 0 }, 'img/map.PNG', zero)).toMatchObject({ width: 400, height: 260 });
    expect(linkNodeAt(BOARD, { x: 0, y: 0 }, 'https://example.org/', zero)).toMatchObject({ type: 'link', url: 'https://example.org/' });
    expect(isImagePath('a/b.webp')).toBe(true);
    expect(isImagePath('a/b.md')).toBe(false);
  });

  it('moves a new card beside the cards in the way, not onto them; groups do not count', () => {
    const free = textNodeAt(BOARD, { x: 1000, y: 1000 }, '', zero);
    expect(clearSpot(BOARD, free)).toBe(free);
    const onA = { ...textNodeAt(BOARD, { x: 50, y: 30 }, '', zero), width: 100, height: 60 };
    const moved = clearSpot(BOARD, onA);
    expect(moved).not.toBe(onA);
    for (const other of BOARD.nodes.filter((node) => node.type !== 'group')) {
      const apart =
        moved.x >= other.x + other.width + 60 || moved.x + moved.width + 60 <= other.x || moved.y >= other.y + other.height + 60 || moved.y + moved.height + 60 <= other.y;
      expect(apart).toBe(true);
    }
    // Nothing free within the rings searched: left where it was.
    expect(clearSpot(BOARD, onA, 0)).toBe(onA);
  });

  it('takes web addresses with or without a scheme, http(s) only', () => {
    expect(normalizeUrl(' example.org/page ')).toBe('https://example.org/page');
    expect(normalizeUrl('http://example.org')).toBe('http://example.org/');
    expect(normalizeUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeUrl('file:///etc/passwd')).toBeNull();
    expect(normalizeUrl('two words')).toBeNull();
    expect(normalizeUrl('')).toBeNull();
  });

  it('groups a selection under a new group drawn first', () => {
    const result = wrapInGroup(BOARD, new Set(['a', 'b']), 'Pair', zero)!;
    expect(result.canvas.nodes[0]).toEqual({ id: result.id, type: 'group', label: 'Pair', x: -40, y: -40, width: 480, height: 140 });
    expect(result.canvas.nodes).toHaveLength(4);
    expect(wrapInGroup(BOARD, new Set(), 'x')).toBeNull();
    expect(wrapInGroup(BOARD, new Set(['a']), undefined, zero)!.canvas.nodes[0]).not.toHaveProperty('label');
  });

  it('connects two different nodes once, from the side dragged to the side nearest the drop', () => {
    expect(nearestSide({ x: 0, y: 0, width: 100, height: 60 }, { x: 98, y: 30 })).toBe('right');
    expect(nearestSide({ x: 0, y: 0, width: 100, height: 60 }, { x: 50, y: 2 })).toBe('top');
    const joined = connectNodes(BOARD, 'b', 'left', 'a', 'right', zero);
    expect(joined.edges.at(-1)).toEqual({ id: '0000000000000000', fromNode: 'b', fromSide: 'left', toNode: 'a', toSide: 'right' });
    expect(connectNodes(joined, 'b', 'left', 'a', 'right')).toBe(joined);
    expect(connectNodes(BOARD, 'a', 'top', 'a', 'left')).toBe(BOARD);
  });

  it('finds where an edge leaves and arrives, facing sides when the file says nothing', () => {
    const byId = new Map(BOARD.nodes.map((node) => [node.id, node]));
    expect(edgeEnds(byId, BOARD.edges[0]!)).toMatchObject({ fromSide: 'right', toSide: 'left' });
    expect(edgeEnds(byId, { id: 'x', fromNode: 'a', toNode: 'missing' })).toBeNull();
  });

  it('colours nodes and an edge, and takes the colour off', () => {
    const coloured = setColor(BOARD, new Set(['b']), 'e', '6');
    expect(coloured.nodes[1]).toMatchObject({ color: '6' });
    expect(coloured.edges[0]).toMatchObject({ color: '6' });
    const plain = setColor(BOARD, new Set(['a']), null, undefined);
    expect(plain.nodes[0]).not.toHaveProperty('color');
    expect(plain.nodes[1]).toBe(BOARD.nodes[1]);
  });

  it('writes card text, group names and edge labels; empty names and labels go away', () => {
    expect(setLabel(BOARD, 'a', 'New').nodes[0]).toMatchObject({ text: 'New' });
    expect(setLabel(BOARD, 'a', 'A')).toBe(BOARD);
    expect(setLabel(BOARD, 'g', '  ').nodes[2]).not.toHaveProperty('label');
    expect(setLabel(BOARD, 'g', ' Team ').nodes[2]).toMatchObject({ label: 'Team' });
    expect(setLabel(BOARD, 'e', '').edges[0]).not.toHaveProperty('label');
    expect(setLabel(BOARD, 'e', 'y').edges[0]).toMatchObject({ label: 'y' });
    expect(setLabel(BOARD, 'nothing', 'y')).toBe(BOARD);
  });

  it('turns a text card into a file card in the same place', () => {
    const turned = textToFile(BOARD, 'a', 'Notes/A.md');
    expect(turned.nodes[0]).toEqual({ id: 'a', type: 'file', file: 'Notes/A.md', x: 0, y: 0, width: 100, height: 60, color: '2' });
    expect(textToFile(BOARD, 'g', 'x.md').nodes[2]).toBe(BOARD.nodes[2]);
  });

  it('names a note after the first line of a card', () => {
    expect(noteNameFromText('\n# Plan for **May**\nmore')).toBe('Plan for May');
    expect(noteNameFromText('- See [[Rome|the city]]: a/b?')).toBe('See the city a b');
    expect(noteNameFromText('   ')).toBe('');
  });

  it('moves by a grid cell, or one pixel with Alt', () => {
    expect(arrowStep('ArrowLeft', false)).toEqual({ x: -20, y: 0 });
    expect(arrowStep('ArrowDown', true)).toEqual({ x: 0, y: 1 });
    expect(arrowStep('a', false)).toBeNull();
  });

  it('undoes and redoes every committed change', () => {
    const second = setLabel(BOARD, 'a', 'two');
    const third = setLabel(second, 'a', 'three');
    let history = commit(commit(startHistory(BOARD), second), third);
    expect(commit(history, history.present)).toBe(history);
    history = undo(history);
    expect(history.present).toBe(second);
    history = undo(undo(history));
    expect(history.present).toBe(BOARD);
    expect(undo(history)).toBe(history);
    history = redo(history);
    expect(history.present).toBe(second);
    history = commit(history, third);
    expect(history.future).toEqual([]);
    expect(redo(history)).toBe(history);
  });
});
