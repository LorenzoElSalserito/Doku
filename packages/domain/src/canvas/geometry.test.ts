import { describe, expect, it } from 'vitest';
import {
  alignNodes,
  edgeGeometry,
  facingSides,
  fitView,
  groupRect,
  moveNodes,
  movingIds,
  nodesInGroup,
  nodesInRect,
  rectFromPoints,
  resizeRect,
  snap,
  toCanvasPoint,
  zoomAt,
  MAX_ZOOM,
  MIN_NODE_WIDTH,
} from './geometry';
import type { CanvasData, CanvasNode } from './model';

const text = (id: string, x: number, y: number, width = 100, height = 60): CanvasNode => ({
  id,
  type: 'text',
  text: id,
  x,
  y,
  width,
  height,
});

const BOARD: CanvasData = {
  nodes: [
    { id: 'g', type: 'group', label: 'G', x: 0, y: 0, width: 400, height: 300 },
    text('a', 20, 40),
    text('b', 200, 100, 120, 80),
    text('c', 500, 500),
  ],
  edges: [],
};

describe('canvas geometry', () => {
  it('snaps to the grid', () => {
    expect(snap(29)).toBe(20);
    expect(snap(31)).toBe(40);
    expect(snap(-11)).toBe(-20);
    expect(snap(7, 5)).toBe(5);
  });

  it('selects the nodes a box touches, whichever way it was drawn', () => {
    expect(nodesInRect(BOARD.nodes, rectFromPoints({ x: 330, y: 170 }, { x: 100, y: 10 }))).toEqual(['g', 'a', 'b']);
    expect(nodesInRect(BOARD.nodes, rectFromPoints({ x: 450, y: 450 }, { x: 520, y: 520 }))).toEqual(['c']);
    expect(nodesInRect(BOARD.nodes, { x: 1000, y: 1000, width: 5, height: 5 })).toEqual([]);
  });

  it('moves the nodes of a group with it', () => {
    expect(nodesInGroup(BOARD, 'g')).toEqual(['a', 'b']);
    expect(nodesInGroup(BOARD, 'a')).toEqual([]);
    expect([...movingIds(BOARD, new Set(['g']))].sort()).toEqual(['a', 'b', 'g']);
  });

  it('moves a selection, keeping its shape when it snaps', () => {
    const moved = moveNodes(BOARD, new Set(['a', 'b']), 13, 7, 20);
    const at = (id: string) => moved.nodes.find((node) => node.id === id)!;
    // a (20,40) → 33,47 → snapped 40,40: the shift is (20, 0) for both.
    expect([at('a').x, at('a').y]).toEqual([40, 40]);
    expect([at('b').x, at('b').y]).toEqual([220, 100]);
    expect(at('c')).toBe(BOARD.nodes[3]);
    expect(moveNodes(BOARD, new Set(['a']), 4, 4, 20)).toBe(BOARD);
    expect(moveNodes(BOARD, new Set(['a']), 4.4, -2, null).nodes[1]).toMatchObject({ x: 24, y: 38 });
  });

  it('resizes from any handle, never below the smallest size', () => {
    const rect = { x: 0, y: 0, width: 200, height: 100 };
    expect(resizeRect(rect, 'se', 33, 18, 20)).toEqual({ x: 0, y: 0, width: 240, height: 120 });
    expect(resizeRect(rect, 'nw', 50, 50, null)).toEqual({ x: 50, y: 50, width: 150, height: 50 });
    expect(resizeRect(rect, 'w', 500, 0, null).width).toBe(MIN_NODE_WIDTH);
    expect(resizeRect(rect, 'n', 0, 500, null)).toMatchObject({ y: 60, height: 40 });
  });

  it('aligns two or more nodes on an edge or a centre', () => {
    const ids = new Set(['a', 'b']);
    const x = (board: CanvasData) => board.nodes.filter((node) => ids.has(node.id)).map((node) => node.x);
    const y = (board: CanvasData) => board.nodes.filter((node) => ids.has(node.id)).map((node) => node.y);
    expect(x(alignNodes(BOARD, ids, 'left'))).toEqual([20, 20]);
    expect(x(alignNodes(BOARD, ids, 'right'))).toEqual([220, 200]);
    expect(x(alignNodes(BOARD, ids, 'center'))).toEqual([120, 110]);
    expect(y(alignNodes(BOARD, ids, 'top'))).toEqual([40, 40]);
    expect(y(alignNodes(BOARD, ids, 'bottom'))).toEqual([120, 100]);
    expect(y(alignNodes(BOARD, ids, 'middle'))).toEqual([80, 70]);
    expect(alignNodes(BOARD, new Set(['a']), 'left')).toBe(BOARD);
  });

  it('draws a group around nodes with a margin', () => {
    expect(groupRect([text('a', 0, 0), text('b', 200, 100)], 40)).toEqual({ x: -40, y: -40, width: 380, height: 240 });
    expect(groupRect([])).toBeNull();
  });

  it('joins nodes by the sides facing each other', () => {
    const left = { x: 0, y: 0, width: 100, height: 100 };
    expect(facingSides(left, { x: 300, y: 20, width: 100, height: 100 })).toEqual(['right', 'left']);
    expect(facingSides(left, { x: -300, y: 0, width: 100, height: 100 })).toEqual(['left', 'right']);
    expect(facingSides(left, { x: 0, y: 300, width: 100, height: 100 })).toEqual(['bottom', 'top']);
    expect(facingSides(left, { x: 10, y: -300, width: 100, height: 100 })).toEqual(['top', 'bottom']);
  });

  it('draws an edge as a curve from side to side with its label in the middle', () => {
    const edge = edgeGeometry({ x: 0, y: 0, width: 100, height: 100 }, 'right', { x: 300, y: 0, width: 100, height: 100 }, 'left');
    expect(edge.start).toEqual({ x: 100, y: 50 });
    expect(edge.end).toEqual({ x: 300, y: 50 });
    expect(edge.middle).toEqual({ x: 200, y: 50 });
    expect(edge.path).toBe('M 100 50 C 200 50, 200 50, 300 50');
  });

  it('zooms around the pointer and within bounds', () => {
    const view = zoomAt({ x: 0, y: 0, zoom: 1 }, 2, { x: 100, y: 50 });
    expect(view).toEqual({ x: -100, y: -50, zoom: 2 });
    // The canvas point under the pointer stays there.
    expect(toCanvasPoint(view, { x: 100, y: 50 })).toEqual({ x: 100, y: 50 });
    expect(zoomAt({ x: 0, y: 0, zoom: 3 }, 10, { x: 0, y: 0 }).zoom).toBe(MAX_ZOOM);
  });

  it('fits the board in the viewport without zooming in past 1', () => {
    expect(fitView({ x: 0, y: 0, width: 100, height: 100 }, { width: 800, height: 600 })).toEqual({ x: 350, y: 250, zoom: 1 });
    const wide = fitView({ x: 0, y: 0, width: 2000, height: 100 }, { width: 1000, height: 600 }, 0);
    expect(wide.zoom).toBe(0.5);
    expect(wide.x).toBe(0);
    expect(fitView(null, { width: 800, height: 600 })).toEqual({ x: 400, y: 300, zoom: 1 });
  });
});
