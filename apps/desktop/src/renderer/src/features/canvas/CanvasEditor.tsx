import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Button, Icon } from '@doku/ui';
import {
  alignNodes,
  canvasPreset,
  drawingOrder,
  edgeGeometry,
  facingSides,
  fitView,
  intersects,
  moveNodes,
  movingIds,
  nodesInRect,
  rectFromPoints,
  rectOf,
  removeFromCanvas,
  resizeRect,
  serializeCanvas,
  sidePoint,
  toCanvasPoint,
  unionRect,
  updateNodes,
  zoomAt,
  CANVAS_GRID,
  CANVAS_SIDES,
  EMPTY_CANVAS,
  type CanvasColor,
  type CanvasData,
  type CanvasNode,
  type CanvasSide,
  type CanvasView,
  type Point,
  type Rect,
  type ResizeHandle,
} from '@doku/domain';
import { countsText } from '../../i18n/countText.js';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import type { PreviewLinks } from '../links/previewLinks.js';
import { toVaultPath, vaultFolder } from '../links/vaultPaths.js';
import { useVaultRevision } from '../vault/useVault.js';
import {
  addNode,
  arrowStep,
  commit,
  clearSpot,
  connectNodes,
  edgeEnds,
  fileNodeAt,
  insideVault,
  linkHost,
  linkNodeAt,
  nearestSide,
  noteNameFromText,
  parseCanvasContent,
  redo,
  setColor,
  keepTyped,
  labelOf,
  setLabel,
  startHistory,
  textNodeAt,
  textToFile,
  undo,
  wrapInGroup,
  type CanvasHistory,
} from './canvasInteractions.js';
import { arrowHead, canvasSvg, readCanvasTheme, resolveCanvasColor } from './canvasSvg.js';
import { CanvasNodeBody, colorStyle, type CanvasNodeContext } from './CanvasNodeView.js';
import { CanvasToolbar } from './CanvasToolbar.js';
import { saveCanvasImage } from './canvasImage.js';
import { trackWrite } from '../../leaving.js';
import { onHandOver } from '../workspace/state/handOverDraft.js';

/** Payload of a note dragged from the vault panel (host path). */
const NOTE_DRAG_TYPE = 'application/x-doku-note';
/** Pointer travel, in screen pixels, before a press becomes a drag. */
const DRAG_THRESHOLD = 3;
const RESIZE_HANDLES: ResizeHandle[] = ['nw', 'ne', 'sw', 'se'];

export interface CanvasEditorProps {
  /** Host path of the `.canvas` file. */
  path: string;
  /** Vault-relative path of the file; null outside a vault. */
  vaultPath: string | null;
  vaultRoot: string | null;
  content: string;
  onChange: (content: string) => void;
  links?: PreviewLinks;
  /** Opens a vault file (a note shown on the canvas) in a tab. */
  openNote: (path: string) => void;
  notify: (message: string) => void;
}

type Drag =
  | { kind: 'pan'; start: Point; view: CanvasView }
  | { kind: 'box'; start: Point; current: Point; base: ReadonlySet<string> }
  | { kind: 'move'; start: Point; ids: ReadonlySet<string>; dx: number; dy: number; free: boolean; lead: string; additive: boolean }
  | { kind: 'resize'; start: Point; id: string; handle: ResizeHandle; rect: Rect; current: Rect }
  | { kind: 'connect'; from: string; side: CanvasSide; point: Point };

const DRAFT_SAVE_MS = 700;
const HALF_WRITTEN_MS = 2000;

interface Press {
  drag: Drag;
  screen: Point;
  active: boolean;
}

/**
 * The canvas editor (PRD V2.14): an infinite board of cards on SVG and HTML, written to the file
 * as JSON Canvas after every change (the tab's autosave writes it). Pan with the wheel, Space or
 * the middle button; zoom with Ctrl+wheel or a pinch; drag a box to select; every node takes the
 * focus, arrows move it and Enter edits it.
 */
