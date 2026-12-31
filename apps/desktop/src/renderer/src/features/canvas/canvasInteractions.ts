import {
  canvasIds,
  facingSides,
  groupRect,
  intersects,
  newCanvasId,
  rectOf,
  snap,
  CANVAS_GRID,
  type CanvasColor,
  type CanvasData,
  type CanvasEdge,
  type CanvasNode,
  type CanvasSide,
  type Point,
  type Rect,
} from '@doku/domain';
import { readCanvasFile } from '@doku/schemas';

/** Sizes of new nodes, as Obsidian gives them. */
const NODE_SIZES = {
  text: { width: 260, height: 140 },
  file: { width: 400, height: 300 },
  image: { width: 400, height: 260 },
  link: { width: 400, height: 140 },
} as const;

type ParsedCanvas = { ok: true; canvas: CanvasData } | { ok: false };

/** The canvas in a file's text; an empty file is an empty canvas. */
export function parseCanvasContent(text: string): ParsedCanvas {
  if (!text.trim()) return { ok: true, canvas: { nodes: [], edges: [] } };
  try {
    const canvas = readCanvasFile(JSON.parse(text));
    return canvas ? { ok: true, canvas: canvas as unknown as CanvasData } : { ok: false };
  } catch {
    return { ok: false };
  }
}

/** A node of `size` centred on `at`, its corner on the grid. */
function placed(at: Point, size: { width: number; height: number }) {
  return { x: snap(at.x - size.width / 2), y: snap(at.y - size.height / 2), ...size };
}

/**
 * `node` moved to the nearest free place around where it is (rings of two
 * grid cells, three cells apart from the others), so a card added from the
 * toolbar never lands on another; groups do not count. Left where it is when
 * nothing is free nearby.
 */
export function clearSpot<T extends CanvasNode>(canvas: CanvasData, node: T, rings = 12): T {
  // Room for the connection handles of both cards between them.
  const gap = CANVAS_GRID * 3;
  const others = canvas.nodes.filter((other) => other.type !== 'group' && other.id !== node.id).map(rectOf);
  const free = (x: number, y: number) =>
    !others.some((rect) =>
      intersects(rect, { x: x - gap, y: y - gap, width: node.width + gap * 2, height: node.height + gap * 2 }),
    );
  if (free(node.x, node.y)) return node;
  const step = CANVAS_GRID * 2;
  for (let ring = 1; ring <= rings; ring += 1) {
    const spots: Point[] = [];
    for (let i = -ring; i <= ring; i += 1) {
      spots.push({ x: ring, y: i }, { x: -ring, y: i });
      if (i > -ring && i < ring) spots.push({ x: i, y: ring }, { x: i, y: -ring });
    }
    spots.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y) || b.x - a.x || b.y - a.y);
    for (const spot of spots) {
      const x = node.x + spot.x * step;
      const y = node.y + spot.y * step;
      if (free(x, y)) return { ...node, x, y };
    }
  }
  return node;
}

export function addNode(canvas: CanvasData, node: CanvasNode): CanvasData {
  return { ...canvas, nodes: [...canvas.nodes, node] };
}

export function textNodeAt(canvas: CanvasData, at: Point, text = '', random?: () => number): CanvasNode {
  return { id: newCanvasId(canvasIds(canvas), random), type: 'text', text, ...placed(at, NODE_SIZES.text) };
}

const IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;

export function isImagePath(path: string): boolean {
  return IMAGE_EXTENSION.test(path);
}

export function fileNodeAt(canvas: CanvasData, at: Point, file: string, random?: () => number): CanvasNode {
  const size = isImagePath(file) ? NODE_SIZES.image : NODE_SIZES.file;
  return { id: newCanvasId(canvasIds(canvas), random), type: 'file', file, ...placed(at, size) };
}

export function linkNodeAt(canvas: CanvasData, at: Point, url: string, random?: () => number): CanvasNode {
  return { id: newCanvasId(canvasIds(canvas), random), type: 'link', url, ...placed(at, NODE_SIZES.link) };
}

/** A file node's path stays in the vault: no absolute path, drive, or `..` step (a crafted file must not reach outside). */
export function insideVault(file: string): boolean {
  let path = file;
  try {
    path = decodeURIComponent(file);
  } catch {
    return false;
  }
  // A scheme (`file:`, `C:`), a root or a `..` step, written plainly or percent-encoded.
  return path !== '' && !/^([a-zA-Z][a-zA-Z0-9+.-]*:|[\\/])/.test(path) && !path.split(/[\\/]/).includes('..');
}

