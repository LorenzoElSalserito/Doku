import {
  useMemo,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Icon, isMac } from '@doku/ui';
import type { WorkspaceNode } from '@doku/application';
import { isCanvasPath, isPdfPath } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';

interface WorkspaceExplorerProps {
  nodes: WorkspaceNode[];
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

  const normalizedExpanded = useMemo(() => {
    const initial: Record<string, boolean> = {};
    for (const node of nodes) {
      if (node.kind === 'directory') {
        initial[node.path] = expandedPaths[node.path] ?? true;
      }
    }
    return initial;
  }, [expandedPaths, nodes]);

  const toggle = (path: string) =>
    setExpandedPaths((current) => ({ ...current, [path]: !(current[path] ?? true) }));

  // Roving tabindex (WAI-ARIA tree): one Tab stop, arrows move inside.
  const visible = useMemo(() => visiblePaths(nodes, expandedPaths), [nodes, expandedPaths]);
  const tabStop =
    [focusedPath, activePath].find((path) => path && visible.includes(path)) ?? visible[0] ?? null;

  return (
    <>
      <div className="workspace-explorer__actions" aria-label={dict.workspace.workspaceExplorer.openFolder}>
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
        <p className="workspace-explorer__empty">{dict.workspace.workspaceExplorer.empty}</p>
      ) : (
        <div
          className="workspace-explorer"
          role="tree"
          aria-label={dict.workspace.workspaceExplorer.title}
          onKeyDown={(event) => handleTreeKeyDown(event, toggle)}
          {...(onMoveNote ? dropTarget(null, onMoveNote) : {})}
        >
          {nodes.map((node) => (
            <WorkspaceExplorerNode
              key={node.path}
              node={node}
              depth={0}
              activePath={activePath}
              expandedPaths={normalizedExpanded}
              tabStop={tabStop}
              onFocusPath={setFocusedPath}
              onToggle={toggle}
              onOpenFile={onOpenFile}
              onMoveNote={onMoveNote}
              canvases={canvases}
              onOpenPdf={onOpenPdf}
              onTrash={onTrash}
            />
          ))}
        </div>
      )}
    </>
  );
}

interface WorkspaceExplorerNodeProps {
  node: WorkspaceNode;
  depth: number;
  activePath?: string;
  expandedPaths: Record<string, boolean>;
  tabStop: string | null;
  onFocusPath: (path: string) => void;
  onToggle: (path: string) => void;
  onOpenFile: (path: string) => void;
  onMoveNote?: (filePath: string, folderPath: string | null) => void;
  canvases: boolean;
  onOpenPdf?: (path: string) => void;
  /** Delete on a focused file or folder moves it to the trash; true once it is there. */
  onTrash?: (path: string) => Promise<boolean>;
}

function WorkspaceExplorerNode({
  node,
  depth,
  activePath,
  expandedPaths,
  tabStop,
  onFocusPath,
  onToggle,
  onOpenFile,
  onMoveNote,
  canvases,
  onOpenPdf,
  onTrash,
}: WorkspaceExplorerNodeProps) {
  const dict = useDict();
  const isDirectory = node.kind === 'directory';
  const isCanvas = canvases && node.kind === 'other' && isCanvasPath(node.path);
  const isPdf = onOpenPdf !== undefined && node.kind === 'other' && isPdfPath(node.path);
  const isExpanded = isDirectory ? (expandedPaths[node.path] ?? true) : false;
  const isActive = activePath === node.path;
  const label = isCanvas
    ? dict.canvas.fileLabel
    : isPdf
      ? dict.pdf.fileLabel
      : resolveNodeLabel(node.kind, dict.workspace.workspaceExplorer);

  return (
    <div className="workspace-explorer__node">
      <button
        type="button"
        role="treeitem"
        aria-expanded={isDirectory ? isExpanded : undefined}
        aria-current={isActive ? 'page' : undefined}
        tabIndex={node.path === tabStop ? 0 : -1}
        data-path={node.path}
        onFocus={() => onFocusPath(node.path)}
        onKeyDown={
          onTrash
            ? (event) => {
                if (!isTrashKey(event)) return;
                event.preventDefault();
                event.stopPropagation();
                const neighbour = neighbourOf(event.currentTarget);
                void onTrash(node.path).then((moved) => {
                  if (moved) neighbour?.focus();
                });
              }
            : undefined
        }
        aria-keyshortcuts={onTrash ? (isMac() ? 'Meta+Backspace Delete' : 'Delete') : undefined}
        className={`workspace-explorer__item${isActive ? ' workspace-explorer__item--active' : ''}`}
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
          className={`workspace-explorer__chevron${isExpanded ? ' workspace-explorer__chevron--open' : ''}`}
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
            iconForNode(node.kind, isExpanded)
          )}
        </span>
        <span className="workspace-explorer__name">{node.name}</span>
      </button>

      {isDirectory && isExpanded && node.children?.length ? (
        <div role="group" className="workspace-explorer__children">
          {node.children.map((child) => (
            <WorkspaceExplorerNode
              key={child.path}
              node={child}
              depth={depth + 1}
              activePath={activePath}
              expandedPaths={expandedPaths}
              tabStop={tabStop}
              onFocusPath={onFocusPath}
              onToggle={onToggle}
              onOpenFile={onOpenFile}
              onMoveNote={onMoveNote}
              canvases={canvases}
              onOpenPdf={onOpenPdf}
              onTrash={onTrash}
            />
          ))}
        </div>
      ) : null}
    </div>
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

/** Paths of the tree items currently shown, in display order. */
function visiblePaths(nodes: WorkspaceNode[], expanded: Record<string, boolean>): string[] {
  const out: string[] = [];
  const walk = (list: WorkspaceNode[]) => {
    for (const node of list) {
      out.push(node.path);
      if (node.kind === 'directory' && (expanded[node.path] ?? true) && node.children) walk(node.children);
    }
  };
  walk(nodes);
  return out;
}

/**
 * WAI-ARIA tree keys: ↑ ↓ Home End move, → opens a folder or enters it,
 * ← closes it or goes to the parent. Enter and Space stay native (click).
 * Works on any tree whose rows carry `data-path` (the tag tree too).
 */
export function handleTreeKeyDown(event: KeyboardEvent<HTMLElement>, toggle: (path: string) => void): void {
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
        next = current.parentElement?.querySelector<HTMLElement>(':scope > [role="group"] [role="treeitem"]');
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

/** Keeps the keyboard in the tree: the item after the one leaving it (or the one before), to focus once it has gone. */
function neighbourOf(item: HTMLElement): HTMLElement | undefined {
  const tree = item.closest('[role="tree"]');
  if (!tree) return undefined;
  const items = [...tree.querySelectorAll<HTMLElement>('[role="treeitem"]')];
  const index = items.indexOf(item);
  const below = items.slice(index + 1).find((candidate) => !item.parentElement?.contains(candidate));
  return below ?? items[index - 1];
}