export function CanvasEditor({ path, vaultPath, vaultRoot, content, onChange, links, openNote: openAny, notify }: CanvasEditorProps) {
  const dict = useDict();
  const copy = dict.canvas;
  const { language } = useI18n();
  const fileTitle = (vaultPath ?? path).split(/[\\/]/).pop()!.replace(/\.canvas$/i, '');
  const revision = useVaultRevision(vaultRoot !== null, true);
  const initial = useMemo(() => parseCanvasContent(content), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [history, setHistory] = useState<CanvasHistory>(() => startHistory(initial.ok ? initial.canvas : EMPTY_CANVAS));
  const historyRef = useRef(history);
  historyRef.current = history;
  const emitted = useRef(content);
  /** The text as another program (or the file) gave it, before any change here. */
  const received = useRef(content);
  // A file that is not JSON Canvas is copied aside first; without a copy the board stays read-only.
  const [broken, setBroken] = useState<{ backup: string | null; waiting?: boolean } | null>(initial.ok ? null : { backup: null });
  const readOnly = broken !== null && broken.backup === null;

  const viewportRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<CanvasView>({ x: 0, y: 0, zoom: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const typing = useRef({ editing, draft });
  typing.current = { editing, draft };
  const [drag, setDrag] = useState<Drag | null>(null);
  const press = useRef<Press | null>(null);
  const openNote = useCallback((file: string) => {
    if (insideVault(file)) openAny(file);
  }, [openAny]);
  const spaceDown = useRef(false);
  const pointerFocus = useRef(false);
  const [dropActive, setDropActive] = useState(false);
  const keysId = useId();

  const canvas = history.present;
  const byId = useMemo(() => new Map(canvas.nodes.map((node) => [node.id, node])), [canvas]);

  // Bumped each time the text turns out not to be JSON Canvas: the file is copied aside again.
  // One that breaks while it is open may only be half written: it gets the time to be finished.
  const [brokenRevision, setBrokenRevision] = useState(initial.ok ? 0 : 1);
  const isBroken = broken !== null;
  const waiting = broken?.waiting === true;
  useEffect(() => {
    if (!isBroken || !vaultPath) return undefined;
    let cancelled = false;
    if (waiting) {
      const timer = window.setTimeout(() => setBroken({ backup: null }), HALF_WRITTEN_MS);
      return () => window.clearTimeout(timer);
    }
    window.doku.vault
      .setAside(vaultPath)
      .then((copyPath) => {
        if (!cancelled) setBroken({ backup: copyPath.path });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [isBroken, waiting, brokenRevision, vaultPath]);

  const publish = useCallback(
    (next: CanvasHistory) => {
      historyRef.current = next;
      setHistory(next);
      const text = serializeCanvas(next.present);
      emitted.current = text;
      onChange(text);
    },
    [onChange],
  );

  // Only new text runs the effect below: with `publish` among its reasons, the text of before a change could pass for one from outside.
  const live = useRef({ publish, notify, dict, vaultPath });
  live.current = { publish, notify, dict, vaultPath };

  // Text from outside (the file changed on disk, a reload): taken as the new state. A file that
  // broke meanwhile is copied aside before anything can be written over it.
  useEffect(() => {
    if (content === emitted.current) return;
    const known = parseCanvasContent(emitted.current);
    emitted.current = content;
    received.current = content;
    const parsed = parseCanvasContent(content);
    if (!parsed.ok) {
      setBroken({ backup: null, waiting: live.current.vaultPath !== null });
      setBrokenRevision((value) => value + 1);
      return;
    }
    const mine = known.ok ? known.canvas : historyRef.current.present;
    let next = parsed.canvas;
    const { editing: id, draft: typed } = typing.current;
    if (id !== null) {
      const theirs = labelOf(next, id);
      const before = labelOf(mine, id);
      if (theirs === null && !typed.trim()) setEditing(null);
      else if (theirs !== null && typed === before) setDraft(theirs);
      else {
        if (theirs !== null && theirs !== before && theirs !== typed) live.current.notify(live.current.dict.workspace.outsideEditReplaced);
        next = keepTyped(next, mine, id, typed);
      }
    }
    setBroken(null);
    if (next === parsed.canvas) {
      const taken = startHistory(next);
      historyRef.current = taken;
      setHistory(taken);
    } else live.current.publish(startHistory(next));
    setSelected((ids) => new Set([...ids].filter((item) => next.nodes.some((node) => node.id === item))));
    setSelectedEdge((item) => (next.edges.some((edge) => edge.id === item) ? item : null));
  }, [content]);

  const apply = useCallback(
    (change: (current: CanvasData) => CanvasData) => {
      if (readOnly) return;
      const current = historyRef.current;
      const next = commit(current, change(current.present));
      if (next === current) return;
      publish(next);
    },
    [publish, readOnly],
  );

  const travel = useCallback(
    (step: (current: CanvasHistory) => CanvasHistory) => {
      if (readOnly) return;
      const current = historyRef.current;
      const next = step(current);
      if (next === current) return;
      publish(next);
      setSelected((ids) => new Set([...ids].filter((id) => next.present.nodes.some((node) => node.id === id))));
      setSelectedEdge(null);
    },
    [publish, readOnly],
  );

  const viewportSize = () => {
    const box = viewportRef.current?.getBoundingClientRect();
    return { width: box?.width ?? 800, height: box?.height ?? 600 };
  };

  const fit = useCallback(() => {
    setView(fitView(unionRect(historyRef.current.present.nodes.map(rectOf)), viewportSize()));
  }, []);

  useLayoutEffect(() => {
    fit();
  }, [fit]);

  const toCanvas = (event: { clientX: number; clientY: number }): Point => {
    const box = viewportRef.current!.getBoundingClientRect();
    return toCanvasPoint(viewRef.current, { x: event.clientX - box.left, y: event.clientY - box.top });
  };

  const centre = (): Point => {
    const { width, height } = viewportSize();
    return toCanvasPoint(viewRef.current, { x: width / 2, y: height / 2 });
  };

  const zoomBy = (factor: number, at?: Point) => {
    const { width, height } = viewportSize();
    setView((current) => zoomAt(current, factor, at ?? { x: width / 2, y: height / 2 }));
  };

  // Wheel: pan, or zoom with Ctrl/Cmd (a trackpad pinch). Not passive, so the page never scrolls.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const handle = (event: WheelEvent) => {
      const scroller = (event.target as Element).closest?.('.canvas-node--selected .canvas-node__scroll');
      if (scroller && !event.ctrlKey && !event.metaKey && scroller.scrollHeight > scroller.clientHeight) return;
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        const box = viewport.getBoundingClientRect();
        const factor = Math.exp(-event.deltaY * (event.deltaMode === 1 ? 0.05 : 0.002));
        setView((current) => zoomAt(current, factor, { x: event.clientX - box.left, y: event.clientY - box.top }));
        return;
      }
      const dx = event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX;
      const dy = event.shiftKey && event.deltaX === 0 ? 0 : event.deltaY;
      setView((current) => ({ ...current, x: current.x - dx, y: current.y - dy }));
    };
    viewport.addEventListener('wheel', handle, { passive: false });
    return () => viewport.removeEventListener('wheel', handle);
  }, []);

  const selectOnly = (ids: Iterable<string>) => {
    setSelected(new Set(ids));
    setSelectedEdge(null);
  };

  const selectEdge = (id: string) => {
    setSelected(new Set());
    setSelectedEdge(id);
  };

  /** Joins the two selected cards from the sides that face each other (keyboard and toolbar). */
  const connectSelected = () => {
    if (readOnly || selected.size !== 2) return;
    const [from, to] = [...selected].map((id) => byId.get(id));
    if (!from || !to) return;
    const [fromSide, toSide] = facingSides(rectOf(from), rectOf(to));
    apply((current) => connectNodes(current, from.id, fromSide, to.id, toSide));
  };

  const startEditing = (id: string) => {
    if (readOnly) return;
    const node = byId.get(id);
    const edge = canvas.edges.find((item) => item.id === id);
    if (node?.type === 'text') setDraft(node.text);
    else if (node?.type === 'group') setDraft(node.label ?? '');
    else if (edge) setDraft(edge.label ?? '');
    else return;
    setEditing(id);
  };

  // Text being typed reaches the tab (and its autosave) after a short pause; it joins the
  // history as one step when the editing ends.
  useEffect(() => {
    if (editing === null || readOnly) return undefined;
    const id = editing;
    const timer = window.setTimeout(() => {
      const { present } = historyRef.current;
      // Nothing typed: the file stays as its own program wrote it.
      if (emitted.current === received.current && labelOf(present, id) === draft) return;
      const text = serializeCanvas(setLabel(present, id, draft));
      if (text === emitted.current) return;
      emitted.current = text;
      onChange(text);
    }, DRAFT_SAVE_MS);
    return () => window.clearTimeout(timer);
  }, [draft, editing, onChange, readOnly]);

  const finishEditing = (focusAfter = true) => {
    if (editing === null) return;
    const id = editing;
    // Read-only for a moment (a file still being written, or being copied aside): the words stay in their field.
    if (readOnly && labelOf(historyRef.current.present, id) !== draft) return;
    apply((current) => setLabel(current, id, draft));
    setEditing(null);
    if (focusAfter) window.requestAnimationFrame(() => focusNode(id));
  };

  // The board leaves the screen while it is read-only for a moment: the words still in their field go to the
  // tab. Its save copies the version of the other program aside before it writes over it.
  const handOver = () => {
    const { present } = historyRef.current;
    if (editing === null || !readOnly || !vaultPath || labelOf(present, editing) === draft) return;
    publish(commit(historyRef.current, setLabel(present, editing, draft)));
    setBroken(null);
    setEditing(null);
  };
  const handOverNow = useRef(handOver);
  handOverNow.current = handOver;
  useEffect(() => onHandOver(() => handOverNow.current()), []);

  const focusNode = (id: string) => {
    const element = viewportRef.current?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(id)}"]`);
    if (element) {
      pointerFocus.current = true;
      element.focus({ preventScroll: true });
      pointerFocus.current = false;
    } else {
      viewportRef.current?.focus({ preventScroll: true });
    }
  };

  // Without a point (toolbar, N), a new card goes to the middle of the view, beside the cards there.
  const addText = (at?: Point, edit = true) => {
    if (readOnly) return;
    const present = historyRef.current.present;
    const node = at ? textNodeAt(present, at) : clearSpot(present, textNodeAt(present, centre()));
    apply((current) => addNode(current, node));
    selectOnly([node.id]);
    if (edit) {
      setDraft('');
      setEditing(node.id);
    }
  };

  const addFile = (file: string, at?: Point) => {
    const present = historyRef.current.present;
    const node = at ? fileNodeAt(present, at, file) : clearSpot(present, fileNodeAt(present, centre(), file));
    apply((current) => addNode(current, node));
    selectOnly([node.id]);
    window.requestAnimationFrame(() => focusNode(node.id));
  };

  const addLink = (url: string) => {
    const present = historyRef.current.present;
    const node = clearSpot(present, linkNodeAt(present, centre(), url));
    apply((current) => addNode(current, node));
    selectOnly([node.id]);
    window.requestAnimationFrame(() => focusNode(node.id));
  };

  const group = () => {
    const result = wrapInGroup(historyRef.current.present, selected, undefined);
    if (!result) return;
    apply(() => result.canvas);
    selectOnly([result.id]);
    setDraft('');
    setEditing(result.id);
  };

  const removeSelection = () => {
    const ids = new Set(selected);
    if (selectedEdge) ids.add(selectedEdge);
    if (ids.size === 0) return;
    apply((current) => removeFromCanvas(current, ids));
    selectOnly([]);
    viewportRef.current?.focus({ preventScroll: true });
  };

  const makeNote = async () => {
    const id = [...selected][0];
    const node = id ? byId.get(id) : undefined;
    if (!node || node.type !== 'text' || !vaultRoot) return;
    const name = noteNameFromText(node.text) || copy.untitledNote;
    try {
      const host = await trackWrite(window.doku.vault.createEntry({ parent: vaultFolder(vaultPath ?? ''), name, kind: 'markdown', content: node.text }));
      const notePath = host.path.slice(vaultRoot.length + 1).split('\\').join('/');
      apply((current) => textToFile(current, node.id, notePath));
    } catch {
      notify(copy.toNoteError);
    }
  };

  const exportImage = async (format: 'png' | 'svg') => {
    const svg = canvasSvg(historyRef.current.present, readCanvasTheme());
    try {
      const saved = await saveCanvasImage(svg, format, fileTitle);
      if (saved) notify(copy.exported.replace('{{path}}', saved));
    } catch {
      notify(copy.exportFailed);
    }
  };

  // ---------------------------------------------------------------- pointer

  const endPress = useCallback(() => {
    press.current = null;
    setDrag(null);
  }, []);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    if (target.closest('.canvas-toolbar, .doku-popover, .canvas-editor__banner')) return;
    if (target.closest('textarea, input')) return;
    if (editing !== null) finishEditing(false);
    const screen = { x: event.clientX, y: event.clientY };
    const point = toCanvas(event);
    if (event.button === 1 || (event.button === 0 && spaceDown.current)) {
      event.preventDefault();
      begin({ kind: 'pan', start: screen, view: viewRef.current }, screen, true);
      return;
    }
    if (event.button !== 0) return;
    const connector = target.closest<HTMLElement>('[data-connect]');
    const resizer = target.closest<HTMLElement>('[data-resize]');
    const nodeElement = target.closest<HTMLElement>('[data-node-id]');
    const edgeElement = target.closest<Element>('[data-edge-id]');
    if (connector && !readOnly) {
      event.preventDefault();
      begin({ kind: 'connect', from: connector.dataset.connect!, side: connector.dataset.side as CanvasSide, point }, screen, true);
      return;
    }
    if (resizer && !readOnly) {
      event.preventDefault();
      const id = resizer.dataset.resize!;
      const node = byId.get(id)!;
      begin({ kind: 'resize', start: point, id, handle: resizer.dataset.handle as ResizeHandle, rect: rectOf(node), current: rectOf(node) }, screen, true);
      return;
    }
    if (nodeElement) {
      const id = nodeElement.dataset.nodeId!;
      const additive = event.shiftKey || event.metaKey || event.ctrlKey;
      let next = selected;
      if (additive) {
        const toggled = new Set(selected);
        if (toggled.has(id)) toggled.delete(id);
        else toggled.add(id);
        next = toggled;
      } else if (!selected.has(id)) {
        next = new Set([id]);
      }
      setSelected(next);
      setSelectedEdge(null);
      if (!readOnly && next.has(id)) {
        begin({ kind: 'move', start: point, ids: movingIds(canvas, next), dx: 0, dy: 0, free: event.altKey, lead: id, additive }, screen, false);
      }
      return;
    }
    if (edgeElement) {
      selectEdge(edgeElement.getAttribute('data-edge-id')!);
      viewportRef.current?.focus({ preventScroll: true });
      return;
    }
    // The board itself: a selection box.
    event.preventDefault();
    viewportRef.current?.focus({ preventScroll: true });
    const additive = event.shiftKey || event.metaKey || event.ctrlKey;
    if (!additive) selectOnly([]);
    begin({ kind: 'box', start: point, current: point, base: additive ? selected : new Set() }, screen, false);
  };

  const begin = (next: Drag, screen: Point, active: boolean) => {
    press.current = { drag: next, screen, active };
    if (active) setDrag(next);
  };

  useEffect(() => {
    const move = (event: PointerEvent) => {
      const current = press.current;
      if (!current) return;
      if (!current.active) {
        if (Math.hypot(event.clientX - current.screen.x, event.clientY - current.screen.y) < DRAG_THRESHOLD) return;
        current.active = true;
      }
      const point = toCanvas(event);
      const d = current.drag;
      let next: Drag = d;
      if (d.kind === 'pan') {
        setView({ ...d.view, x: d.view.x + event.clientX - current.screen.x, y: d.view.y + event.clientY - current.screen.y });
        return;
      }
      if (d.kind === 'box') next = { ...d, current: point };
      if (d.kind === 'move') next = { ...d, dx: point.x - d.start.x, dy: point.y - d.start.y, free: event.altKey };
      if (d.kind === 'resize') {
        next = { ...d, current: resizeRect(d.rect, d.handle, point.x - d.start.x, point.y - d.start.y, event.altKey ? null : CANVAS_GRID) };
      }
      if (d.kind === 'connect') next = { ...d, point };
      current.drag = next;
      setDrag(next);
    };
    const up = (event: PointerEvent) => {
      const current = press.current;
      if (!current) return;
      const d = current.drag;
      if (current.active) {
        if (d.kind === 'box') {
          const box = rectFromPoints(d.start, d.current);
          setSelected(new Set([...d.base, ...nodesInRect(historyRef.current.present.nodes, box)]));
        } else if (d.kind === 'move') {
          apply((canvasNow) => moveNodes(canvasNow, d.ids, d.dx, d.dy, d.free ? null : CANVAS_GRID));
        } else if (d.kind === 'resize') {
          apply((canvasNow) => updateNodes(canvasNow, new Set([d.id]), (node) => ({ ...node, ...d.current })));
        } else if (d.kind === 'connect') {
          const point = toCanvas(event);
          const target = nodeAt(historyRef.current.present.nodes, point, d.from);
          if (target) {
            apply((canvasNow) => connectNodes(canvasNow, d.from, d.side, target.id, nearestSide(rectOf(target), point)));
          } else {
            // Dropped on the board: a new card, joined to the first.
            const node = textNodeAt(historyRef.current.present, point);
            const side = oppositeSide(d.side);
            apply((canvasNow) => connectNodes(addNode(canvasNow, node), d.from, d.side, node.id, side));
            selectOnly([node.id]);
            setDraft('');
            setEditing(node.id);
          }
        }
      } else if (d.kind === 'move' && !d.additive) {
        // A plain click on one card of a selection selects that card alone.
        setSelected(new Set([d.lead]));
      }
      endPress();
    };
    const cancel = () => endPress();
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
  });

  const onDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    if (readOnly || target.closest('.canvas-toolbar, .doku-popover, textarea, input, a, button')) return;
    const nodeElement = target.closest<HTMLElement>('[data-node-id]');
    const edgeElement = target.closest<Element>('[data-edge-id]');
    if (nodeElement) {
      const node = byId.get(nodeElement.dataset.nodeId!);
      if (node?.type === 'file') openNote(node.file);
      else if (node) startEditing(node.id);
      return;
    }
    if (edgeElement) {
      startEditing(edgeElement.getAttribute('data-edge-id')!);
      return;
    }
    addText(toCanvas(event));
  };

  // ---------------------------------------------------------------- keyboard

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (editing !== null || (event.target as Element).closest('.canvas-toolbar, .doku-popover, textarea, input')) return;
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key;
    const handled = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    if (key === ' ' && !mod) {
      spaceDown.current = true;
      handled();
      return;
    }
    if (mod && key.toLowerCase() === 'z') {
      handled();
      travel(event.shiftKey ? redo : undo);
      return;
    }
    if (mod && key.toLowerCase() === 'y') {
      handled();
      travel(redo);
      return;
    }
    if (mod && key.toLowerCase() === 'a') {
      handled();
      selectOnly(canvas.nodes.map((node) => node.id));
      return;
    }
    if (mod && key.toLowerCase() === 'g') {
      handled();
      if (selected.size > 0) group();
      return;
    }
    if (mod) return;
    if (key === 'Delete' || key === 'Backspace') {
      handled();
      removeSelection();
      return;
    }
    if (key === 'Escape') {
      if (selected.size === 0 && !selectedEdge) return;
      handled();
      selectOnly([]);
      viewportRef.current?.focus({ preventScroll: true });
      return;
    }
    if (key === 'Enter') {
      const id = selectedEdge ?? (selected.size === 1 ? [...selected][0]! : null);
      const node = id ? byId.get(id) : undefined;
      if (!id) return;
      handled();
      if (node?.type === 'file') openNote(node.file);
      else if (node?.type === 'link') window.doku.system.openExternal(node.url).catch(() => undefined);
      else startEditing(id);
      return;
    }
    if (key === 'n' || key === 'N') {
      handled();
      addText();
      return;
    }
    if (key === 'c' || key === 'C') {
      if (selected.size !== 2) return;
      handled();
      connectSelected();
      return;
    }
    if (key === '+' || key === '=') {
      handled();
      zoomBy(1.2);
      return;
    }
    if (key === '-' || key === '_') {
      handled();
      zoomBy(1 / 1.2);
      return;
    }
    if (key === '0') {
      handled();
      fit();
      return;
    }
    const step = arrowStep(key, event.altKey);
    if (!step) return;
    handled();
    if (event.shiftKey && selected.size === 1 && !readOnly) {
      // Shift with the arrows resizes the card from its bottom-right corner.
      apply((current) =>
        updateNodes(current, selected, (node) => ({ ...node, ...resizeRect(rectOf(node), 'se', step.x, step.y, event.altKey ? null : CANVAS_GRID) })),
      );
    } else if (selected.size > 0 && !readOnly) {
      const ids = movingIds(canvas, selected);
      apply((current) => moveNodes(current, ids, step.x, step.y, null));
    } else {
      const pan = (event.shiftKey ? 4 : 2) * CANVAS_GRID;
      setView((current) => ({ ...current, x: current.x - Math.sign(step.x) * pan, y: current.y - Math.sign(step.y) * pan }));
    }
  };

  const onKeyUp = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === ' ') spaceDown.current = false;
  };

  // ---------------------------------------------------------------- drop of a note

  const dropProps = readOnly
    ? {}
    : {
        onDragOver: (event: React.DragEvent<HTMLDivElement>) => {
          if (!event.dataTransfer.types.includes(NOTE_DRAG_TYPE)) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
          setDropActive(true);
        },
        onDragLeave: (event: React.DragEvent<HTMLDivElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropActive(false);
        },
        onDrop: (event: React.DragEvent<HTMLDivElement>) => {
          setDropActive(false);
          const hostPath = event.dataTransfer.getData(NOTE_DRAG_TYPE);
          const file = toVaultPath(hostPath, vaultRoot);
          if (!file) return;
          event.preventDefault();
          addFile(file, toCanvas(event));
        },
      };

  // ---------------------------------------------------------------- drawing

  const shown = useMemo(() => {
    if (!drag) return canvas;
    if (drag.kind === 'move') return moveNodes(canvas, drag.ids, drag.dx, drag.dy, drag.free ? null : CANVAS_GRID);
    if (drag.kind === 'resize') return updateNodes(canvas, new Set([drag.id]), (node) => ({ ...node, ...drag.current }));
    return canvas;
  }, [canvas, drag]);
  const shownById = useMemo(() => new Map(shown.nodes.map((node) => [node.id, node])), [shown]);
  const theme = useMemo(() => readCanvasTheme(), []); // preset colours resolve through CSS below; only hex colours use this
  const context: CanvasNodeContext = useMemo(
    () => ({ canvasPath: path, vaultRoot, links, revision, openNote }),
    [path, vaultRoot, links, revision, openNote],
  );

  const ordered = drawingOrder(shown.nodes);
  const groups = ordered.filter((node) => node.type === 'group');
  const cards = ordered.filter((node) => node.type !== 'group');
  const singleSelected = selected.size === 1 ? byId.get([...selected][0]!) : undefined;
  const summary = countsText(copy.label, { nodes: canvas.nodes.length, edges: canvas.edges.length }, language)
    .replace('{{name}}', () => fileTitle);

  const renderNode = (node: CanvasNode) => {
    const isSelected = selected.has(node.id);
    const color = node.color ? resolveCanvasColor(node.color, theme.presets) : null;
    const preset = presetAttribute(node.color);
    const isEditing = editing === node.id;
    const showHandles = isSelected && selected.size === 1 && !readOnly && !isEditing;
    const className = [
      'canvas-node',
      `canvas-node--${node.type}`,
      isSelected && 'canvas-node--selected',
      isEditing && 'canvas-node--editing',
      (color || preset) && 'canvas-node--colored',
    ]
      .filter(Boolean)
      .join(' ');
    return (
      <div
        key={node.id}
        className={className}
        data-node-id={node.id}
        data-canvas-color={preset}
        style={{ left: node.x, top: node.y, width: node.width, height: node.height, ...(preset ? undefined : colorStyle(color)) }}
        tabIndex={0}
        role="group"
        aria-roledescription={copy.nodeRole}
        aria-label={nodeLabel(node, copy)}
        onFocus={() => {
          if (!pointerFocus.current && press.current === null && !selected.has(node.id)) selectOnly([node.id]);
        }}
      >
        {node.type === 'group' ? (
          isEditing ? (
            <input
              className="canvas-group__label canvas-group__label--editing"
              value={draft}
              autoFocus
              data-draft
              aria-label={copy.groupLabel}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={() => finishEditing(false)}
              onKeyDown={(event) => {
                event.stopPropagation();
                if (event.key === 'Enter' || event.key === 'Escape') finishEditing();
              }}
            />
          ) : (
            <span className="canvas-group__label">{node.label || copy.untitledGroup}</span>
          )
        ) : isEditing && node.type === 'text' ? (
          <textarea
            className="canvas-node__editor"
            value={draft}
            autoFocus
            data-draft
            aria-label={copy.editText}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => finishEditing(false)}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === 'Escape' || (event.key === 'Enter' && (event.ctrlKey || event.metaKey))) {
                event.preventDefault();
                finishEditing();
              }
            }}
          />
        ) : (
          <CanvasNodeBody node={node} context={context} />
        )}
        {showHandles
          ? RESIZE_HANDLES.map((handle) => (
              <span key={handle} className={`canvas-node__resize canvas-node__resize--${handle}`} data-resize={node.id} data-handle={handle} aria-hidden="true" />
            ))
          : null}
        {!readOnly && !isEditing && node.type !== 'group'
          ? CANVAS_SIDES.map((side) => (
              <span
                key={side}
                className={`canvas-node__connect canvas-node__connect--${side}`}
                data-connect={node.id}
                data-side={side}
                title={copy.connect}
                aria-hidden="true"
              />
            ))
          : null}
      </div>
    );
  };

  const edgeLayer = (
    <svg className="canvas-edges" aria-hidden="true">
      {shown.edges.map((edge) => {
        const ends = edgeEnds(shownById, edge);
        if (!ends) return null;
        const geometry = edgeGeometry(ends.from, ends.fromSide, ends.to, ends.toSide);
        const color = edge.color ? resolveCanvasColor(edge.color, theme.presets) : null;
        const preset = presetAttribute(edge.color);
        const isSelected = selectedEdge === edge.id;
        return (
          <g
            key={edge.id}
            className={`canvas-edge${isSelected ? ' canvas-edge--selected' : ''}`}
            data-edge-id={edge.id}
            data-canvas-color={preset}
            style={preset ? undefined : colorStyle(color)}
          >
            <path className="canvas-edge__hit" d={geometry.path} />
            <path className="canvas-edge__line" d={geometry.path} />
            {(edge.toEnd ?? 'arrow') === 'arrow' ? <polygon className="canvas-edge__head" points={arrowHead(geometry.end, ends.toSide)} /> : null}
            {edge.fromEnd === 'arrow' ? <polygon className="canvas-edge__head" points={arrowHead(geometry.start, ends.fromSide)} /> : null}
          </g>
        );
      })}
      {drag?.kind === 'connect' && shownById.get(drag.from)
        ? (() => {
            const from = rectOf(shownById.get(drag.from)!);
            const start = sidePoint(from, drag.side);
            return <line className="canvas-edge__draft" x1={start.x} y1={start.y} x2={drag.point.x} y2={drag.point.y} />;
          })()
        : null}
    </svg>
  );

  const edgeLabels = shown.edges.map((edge) => {
    const ends = edgeEnds(shownById, edge);
    if (!ends) return null;
    const { middle } = edgeGeometry(ends.from, ends.fromSide, ends.to, ends.toSide);
    return editing === edge.id ? (
      <input
        key={edge.id}
        className="canvas-edge-label canvas-edge-label--editing"
        style={{ left: middle.x, top: middle.y }}
        value={draft}
        autoFocus
        data-draft
        aria-label={copy.edgeLabel}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => finishEditing(false)}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'Enter' || event.key === 'Escape') {
            finishEditing(false);
            viewportRef.current?.focus({ preventScroll: true });
          }
        }}
      />
    ) : (
      <span
        key={edge.id}
        className={[
          'canvas-edge-label',
          edge.label ? null : 'canvas-edge-label--empty',
          selectedEdge === edge.id ? 'canvas-edge-label--selected' : null,
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ left: middle.x, top: middle.y }}
        data-edge-id={edge.id}
        tabIndex={0}
        role="group"
        aria-label={[
          copy.edgeName
            .replace('{{from}}', endName(byId.get(edge.fromNode), copy))
            .replace('{{to}}', endName(byId.get(edge.toNode), copy)),
          edge.label,
        ]
          .filter(Boolean)
          .join(': ')}
        onFocus={() => {
          if (!pointerFocus.current && press.current === null && selectedEdge !== edge.id) selectEdge(edge.id);
        }}
      >
        {edge.label}
      </span>
    );
  });

  const box = drag?.kind === 'box' ? rectFromPoints(drag.start, drag.current) : null;
  const gridSize = CANVAS_GRID * view.zoom;

  return (
    <div className="canvas-editor" data-testid="canvas-editor">
      {broken && !waiting ? (
        <div className="canvas-editor__banner" role="alert">
          <Icon name="exclamation-triangle" size={16} />
          <span>
            <strong>{copy.brokenTitle}</strong>{' '}
            {broken.backup ? copy.brokenBody.replace('{{name}}', broken.backup.split('/').pop()!) : copy.brokenReadOnly}
          </span>
        </div>
      ) : null}
      <CanvasToolbar
        readOnly={readOnly}
        selectedNodes={selected.size}
        edgeSelected={selectedEdge !== null}
        canMakeNote={singleSelected?.type === 'text' && vaultRoot !== null && singleSelected.text.trim() !== ''}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        zoom={view.zoom}
        notes={vaultRoot !== null}
        onAddText={() => addText()}
        onAddNote={(file) => addFile(file)}
        onAddLink={addLink}
        canConnect={selected.size === 2}
        onConnect={connectSelected}
        onGroup={group}
        onColor={(color) => apply((current) => setColor(current, selected, selectedEdge, color))}
        onAlign={(mode) => apply((current) => alignNodes(current, selected, mode))}
        onMakeNote={() => void makeNote()}
        onDelete={removeSelection}
        onUndo={() => travel(undo)}
        onRedo={() => travel(redo)}
        onZoom={(factor) => zoomBy(factor)}
        onFit={fit}
        onExport={(format) => void exportImage(format)}
      />
      <div
        ref={viewportRef}
        className={`canvas-viewport${drag?.kind === 'pan' ? ' canvas-viewport--panning' : ''}${dropActive ? ' canvas-viewport--drop' : ''}`}
        style={{
          backgroundSize: `${gridSize}px ${gridSize}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
        }}
        tabIndex={0}
        role="application"
        aria-label={summary}
        aria-describedby={keysId}
        onPointerDown={onPointerDown}
        onDoubleClick={onDoubleClick}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={() => {
          spaceDown.current = false;
        }}
        onScroll={(event) => {
          // The board never scrolls: focus moving to a card out of view (Tab) pans to it instead.
          const element = event.currentTarget;
          const { scrollLeft, scrollTop } = element;
          if (scrollLeft === 0 && scrollTop === 0) return;
          element.scrollLeft = 0;
          element.scrollTop = 0;
          setView((current) => ({ ...current, x: current.x - scrollLeft, y: current.y - scrollTop }));
        }}
        {...dropProps}
      >
        <div className="canvas-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
          {groups.map(renderNode)}
          {edgeLayer}
          {cards.map(renderNode)}
          {edgeLabels}
          {box ? <div className="canvas-selection" style={{ left: box.x, top: box.y, width: box.width, height: box.height }} /> : null}
        </div>
        {canvas.nodes.length === 0 && !broken ? (
          <div className="canvas-editor__empty">
            <Icon name="easel2" size={28} />
            <p className="canvas-editor__empty-title">{copy.emptyTitle}</p>
            <p className="canvas-editor__empty-body">{copy.emptyBody}</p>
            <Button variant="secondary" size="sm" onClick={() => addText()} disabled={readOnly}>
              {copy.addText}
            </Button>
          </div>
        ) : null}
      </div>
      <p id={keysId} className="sr-only">
        {copy.keys}
      </p>
      <p className="sr-only" aria-live="polite">
        {selected.size > 1 ? copy.selectedCount.replace('{{count}}', String(selected.size)) : ''}
      </p>
    </div>
  );
}

/** The preset (`1`–`6`) for the `data-canvas-color` attribute; undefined for a hex colour or none. */
function presetAttribute(color: CanvasColor | undefined): CanvasColor | undefined {
  return canvasPreset(color) === null ? undefined : color;
}

function oppositeSide(side: CanvasSide): CanvasSide {
  return ({ top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const)[side];
}

/** The topmost node under a canvas point (cards before groups), other than `except`. */
function nodeAt(nodes: readonly CanvasNode[], point: Point, except: string): CanvasNode | undefined {
  const spot = { x: point.x, y: point.y, width: 0.5, height: 0.5 };
  const under = drawingOrder(nodes).filter((node) => node.id !== except && intersects(rectOf(node), spot));
  return under.at(-1);
}

/** Short name of an edge end, for the edge's accessible name. */
function endName(node: CanvasNode | undefined, copy: ReturnType<typeof useDict>['canvas']): string {
  if (!node) return '';
  switch (node.type) {
    case 'text':
      return noteNameFromText(node.text).slice(0, 60) || copy.emptyCard;
    case 'file':
      return node.file.slice(node.file.lastIndexOf('/') + 1);
    case 'link':
      return linkHost(node.url);
    case 'group':
      return node.label || copy.untitledGroup;
  }
}

function nodeLabel(node: CanvasNode, copy: ReturnType<typeof useDict>['canvas']): string {
  switch (node.type) {
    case 'text': {
      const text = node.text.replace(/\s+/g, ' ').trim();
      return text ? `${copy.textNode}: ${text.slice(0, 120)}` : copy.emptyCard;
    }
    case 'file':
      return copy.fileNode.replace('{{name}}', node.file);
    case 'link':
      return copy.linkNode.replace('{{url}}', node.url);
    case 'group':
      return copy.groupNode.replace('{{label}}', node.label || copy.untitledGroup);
  }
}