/** The host of a link node's address, or the address as written when it does not parse. */
export function linkHost(url: string): string {
  try {
    return new URL(url).host || url;
  } catch {
    return url;
  }
}

/** A web address as typed: `example.org` becomes `https://example.org`; anything but http(s) is refused. */
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Wraps the nodes in a new group, added first so it is drawn under them. Returns the canvas and the
 * group's id; nothing for an empty selection.
 */
export function wrapInGroup(
  canvas: CanvasData,
  ids: ReadonlySet<string>,
  label: string | undefined,
  random?: () => number,
): { canvas: CanvasData; id: string } | null {
  const area = groupRect(canvas.nodes.filter((node) => ids.has(node.id)));
  if (!area) return null;
  const id = newCanvasId(canvasIds(canvas), random);
  const group: CanvasNode = { id, type: 'group', ...(label ? { label } : {}), ...area };
  return { canvas: { ...canvas, nodes: [group, ...canvas.nodes] }, id };
}

/** The side of `rect` nearest to `point` (where a connection is dropped). */
export function nearestSide(rect: Rect, point: Point): CanvasSide {
  const distances: [CanvasSide, number][] = [
    ['top', Math.abs(point.y - rect.y)],
    ['bottom', Math.abs(point.y - (rect.y + rect.height))],
    ['left', Math.abs(point.x - rect.x)],
    ['right', Math.abs(point.x - (rect.x + rect.width))],
  ];
  return distances.reduce((best, item) => (item[1] < best[1] ? item : best))[0];
}

/** Adds an edge between two different nodes; the same connection twice is not added. */
export function connectNodes(
  canvas: CanvasData,
  from: string,
  fromSide: CanvasSide,
  to: string,
  toSide: CanvasSide,
  random?: () => number,
): CanvasData {
  if (from === to) return canvas;
  const twin = canvas.edges.some(
    (edge) => edge.fromNode === from && edge.toNode === to && edge.fromSide === fromSide && edge.toSide === toSide,
  );
  if (twin) return canvas;
  const edge: CanvasEdge = { id: newCanvasId(canvasIds(canvas), random), fromNode: from, fromSide, toNode: to, toSide };
  return { ...canvas, edges: [...canvas.edges, edge] };
}

/** Where an edge leaves and arrives; sides missing from the file face each other. Null when a node is missing. */
export function edgeEnds(
  nodes: ReadonlyMap<string, CanvasNode>,
  edge: CanvasEdge,
): { from: Rect; to: Rect; fromSide: CanvasSide; toSide: CanvasSide } | null {
  const fromNode = nodes.get(edge.fromNode);
  const toNode = nodes.get(edge.toNode);
  if (!fromNode || !toNode) return null;
  const from = rectOf(fromNode);
  const to = rectOf(toNode);
  const [autoFrom, autoTo] = facingSides(from, to);
  return { from, to, fromSide: edge.fromSide ?? autoFrom, toSide: edge.toSide ?? autoTo };
}

function withColor<T extends { color?: CanvasColor }>(item: T, color: CanvasColor | undefined): T {
  if (color) return { ...item, color };
  if (item.color === undefined) return item;
  const { color: _removed, ...rest } = item;
  return rest as T;
}

/** Colours the nodes and the edge given; `undefined` takes the colour off. */
export function setColor(
  canvas: CanvasData,
  nodeIds: ReadonlySet<string>,
  edgeId: string | null,
  color: CanvasColor | undefined,
): CanvasData {
  return {
    ...canvas,
    nodes: canvas.nodes.map((node) => (nodeIds.has(node.id) ? withColor(node, color) : node)),
    edges: canvas.edges.map((edge) => (edge.id === edgeId ? withColor(edge, color) : edge)),
  };
}

