import {
  Fragment,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { Icon, isMac } from '@doku/ui';
import type { WorkspaceNode } from '@doku/application';
import { isCanvasPath, isPdfPath } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';

interface WorkspaceExplorerProps {
  nodes: WorkspaceNode[];
  /** The folder could not be read: said in the place of the list. */
  unreadable?: boolean;
  activePath?: string;
  onOpenFile: (path: string) => void;
  onCreateFile: () => void;
  onCreateFolder: () => void;
  /**
   * Drop of a note on a folder (host paths; `null` folder for the root). When
   * present, notes can be dragged; the caller confirms the move (PLAN K2.5).
   */
  onMoveNote?: (filePath: string, folderPath: string | null) => void;
  /** Canvases on (PRD V2.14): `.canvas` files open, and a button creates one. */
  onCreateCanvas?: () => void;
  /** PDFs on (PRD V2.15): `.pdf` files open in the viewer. */
  onOpenPdf?: (path: string) => void;
  /** Delete on a focused file or folder moves it to the trash; true once it is there. */
  onTrash?: (path: string) => Promise<boolean>;
}

const NOTE_DRAG_TYPE = 'application/x-doku-note';

export function WorkspaceExplorer({
  nodes,
  unreadable = false,
  activePath,
  onOpenFile,
  onCreateFile,
  onCreateFolder,
  onMoveNote,
  onCreateCanvas,
  onOpenPdf,
  onTrash,
}: WorkspaceExplorerProps) {
  const canvases = onCreateCanvas !== undefined;
  const dict = useDict();
  const [expandedPaths, setExpandedPaths] = useState<Record<string, boolean>>({});
  const [focusedPath, setFocusedPath] = useState<string | null>(null);
  const treeRef = useRef<HTMLDivElement | null>(null);
  const pendingFocus = useRef<string | null>(null);

  const toggle = (path: string) =>
    setExpandedPaths((current) => ({ ...current, [path]: !(current[path] ?? true) }));

  const rows = useMemo(() => treeRows(nodes, expandedPaths), [nodes, expandedPaths]);
  const indexOf = useMemo(() => new Map(rows.map((row, index) => [row.node.path, index])), [rows]);
  const { first, last, pitch } = useRowWindow(treeRef, rows.length);

  // Roving tabindex (WAI-ARIA tree): one Tab stop, arrows move inside.
  const tabStop =
    [focusedPath, activePath].find((path) => path && indexOf.has(path)) ??
    rows[0]?.node.path ??
    null;
  // The rows drawn: the window, plus the Tab stop wherever it is, so Tab always enters the tree
  // and the focused row is never unmounted while it scrolls away.
  const tabIndex = tabStop === null ? undefined : indexOf.get(tabStop);
  const drawn = Array.from({ length: last - first }, (_, offset) => first + offset);
  if (tabIndex !== undefined && (tabIndex < first || tabIndex >= last)) drawn.push(tabIndex);
  drawn.sort((a, b) => a - b);
  const drawnEnd = (drawn.at(-1) ?? -1) + 1;

  const rowElement = (path: string) =>
    treeRef.current?.querySelector<HTMLElement>(`[data-path="${CSS.escape(path)}"]`);

  /** Focuses a row, scrolling it into the drawn window first when it is not there yet. */
  const focusRow = (path: string) => {
    setFocusedPath(path);
    const tree = treeRef.current;
    const item = rowElement(path);
    if (item) {
      item.focus();
      return;
    }
    const index = indexOf.get(path);
    if (!tree || index === undefined) return;
    pendingFocus.current = path;
    tree.scrollTop = Math.max(0, index * pitch - tree.clientHeight / 2);
  };

  useLayoutEffect(() => {
    const path = pendingFocus.current;
    if (!path) return;
    const item = rowElement(path);
    if (!item) return;
    pendingFocus.current = null;
    item.focus();
  });

  const onTreeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = (event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]')?.dataset
      .path;
    const index = current === undefined ? undefined : indexOf.get(current);
    if (index === undefined) return;
    const row = rows[index]!;
    const directory = row.node.kind === 'directory';
    let next: TreeRow | undefined;
    switch (event.key) {
      case 'ArrowDown':
        next = rows[index + 1];
        break;
      case 'ArrowUp':
        next = rows[index - 1];
        break;
      case 'Home':
        next = rows[0];
        break;
      case 'End':
        next = rows.at(-1);
        break;
      case 'ArrowRight':
        if (directory && !row.expanded) toggle(row.node.path);
        else if (directory && rows[index + 1]?.parent === row.node.path) next = rows[index + 1];
        break;
      case 'ArrowLeft':
        if (directory && row.expanded) toggle(row.node.path);
        else if (row.parent !== null) next = rows[indexOf.get(row.parent) ?? -1];
        break;
      default:
        return;
    }
    event.preventDefault();
    if (next) focusRow(next.node.path);
  };

  /** Moves a row to the trash, then keeps the keyboard on the row below it (or above). */
  const trash = onTrash
    ? (path: string) => {
        const index = indexOf.get(path) ?? -1;
        const depth = rows[index]?.depth ?? 0;
        const below = rows.slice(index + 1).find((row) => row.depth <= depth);
        const neighbour = (below ?? rows[index - 1])?.node.path;
        void onTrash(path).then((moved) => {
          if (moved && neighbour) focusRow(neighbour);
        });
      }
    : undefined;

  return (
    <>
      <div
        className="workspace-explorer__actions"
        aria-label={dict.workspace.workspaceExplorer.openFolder}
      >
        <button type="button" className="workspace-explorer__action" onClick={onCreateFile}>
          <Icon name="file-earmark-plus" size={14} />
          <span>{dict.workspace.workspaceExplorer.newFile}</span>
        </button>
        <button type="button" className="workspace-explorer__action" onClick={onCreateFolder}>
          <Icon name="folder-plus" size={14} />
          <span>{dict.workspace.workspaceExplorer.newFolder}</span>
        </button>
        {onCreateCanvas ? (
          <button type="button" className="workspace-explorer__action" onClick={onCreateCanvas}>
            <Icon name="easel2" size={14} />
            <span>{dict.canvas.newCanvas}</span>
          </button>
        ) : null}
      </div>

      {nodes.length === 0 ? (
        <p className="workspace-explorer__empty">{unreadable ? dict.workspace.workspaceExplorer.unreadable : dict.workspace.workspaceExplorer.empty}</p>
      ) : (
        <div
          ref={treeRef}
          className="workspace-explorer"
          role="tree"
          aria-label={dict.workspace.workspaceExplorer.title}
          onKeyDown={onTreeKeyDown}
          {...(onMoveNote ? dropTarget(null, onMoveNote) : {})}
        >
          {drawn.map((index, position) => {
            const row = rows[index]!;
            const gap = index - (position === 0 ? 0 : drawn[position - 1]! + 1);
            return (
              <Fragment key={row.node.path}>
                {gap > 0 ? <div aria-hidden="true" style={{ height: gap * pitch }} /> : null}
                <WorkspaceExplorerRow
                  row={row}
                  active={activePath === row.node.path}
                  tabStop={tabStop === row.node.path}
                  onFocusPath={setFocusedPath}
                  onToggle={toggle}
                  onOpenFile={onOpenFile}
                  onMoveNote={onMoveNote}
                  canvases={canvases}
                  onOpenPdf={onOpenPdf}
                  onTrash={trash}
                />
              </Fragment>
            );
          })}
          {drawnEnd < rows.length ? (
            <div aria-hidden="true" style={{ height: (rows.length - drawnEnd) * pitch }} />
          ) : null}
        </div>
      )}
    </>
  );
}

