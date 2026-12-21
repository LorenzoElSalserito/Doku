import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent } from 'react';
import type { Core, ElementDefinition, StylesheetJson } from 'cytoscape';
import type { GraphModel, GraphNode } from '@doku/domain';
import type { GraphTheme, NodeLook } from './graphTheme.js';
import type { GraphPositions } from './runLayout.js';

export interface GraphCanvasHandle {
  /** The whole graph as a base64 PNG (no data-URL prefix), at twice the screen size. */
  png: () => string | null;
  fit: () => void;
  zoomBy: (factor: number) => void;
}

export interface GraphCanvasProps {
  model: GraphModel;
  positions: GraphPositions;
  looks: Map<string, NodeLook>;
  theme: GraphTheme;
  /** Nodes found by the search; the others fade. Empty: nothing is searched. */
  matches: ReadonlySet<string>;
  /** The note the graph is about (local graph), drawn with a ring. */
  centerId?: string | null;
  /** Accessible name of the drawing. */
  label: string;
  /** Hover card: counts of a note. */
  describe: (node: GraphNode) => string;
  onOpenNote: (path: string) => void;
  onOpenTag?: (tag: string) => void;
  /** Smaller labels and no hover card (the right panel). */
  compact?: boolean;
}

const PAN_STEP = 60;
const PAN_BY_KEY: Partial<Record<string, { x: number; y: number }>> = {
  ArrowLeft: { x: PAN_STEP, y: 0 },
  ArrowRight: { x: -PAN_STEP, y: 0 },
  ArrowUp: { x: 0, y: PAN_STEP },
  ArrowDown: { x: 0, y: -PAN_STEP },
};
const PADDING = 32;
/** Fitting a few notes never blows them up past this zoom. */
const MAX_FIT_ZOOM = 1.25;
/** Beyond this many nodes, panning and zooming draw a cached picture (smooth on big vaults). */
const BIG_GRAPH = 1500;
/** Elements a big graph adds to the drawing at a time. */
const ADD_CHUNK = 1500;

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function styles(theme: GraphTheme, compact: boolean): StylesheetJson {
  return [
    {
      selector: 'node',
      style: {
        'background-color': 'data(color)',
        width: 'data(size)',
        height: 'data(size)',
        label: 'data(label)',
        color: theme.label,
        'font-family': `${theme.font}, sans-serif`,
        'font-size': compact ? 9 : 11,
        'min-zoomed-font-size': compact ? 6 : 8,
        'text-valign': 'bottom',
        'text-margin-y': 3,
        'text-wrap': 'ellipsis',
        'text-max-width': '140px',
        'text-outline-color': theme.surface,
        'text-outline-width': 2,
      },
    },
    { selector: 'node[kind = "tag"]', style: { shape: 'diamond' } },
    {
      selector: 'edge',
      style: { 'line-color': theme.edge, width: 1, opacity: 0.55, 'curve-style': 'haystack', 'haystack-radius': 0 },
    },
    { selector: 'edge[kind = "tag"]', style: { 'curve-style': 'straight', 'line-style': 'dashed' } },
    { selector: '.dim', style: { opacity: 0.18 } },
    { selector: 'node.match', style: { 'border-width': 3, 'border-color': theme.match, 'z-index': 10 } },
    { selector: 'node.center', style: { 'border-width': 3, 'border-color': theme.center, 'z-index': 11 } },
    { selector: 'node.hover', style: { 'border-width': 2, 'border-color': theme.center } },
  ];
}

/** What `styles` depends on, to tell whether the stylesheet must change. */
const styleKey = (theme: GraphTheme, compact: boolean): string => JSON.stringify([theme, compact]);

/**
 * The zoom and pan that show every node, centred on the nodes themselves
 * (labels aside, so a lone note sits in the middle), never closer than
 * `MAX_FIT_ZOOM`. The box comes from the layout's positions and the nodes'
 * sizes: asking Cytoscape for it styles every element first.
 */
