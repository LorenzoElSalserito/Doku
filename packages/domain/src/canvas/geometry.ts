import type { CanvasData, CanvasNode, CanvasSide } from './model';

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Pan and zoom of the canvas view: a canvas point p is drawn at p × zoom + (x, y). */
export interface CanvasView {
  x: number;
  y: number;
  zoom: number;
}

export const CANVAS_GRID = 20;
export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 4;
export const MIN_NODE_WIDTH = 60;
export const MIN_NODE_HEIGHT = 40;

export function snap(value: number, grid: number = CANVAS_GRID): number {
  return Math.round(value / grid) * grid;
}

export function rectOf(node: Pick<CanvasNode, 'x' | 'y' | 'width' | 'height'>): Rect {
  return { x: node.x, y: node.y, width: node.width, height: node.height };
}

/** The smallest rectangle holding every rectangle, or null for none. */
export function unionRect(rects: readonly Rect[]): Rect | null {
  if (rects.length === 0) return null;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const rect of rects) {
    left = Math.min(left, rect.x);
    top = Math.min(top, rect.y);
    right = Math.max(right, rect.x + rect.width);
    bottom = Math.max(bottom, rect.y + rect.height);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** A rectangle from two corners in any order (the drag of a selection box). */
export function rectFromPoints(a: Point, b: Point): Rect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}

export function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