/** One shown row of the tree, flattened: its depth and its place among its siblings. */
interface TreeRow {
  node: WorkspaceNode;
  depth: number;
  /** Path of the folder it sits in; null at the root. */
  parent: string | null;
  expanded: boolean;
  setSize: number;
  position: number;
}

/** The rows shown, in display order: folders are open unless closed by hand. */
function treeRows(nodes: WorkspaceNode[], expanded: Record<string, boolean>): TreeRow[] {
  const out: TreeRow[] = [];
  const walk = (list: WorkspaceNode[], depth: number, parent: string | null) => {
    list.forEach((node, index) => {
      const open = node.kind === 'directory' && (expanded[node.path] ?? true);
      out.push({ node, depth, parent, expanded: open, setSize: list.length, position: index + 1 });
      if (open && node.children) walk(node.children, depth + 1, node.path);
    });
  };
  walk(nodes, 0, null);
  return out;
}

/** Trees shorter than this draw every row; longer ones only the rows in view. */
const WINDOW_FROM = 200;
const OVERSCAN = 20;
const DEFAULT_PITCH = 30;

/**
 * The rows of a long tree to draw: those in the scrolled view plus a margin,
 * measured from the tree's own scroll box and the height of a drawn row (which
 * follows the app zoom). Short trees, and trees not laid out yet, draw all.
 */