function framing(
  cy: Core,
  model: GraphModel,
  positions: GraphPositions,
  looks: Map<string, NodeLook>,
): { zoom: number; pan: { x: number; y: number } } {
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  model.nodes.forEach((node, index) => {
    const radius = looks.get(node.id)?.radius ?? 0;
    const x = positions[2 * index]!;
    const y = positions[2 * index + 1]!;
    x1 = Math.min(x1, x - radius);
    x2 = Math.max(x2, x + radius);
    y1 = Math.min(y1, y - radius);
    y2 = Math.max(y2, y + radius);
  });
  if (!Number.isFinite(x1)) x1 = x2 = y1 = y2 = 0;
  const width = Math.max(1, cy.width() - 2 * PADDING);
  const height = Math.max(1, cy.height() - 2 * PADDING);
  const fit = Math.min(width / Math.max(x2 - x1, 1), height / Math.max(y2 - y1, 1));
  const zoom = Math.max(cy.minZoom(), Math.min(MAX_FIT_ZOOM, fit));
  const centerX = (x1 + x2) / 2;
  const centerY = (y1 + y2) / 2;
  return { zoom, pan: { x: cy.width() / 2 - centerX * zoom, y: cy.height() / 2 - centerY * zoom } };
}

/** Longest side of an exported PNG: big vaults stay well inside Chromium's canvas limits. */
const MAX_PNG_SIDE = 8192;

/** Twice the drawing's size, less when that would exceed `MAX_PNG_SIDE` (Cytoscape also multiplies by the pixel ratio). */
function exportScale(cy: Core): number {
  const box = cy.elements().boundingBox({});
  const ratio = window.devicePixelRatio || 1;
  return Math.min(2, MAX_PNG_SIDE / (Math.max(box.w, 1) * ratio), MAX_PNG_SIDE / (Math.max(box.h, 1) * ratio));
}

function elements(model: GraphModel, positions: GraphPositions, looks: Map<string, NodeLook>): ElementDefinition[] {
  const nodes: ElementDefinition[] = model.nodes.map((node, index) => {
    const look = looks.get(node.id)!;
    return {
      group: 'nodes',
      data: { id: node.id, label: node.label, kind: node.kind, color: look.color, size: look.radius * 2 },
      position: { x: positions[2 * index]!, y: positions[2 * index + 1]! },
    };
  });
  const edges: ElementDefinition[] = model.edges.map((edge, index) => ({
    group: 'edges',
    data: { id: `e${index}`, source: edge.source, target: edge.target, kind: edge.kind },
  }));
  return [...nodes, ...edges];
}

/**
 * The drawing of a graph (PRD V2.13), with Cytoscape (already in the app for
 * diagrams): pan, zoom, hover card, click to open. Positions come from the
 * layout; nothing moves on its own, and fitting the view is animated only
 * without `prefers-reduced-motion`.
 */