/** Text of a text node, name of a group or label of an edge; an empty name or label is taken off. */
export function setLabel(canvas: CanvasData, id: string, value: string): CanvasData {
  const node = canvas.nodes.find((item) => item.id === id);
  if (node?.type === 'text') {
    return node.text === value ? canvas : { ...canvas, nodes: canvas.nodes.map((item) => (item === node ? { ...node, text: value } : item)) };
  }
  if (node?.type === 'group') {
    const label = value.trim();
    if ((node.label ?? '') === label) return canvas;
    const { label: _old, ...rest } = node;
    const next = label ? { ...rest, label } : rest;
    return { ...canvas, nodes: canvas.nodes.map((item) => (item === node ? (next as CanvasNode) : item)) };
  }
  const edge = canvas.edges.find((item) => item.id === id);
  if (edge) {
    const label = value.trim();
    if ((edge.label ?? '') === label) return canvas;
    const { label: _old, ...rest } = edge;
    return { ...canvas, edges: canvas.edges.map((item) => (item === edge ? (label ? { ...rest, label } : rest) : item)) };
  }
  return canvas;
}

/** What `setLabel` sets, `''` when there is none; null when the card or connection is not there. */
export function labelOf(canvas: CanvasData, id: string): string | null {
  const node = canvas.nodes.find((item) => item.id === id);
  if (node) return node.type === 'text' ? node.text : node.type === 'group' ? (node.label ?? '') : '';
  const edge = canvas.edges.find((item) => item.id === id);
  return edge ? (edge.label ?? '') : null;
}

/**
 * `theirs`, a version written elsewhere, with the text being typed here in `id`. A card or connection
 * they no longer have comes back from `mine` (a connection with its two cards), so no word is lost.
 */
export function keepTyped(theirs: CanvasData, mine: CanvasData, id: string, value: string): CanvasData {
  if (labelOf(theirs, id) !== null) return setLabel(theirs, id, value);
  const edge = mine.edges.find((item) => item.id === id);
  const wanted = new Set(edge ? [edge.fromNode, edge.toNode] : [id]);
  const back = mine.nodes.filter((node) => wanted.has(node.id) && !theirs.nodes.some((item) => item.id === node.id));
  return setLabel({ ...theirs, nodes: [...theirs.nodes, ...back], edges: edge ? [...theirs.edges, edge] : theirs.edges }, id, value);
}

/** A text node turned into a file node showing `file`, in the same place. */
export function textToFile(canvas: CanvasData, id: string, file: string): CanvasData {
  return {
    ...canvas,
    nodes: canvas.nodes.map((node) => {
      if (node.id !== id || node.type !== 'text') return node;
      const { text: _text, type: _type, ...rest } = node;
      return { ...rest, type: 'file', file } as CanvasNode;
    }),
  };
}

/** A note name from the first line of a card: Markdown marks and characters files cannot hold are left out. */
export function noteNameFromText(text: string): string {
  const first = text.split('\n').find((line) => line.trim()) ?? '';
  return first
    .replace(/^\s*(?:#{1,6}\s+|[-*+]\s+|\d+[.)]\s+|>\s*)/, '')
    .replace(/\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g, (_all, target: string, alias?: string) => alias ?? target)
    .replace(/[*_`~]/g, '')
    .replace(/[\\/:*?"<>|#^[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
    .trim();
}

/** Steps of the arrow keys: one grid cell, or one pixel with Alt. */
export function arrowStep(key: string, fine: boolean): Point | null {
  const step = fine ? 1 : CANVAS_GRID;
  switch (key) {
    case 'ArrowLeft':
      return { x: -step, y: 0 };
    case 'ArrowRight':
      return { x: step, y: 0 };
    case 'ArrowUp':
      return { x: 0, y: -step };
    case 'ArrowDown':
      return { x: 0, y: step };
    default:
      return null;
  }
}

/** Undo history of a canvas: every committed change is one step. */
export interface CanvasHistory {
  past: CanvasData[];
  present: CanvasData;
  future: CanvasData[];
}

const HISTORY_LIMIT = 200;

export function startHistory(canvas: CanvasData): CanvasHistory {
  return { past: [], present: canvas, future: [] };
}

export function commit(history: CanvasHistory, next: CanvasData): CanvasHistory {
  if (next === history.present) return history;
  return { past: [...history.past, history.present].slice(-HISTORY_LIMIT), present: next, future: [] };
}

export function undo(history: CanvasHistory): CanvasHistory {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] };
}

export function redo(history: CanvasHistory): CanvasHistory {
  const next = history.future[0];
  if (!next) return history;
  return { past: [...history.past, history.present], present: next, future: history.future.slice(1) };
}