function useRowWindow(treeRef: RefObject<HTMLDivElement | null>, count: number) {
  const [view, setView] = useState({ top: 0, height: 0, pitch: DEFAULT_PITCH });
  const windowed = count >= WINDOW_FROM;

  useLayoutEffect(() => {
    const tree = treeRef.current;
    if (!windowed || !tree) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const row = tree.querySelector<HTMLElement>('[role="treeitem"]');
      const pitch = row?.offsetHeight || DEFAULT_PITCH;
      setView((current) =>
        current.top === tree.scrollTop &&
        current.height === tree.clientHeight &&
        current.pitch === pitch
          ? current
          : { top: tree.scrollTop, height: tree.clientHeight, pitch },
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    tree.addEventListener('scroll', schedule, { passive: true });
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    resize?.observe(tree);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      tree.removeEventListener('scroll', schedule);
      resize?.disconnect();
    };
  }, [treeRef, windowed]);

  if (!windowed) return { first: 0, last: count, pitch: view.pitch };
  // Before the first measure (or while the panel is hidden) the window's height stands in for the tree's.
  const height = view.height || window.innerHeight;
  const first = Math.max(0, Math.floor(view.top / view.pitch) - OVERSCAN);
  const last = Math.min(count, Math.ceil((view.top + height) / view.pitch) + OVERSCAN);
  return { first, last, pitch: view.pitch };
}

interface WorkspaceExplorerRowProps {
  row: TreeRow;
  active: boolean;
  tabStop: boolean;
  onFocusPath: (path: string) => void;
  onToggle: (path: string) => void;
  onOpenFile: (path: string) => void;
  onMoveNote?: (filePath: string, folderPath: string | null) => void;
  canvases: boolean;
  onOpenPdf?: (path: string) => void;
  /** Delete on a focused file or folder moves it to the trash. */
  onTrash?: (path: string) => void;
}

function WorkspaceExplorerRow({
  row,
  active,
  tabStop,
  onFocusPath,
  onToggle,
  onOpenFile,
  onMoveNote,
  canvases,
  onOpenPdf,
  onTrash,
}: WorkspaceExplorerRowProps) {
  const dict = useDict();
  const { node, depth, expanded } = row;
  const isDirectory = node.kind === 'directory';
  const isCanvas = canvases && node.kind === 'other' && isCanvasPath(node.path);
  const isPdf = onOpenPdf !== undefined && node.kind === 'other' && isPdfPath(node.path);
  const label = isCanvas
    ? dict.canvas.fileLabel
    : isPdf
      ? dict.pdf.fileLabel
      : resolveNodeLabel(node.kind, dict.workspace.workspaceExplorer);

  return (
    <button
      type="button"
      role="treeitem"
      aria-level={depth + 1}
      aria-setsize={row.setSize}
      aria-posinset={row.position}
      aria-expanded={isDirectory ? expanded : undefined}
      aria-current={active ? 'page' : undefined}
      tabIndex={tabStop ? 0 : -1}
      data-path={node.path}
      onFocus={() => onFocusPath(node.path)}
      onKeyDown={
        onTrash
          ? (event) => {
              if (!isTrashKey(event)) return;
              event.preventDefault();
              event.stopPropagation();
              onTrash(node.path);
            }
          : undefined
      }
      aria-keyshortcuts={onTrash ? (isMac() ? 'Meta+Backspace Delete' : 'Delete') : undefined}
      className={`workspace-explorer__item${active ? ' workspace-explorer__item--active' : ''}`}
      style={{ '--explorer-depth': depth } as CSSProperties}
      onClick={() => {
        if (isDirectory) {
          onToggle(node.path);
          return;
        }

        if (node.kind === 'markdown' || isCanvas) {
          onOpenFile(node.path);
        } else if (isPdf) {
          onOpenPdf(node.path);
        }
      }}
      title={`${label}: ${node.name}`}
      draggable={onMoveNote && node.kind === 'markdown' ? true : undefined}
      onDragStart={
        onMoveNote && node.kind === 'markdown'
          ? (event) => {
              event.dataTransfer.setData(NOTE_DRAG_TYPE, node.path);
              // Moved onto a folder, or copied onto a canvas.
              event.dataTransfer.effectAllowed = 'copyMove';
            }
          : undefined
      }
      {...(onMoveNote && isDirectory ? dropTarget(node.path, onMoveNote) : {})}
    >
      <span
        className={`workspace-explorer__chevron${expanded ? ' workspace-explorer__chevron--open' : ''}`}
        aria-hidden="true"
      >
        {isDirectory ? <Icon name="chevron-right" size={10} /> : null}
      </span>
      <span className="workspace-explorer__icon" aria-hidden="true">
        {isCanvas ? (
          <Icon name="easel2" size={14} />
        ) : isPdf ? (
          <Icon name="file-earmark-pdf" size={14} />
        ) : (
          iconForNode(node.kind, expanded)
        )}
      </span>
      <span className="workspace-explorer__name">{node.name}</span>
    </button>
  );
}