export function contains(outer: Rect, inner: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

/** Ids of the nodes a selection box touches. */
export function nodesInRect(nodes: readonly CanvasNode[], box: Rect): string[] {
  return nodes.filter((node) => intersects(rectOf(node), box)).map((node) => node.id);
}

/** Nodes lying wholly inside a group: they move with it. */
export function nodesInGroup(canvas: CanvasData, groupId: string): string[] {
  const group = canvas.nodes.find((node) => node.id === groupId);
  if (!group || group.type !== 'group') return [];
  const area = rectOf(group);
  return canvas.nodes.filter((node) => node.id !== groupId && contains(area, rectOf(node))).map((node) => node.id);
}

/** The selection plus whatever its groups hold, as a move takes them. */
export function movingIds(canvas: CanvasData, selected: ReadonlySet<string>): Set<string> {
  const ids = new Set(selected);
  for (const id of selected) for (const inner of nodesInGroup(canvas, id)) ids.add(inner);
  return ids;
}

/**
 * Moves nodes by (dx, dy). With a grid the top-left corner of the first node lands on it and the
 * others keep their distance from it, so a selection never loses its shape.
 */
export function moveNodes(
  canvas: CanvasData,
  ids: ReadonlySet<string>,
  dx: number,
  dy: number,
  grid: number | null = null,
): CanvasData {
  const lead = canvas.nodes.find((node) => ids.has(node.id));
  if (!lead) return canvas;
  const sx = grid ? snap(lead.x + dx, grid) - lead.x : dx;
  const sy = grid ? snap(lead.y + dy, grid) - lead.y : dy;
  if (sx === 0 && sy === 0) return canvas;
  return {
    ...canvas,
    nodes: canvas.nodes.map((node) =>
      ids.has(node.id) ? { ...node, x: Math.round(node.x + sx), y: Math.round(node.y + sy) } : node,
    ),
  };
}

export type ResizeHandle = 'n' | 'e' | 's' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/** The rectangle after dragging a resize handle by (dx, dy); edges move to the grid when given. */
export function resizeRect(
  rect: Rect,
  handle: ResizeHandle,
  dx: number,
  dy: number,
  grid: number | null = null,
): Rect {
  const fit = (value: number) => (grid ? snap(value, grid) : Math.round(value));
  let left = rect.x;
  let top = rect.y;
  let right = rect.x + rect.width;
  let bottom = rect.y + rect.height;
  if (handle.includes('w')) left = Math.min(fit(left + dx), right - MIN_NODE_WIDTH);
  if (handle.includes('e')) right = Math.max(fit(right + dx), left + MIN_NODE_WIDTH);
  if (handle.includes('n')) top = Math.min(fit(top + dy), bottom - MIN_NODE_HEIGHT);
  if (handle.includes('s')) bottom = Math.max(fit(bottom + dy), top + MIN_NODE_HEIGHT);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

/** Lines the nodes up on one edge or centre of the box around them. */
export function alignNodes(canvas: CanvasData, ids: ReadonlySet<string>, mode: AlignMode): CanvasData {
  const chosen = canvas.nodes.filter((node) => ids.has(node.id));
  const box = unionRect(chosen.map(rectOf));
  if (!box || chosen.length < 2) return canvas;
  const place = (node: CanvasNode): CanvasNode => {
    switch (mode) {
      case 'left':
        return { ...node, x: box.x };
      case 'center':
        return { ...node, x: Math.round(box.x + (box.width - node.width) / 2) };
      case 'right':
        return { ...node, x: box.x + box.width - node.width };
      case 'top':
        return { ...node, y: box.y };
      case 'middle':
        return { ...node, y: Math.round(box.y + (box.height - node.height) / 2) };
      case 'bottom':
        return { ...node, y: box.y + box.height - node.height };
    }
  };
  return { ...canvas, nodes: canvas.nodes.map((node) => (ids.has(node.id) ? place(node) : node)) };
}

/** A group drawn around the given nodes, `padding` away from them on every side. */
export function groupRect(nodes: readonly CanvasNode[], padding = CANVAS_GRID * 2): Rect | null {
  const box = unionRect(nodes.map(rectOf));
  if (!box) return null;
  return {
    x: box.x - padding,
    y: box.y - padding,
    width: box.width + padding * 2,
    height: box.height + padding * 2,
  };
}

export function sidePoint(rect: Rect, side: CanvasSide): Point {
  switch (side) {
    case 'top':
      return { x: rect.x + rect.width / 2, y: rect.y };
    case 'bottom':
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height };
    case 'left':
      return { x: rect.x, y: rect.y + rect.height / 2 };
    case 'right':
      return { x: rect.x + rect.width, y: rect.y + rect.height / 2 };
  }
}

/** The sides an edge leaves from and arrives at when the file does not say: those facing each other. */
export function facingSides(from: Rect, to: Rect): [CanvasSide, CanvasSide] {
  const dx = to.x + to.width / 2 - (from.x + from.width / 2);
  const dy = to.y + to.height / 2 - (from.y + from.height / 2);
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? ['right', 'left'] : ['left', 'right'];
  return dy >= 0 ? ['bottom', 'top'] : ['top', 'bottom'];
}

/** Unit vector pointing out of a rectangle through each side. */
export const SIDE_NORMALS: Readonly<Record<CanvasSide, Point>> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

export interface EdgeGeometry {
  start: Point;
  end: Point;
  /** SVG path data: a cubic curve leaving and entering square to the sides. */
  path: string;
  /** Middle of the curve, where the label sits. */
  middle: Point;
}

export function edgeGeometry(from: Rect, fromSide: CanvasSide, to: Rect, toSide: CanvasSide): EdgeGeometry {
  const start = sidePoint(from, fromSide);
  const end = sidePoint(to, toSide);
  const reach = Math.max(40, Math.min(160, Math.hypot(end.x - start.x, end.y - start.y) / 2));
  const c1 = { x: start.x + SIDE_NORMALS[fromSide].x * reach, y: start.y + SIDE_NORMALS[fromSide].y * reach };
  const c2 = { x: end.x + SIDE_NORMALS[toSide].x * reach, y: end.y + SIDE_NORMALS[toSide].y * reach };
  const middle = {
    x: 0.125 * start.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * end.x,
    y: 0.125 * start.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * end.y,
  };
  const n = (value: number) => Math.round(value * 10) / 10;
  return {
    start,
    end,
    middle,
    path: `M ${n(start.x)} ${n(start.y)} C ${n(c1.x)} ${n(c1.y)}, ${n(c2.x)} ${n(c2.y)}, ${n(end.x)} ${n(end.y)}`,
  };
}

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** Zooms by `factor` keeping the screen point `at` over the same canvas point. */
export function zoomAt(view: CanvasView, factor: number, at: Point): CanvasView {
  const zoom = clampZoom(view.zoom * factor);
  const scale = zoom / view.zoom;
  return { zoom, x: at.x - (at.x - view.x) * scale, y: at.y - (at.y - view.y) * scale };
}

export function toCanvasPoint(view: CanvasView, screen: Point): Point {
  return { x: (screen.x - view.x) / view.zoom, y: (screen.y - view.y) / view.zoom };
}

/** The view that shows `content` whole and centred in a viewport, never zoomed in past 1. */
export function fitView(content: Rect | null, viewport: { width: number; height: number }, margin = 48): CanvasView {
  if (!content || content.width <= 0 || content.height <= 0) {
    return { x: viewport.width / 2, y: viewport.height / 2, zoom: 1 };
  }
  const zoom = clampZoom(
    Math.min(
      1,
      (viewport.width - margin * 2) / content.width,
      (viewport.height - margin * 2) / content.height,
    ),
  );
  return {
    zoom,
    x: viewport.width / 2 - (content.x + content.width / 2) * zoom,
    y: viewport.height / 2 - (content.y + content.height / 2) * zoom,
  };
}