export const GraphCanvas = forwardRef<GraphCanvasHandle, GraphCanvasProps>(function GraphCanvas(
  { model, positions, looks, theme, matches, centerId = null, label, describe, onOpenNote, onOpenTag, compact = false },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const [hover, setHover] = useState<{ node: GraphNode; x: number; y: number } | null>(null);
  /** Bumped when a drawing is ready: Cytoscape loads asynchronously. */
  const [drawn, setDrawn] = useState(0);
  /** True until every element of the graph shown is in the drawing. */
  const [busy, setBusy] = useState(true);
  const live = useRef({ model, positions, looks, onOpenNote, onOpenTag, compact });
  live.current = { model, positions, looks, onOpenNote, onOpenTag, compact };
  /** What the drawing shows already: the effects below change only what differs (15,000 elements restyle slowly). */
  const shown = useRef<{ looks: Map<string, NodeLook> | null; style: string; marked: boolean }>({ looks: null, style: '', marked: false });

  // One Cytoscape instance per graph shown: a new model or layout redraws it.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    let instance: Core | null = null;
    setBusy(true);
    void import('cytoscape').then(async ({ default: cytoscape }) => {
      if (cancelled) return;
      const big = model.nodes.length > BIG_GRAPH;
      const all = elements(model, positions, looks);
      instance = cytoscape({
        container,
        elements: big ? all.slice(0, ADD_CHUNK) : all,
        style: styles(theme, compact),
        layout: { name: 'preset', fit: false },
        minZoom: 0.02,
        maxZoom: 4,
        boxSelectionEnabled: false,
        autoungrabify: true,
        autounselectify: true,
        textureOnViewport: big,
        hideEdgesOnViewport: big,
      });
      cyRef.current = instance;
      shown.current = { looks, style: styleKey(theme, compact), marked: false };
      instance.viewport(framing(instance, model, positions, looks));
      instance.on('tap', 'node', (event) => {
        const id = event.target.id() as string;
        const node = live.current.model.nodes.find((item) => item.id === id);
        if (node?.path) live.current.onOpenNote(node.path);
        else if (node?.kind === 'tag' && node.tag) live.current.onOpenTag?.(node.tag);
      });
      instance.on('mouseover', 'node', (event) => {
        const id = event.target.id() as string;
        event.target.addClass('hover');
        container.style.cursor = 'pointer';
        const node = live.current.model.nodes.find((item) => item.id === id);
        if (node && !live.current.compact) {
          const point = event.target.renderedPosition();
          setHover({ node, x: point.x, y: point.y });
        }
      });
      instance.on('mouseout', 'node', (event) => {
        event.target.removeClass('hover');
        container.style.cursor = '';
        setHover(null);
      });
      instance.on('viewport', () => setHover(null));
      // A big graph comes in a slice at a time, each in its own task: the window keeps answering.
      for (let start = ADD_CHUNK; big && start < all.length; start += ADD_CHUNK) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (cancelled) return;
        instance.add(all.slice(start, start + ADD_CHUNK));
      }
      setDrawn((count) => count + 1);
      setBusy(false);
    });
    return () => {
      cancelled = true;
      instance?.destroy();
      if (cyRef.current === instance) cyRef.current = null;
      setHover(null);
    };
    // Looks and theme are applied below without redrawing; `model` and `positions` arrive together.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, positions]);

  useEffect(() => {
    const cy = cyRef.current;
    // While a big graph is still coming in, wait: once it is all there every node gets the latest look.
    if (!cy || busy || shown.current.looks === looks) return;
    shown.current.looks = looks;
    cy.batch(() => {
      for (const [id, look] of looks) cy.getElementById(id).data({ color: look.color, size: look.radius * 2 });
    });
  }, [looks, drawn, busy]);

  useEffect(() => {
    const cy = cyRef.current;
    const key = styleKey(theme, compact);
    if (!cy || shown.current.style === key) return;
    shown.current.style = key;
    cy.style(styles(theme, compact));
  }, [theme, compact, drawn]);

  // Search and center: classes only, nothing is redrawn.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    const marked = matches.size > 0 || centerId !== null;
    if (!marked && !shown.current.marked) return;
    shown.current.marked = marked;
    cy.batch(() => {
      cy.elements().removeClass('dim match center');
      if (matches.size > 0) {
        cy.nodes().forEach((node) => {
          node.addClass(matches.has(node.id()) ? 'match' : 'dim');
        });
        cy.edges().addClass('dim');
      }
      if (centerId) cy.getElementById(centerId).addClass('center');
    });
  }, [matches, centerId, drawn]);

  const fit = () => {
    const cy = cyRef.current;
    if (!cy) return;
    const target = framing(cy, live.current.model, live.current.positions, live.current.looks);
    if (reducedMotion()) cy.viewport(target);
    else cy.animate(target, { duration: 200 });
  };
  const zoomBy = (factor: number) => {
    const cy = cyRef.current;
    if (!cy) return;
    const level = Math.min(cy.maxZoom(), Math.max(cy.minZoom(), cy.zoom() * factor));
    const center = { x: cy.width() / 2, y: cy.height() / 2 };
    if (reducedMotion()) cy.zoom({ level, renderedPosition: center });
    else cy.animate({ zoom: { level, renderedPosition: center } }, { duration: 120 });
  };

  useImperativeHandle(ref, () => ({
    png: () => {
      const cy = cyRef.current;
      if (!cy) return null;
      return cy.png({ output: 'base64', full: true, scale: exportScale(cy), bg: theme.surface }) as string;
    },
    fit,
    zoomBy,
  }));

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const cy = cyRef.current;
    if (!cy || event.altKey || event.ctrlKey || event.metaKey) return;
    const pan = PAN_BY_KEY[event.key];
    if (pan) cy.panBy(pan);
    else if (event.key === '+' || event.key === '=') zoomBy(1.25);
    else if (event.key === '-') zoomBy(0.8);
    else if (event.key === '0') fit();
    else return;
    event.preventDefault();
  };

  return (
    <div className={`graph-canvas${compact ? ' graph-canvas--compact' : ''}`}>
      <div
        ref={containerRef}
        className="graph-canvas__surface"
        role="application"
        aria-label={label}
        aria-busy={busy}
        tabIndex={0}
        onKeyDown={onKeyDown}
        data-testid="graph-canvas"
      />
      {hover ? (
        <div className="graph-canvas__card" style={{ left: hover.x, top: hover.y }} role="status">
          <strong>{hover.node.label}</strong>
          <span>{describe(hover.node)}</span>
        </div>
      ) : null}
    </div>
  );
});
