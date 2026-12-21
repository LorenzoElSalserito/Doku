/**
 * JSON Canvas 1.0 (https://jsoncanvas.org), the open format Obsidian uses for `.canvas` files.
 * Doku reads and writes only the standard types. Fields it does not know (on the file, a node or
 * an edge) are kept as they are: every change copies the object it edits.
 */

export type CanvasSide = 'top' | 'right' | 'bottom' | 'left';
export type CanvasEnd = 'none' | 'arrow';
export const CANVAS_SIDES: readonly CanvasSide[] = ['top', 'right', 'bottom', 'left'];

/** A preset (`"1"` red … `"6"` purple) or a hex color such as `#ff8800`. */
export type CanvasColor = string;
export const CANVAS_PRESET_COLORS = ['1', '2', '3', '4', '5', '6'] as const;

interface CanvasNodeBase {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: CanvasColor;
}

export interface CanvasTextNode extends CanvasNodeBase {
  type: 'text';
  text: string;
}

export interface CanvasFileNode extends CanvasNodeBase {
  type: 'file';
  /** Vault-relative path of a note, an image or any other file. */
  file: string;
  /** A heading or block inside the file, starting with `#`. */
  subpath?: string;
}

export interface CanvasLinkNode extends CanvasNodeBase {
  type: 'link';
  url: string;
}

export interface CanvasGroupNode extends CanvasNodeBase {
  type: 'group';
  label?: string;
  background?: string;
  backgroundStyle?: 'cover' | 'ratio' | 'repeat';
}

export type CanvasNode = CanvasTextNode | CanvasFileNode | CanvasLinkNode | CanvasGroupNode;

export interface CanvasEdge {
  id: string;
  fromNode: string;
  fromSide?: CanvasSide;
  /** Defaults to `none`. */
  fromEnd?: CanvasEnd;
  toNode: string;
  toSide?: CanvasSide;
  /** Defaults to `arrow`. */
  toEnd?: CanvasEnd;
  color?: CanvasColor;
  label?: string;
}

export interface CanvasData {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

export const EMPTY_CANVAS: CanvasData = { nodes: [], edges: [] };

export const CANVAS_EXTENSION = '.canvas';

export function isCanvasPath(path: string): boolean {
  return path.toLowerCase().endsWith(CANVAS_EXTENSION);
}

/** Written as Obsidian writes it (tab indentation), so a file opened and saved unchanged stays byte-identical. */
export function serializeCanvas(canvas: CanvasData): string {
  return JSON.stringify(canvas, null, '\t');
}

/** A 16-digit hex id, the shape Obsidian gives its nodes and edges, not already in `taken`. */
export function newCanvasId(taken: ReadonlySet<string>, random: () => number = Math.random): string {
  for (;;) {
    let id = '';
    for (let i = 0; i < 16; i += 1) id += Math.floor(random() * 16).toString(16);
    if (!taken.has(id)) return id;
  }
}

export function canvasIds(canvas: CanvasData): Set<string> {
  return new Set([...canvas.nodes.map((node) => node.id), ...canvas.edges.map((edge) => edge.id)]);
}

/** Paths of the files the canvas shows, once each, in order: they count as links from the canvas. */
export function canvasFilePaths(canvas: CanvasData): string[] {
  const paths = new Set<string>();
  for (const node of canvas.nodes) if (node.type === 'file' && node.file.trim()) paths.add(node.file);
  return [...paths];
}

/** Text of every text node, in order: links written there count too. */
export function canvasTexts(canvas: CanvasData): string[] {
  return canvas.nodes.flatMap((node) => (node.type === 'text' ? [node.text] : []));
}

/** `1`–`6` for a preset, `null` for a hex color or none. */
export function canvasPreset(color: CanvasColor | undefined): number | null {
  if (!color) return null;
  const index = (CANVAS_PRESET_COLORS as readonly string[]).indexOf(color);
  return index === -1 ? null : index + 1;
}

const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isCanvasHexColor(color: CanvasColor | undefined): color is string {
  return color !== undefined && HEX_COLOR_RE.test(color);
}

/** Replaces the listed nodes with `change(node)`; the rest are kept as they are. */
export function updateNodes(
  canvas: CanvasData,
  ids: ReadonlySet<string>,
  change: (node: CanvasNode) => CanvasNode,
): CanvasData {
  return { ...canvas, nodes: canvas.nodes.map((node) => (ids.has(node.id) ? change(node) : node)) };
}

/** Removes nodes and edges by id; an edge goes with either of its nodes. */
export function removeFromCanvas(canvas: CanvasData, ids: ReadonlySet<string>): CanvasData {
  return {
    ...canvas,
    nodes: canvas.nodes.filter((node) => !ids.has(node.id)),
    edges: canvas.edges.filter(
      (edge) => !ids.has(edge.id) && !ids.has(edge.fromNode) && !ids.has(edge.toNode),
    ),
  };
}

/**
 * Groups first, so they are drawn under the nodes they hold (as in Obsidian); within each kind the
 * file order is kept.
 */
export function drawingOrder(nodes: readonly CanvasNode[]): CanvasNode[] {
  return [...nodes.filter((node) => node.type === 'group'), ...nodes.filter((node) => node.type !== 'group')];
}

/** Moves the file paths of file nodes after a note was renamed or moved. */
export function renameCanvasFile(canvas: CanvasData, from: string, to: string): CanvasData {
  if (!canvas.nodes.some((node) => node.type === 'file' && node.file === from)) return canvas;
  return {
    ...canvas,
    nodes: canvas.nodes.map((node) => (node.type === 'file' && node.file === from ? { ...node, file: to } : node)),
  };
}