/** Drag-over and drop handlers of a folder (or of the tree, for the root). */
function dropTarget(
  folderPath: string | null,
  onMoveNote: (filePath: string, folderPath: string | null) => void,
): {
  onDragOver: (event: DragEvent<HTMLElement>) => void;
  onDragLeave: (event: DragEvent<HTMLElement>) => void;
  onDrop: (event: DragEvent<HTMLElement>) => void;
} {
  return {
    onDragOver: (event) => {
      if (!event.dataTransfer.types.includes(NOTE_DRAG_TYPE)) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = 'move';
      event.currentTarget.classList.add('workspace-explorer--drop');
    },
    onDragLeave: (event) => event.currentTarget.classList.remove('workspace-explorer--drop'),
    onDrop: (event) => {
      event.currentTarget.classList.remove('workspace-explorer--drop');
      const filePath = event.dataTransfer.getData(NOTE_DRAG_TYPE);
      if (!filePath) return;
      event.preventDefault();
      event.stopPropagation();
      onMoveNote(filePath, folderPath);
    },
  };
}

function iconForNode(kind: WorkspaceNode['kind'], isExpanded: boolean): ReactNode {
  if (kind === 'directory') {
    return <Icon name={isExpanded ? 'folder2-open' : 'folder'} size={14} />;
  }
  if (kind === 'markdown') {
    return <Icon name="file-earmark-text" size={14} />;
  }
  if (kind === 'asset') {
    return <Icon name="file-earmark-image" size={14} />;
  }
  return <Icon name="file-earmark" size={14} />;
}

function resolveNodeLabel(
  kind: WorkspaceNode['kind'],
  dict: ReturnType<typeof useDict>['workspace']['workspaceExplorer'],
): string {
  switch (kind) {
    case 'directory':
      return dict.directory;
    case 'markdown':
      return dict.markdown;
    case 'asset':
      return dict.asset;
    default:
      return dict.other;
  }
}

/**
 * WAI-ARIA tree keys for a nested tree (the tag tree): ↑ ↓ Home End move, →
 * opens a folder or enters it, ← closes it or goes to the parent. Enter and
 * Space stay native (click). Rows carry `data-path`; children sit in a group.
 */
export function handleTreeKeyDown(
  event: KeyboardEvent<HTMLElement>,
  toggle: (path: string) => void,
): void {
  const current = (event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]');
  if (!current) return;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="treeitem"]')];
  const index = items.indexOf(current);
  const expanded = current.getAttribute('aria-expanded');
  const path = current.dataset.path ?? '';
  let next: HTMLElement | null | undefined;

  switch (event.key) {
    case 'ArrowDown':
      next = items[index + 1];
      break;
    case 'ArrowUp':
      next = items[index - 1];
      break;
    case 'Home':
      next = items[0];
      break;
    case 'End':
      next = items.at(-1);
      break;
    case 'ArrowRight':
      if (expanded === 'false') toggle(path);
      else if (expanded === 'true')
        next = current.parentElement?.querySelector<HTMLElement>(
          ':scope > [role="group"] [role="treeitem"]',
        );
      break;
    case 'ArrowLeft':
      if (expanded === 'true') toggle(path);
      else
        next = current
          .closest('[role="group"]')
          ?.parentElement?.querySelector<HTMLElement>(':scope > [role="treeitem"]');
      break;
    default:
      return;
  }
  event.preventDefault();
  next?.focus();
}

/** Delete moves a tree item to the trash; on macOS, whose laptops have no Delete key, Cmd+Backspace too. */
function isTrashKey(event: KeyboardEvent): boolean {
  if (event.altKey || event.shiftKey || event.ctrlKey) return false;
  if (event.key === 'Delete') return !event.metaKey;
  return event.key === 'Backspace' && event.metaKey && isMac();
}
