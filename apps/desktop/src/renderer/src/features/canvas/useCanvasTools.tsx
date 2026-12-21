import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { canvasTexts, isCanvasPath } from '@doku/domain';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import type { PreviewLinks } from '../links/previewLinks.js';
import { CanvasEditor } from './CanvasEditor.js';
import { parseCanvasContent } from './canvasInteractions.js';
import { NewCanvasDialog } from './NewCanvasDialog.js';

interface CanvasToolsInput {
  /** Vault folder on disk; null without an open vault. */
  root: string | null;
  /** The open document: id (one editor per document), host path and text. */
  document: { id: string; path?: string; content: string } | null;
  /** Vault path of the open document, null outside the vault. */
  vaultPath: string | null;
  onContentChange: (content: string) => void;
  links: PreviewLinks | undefined;
  openNote: (path: string) => void;
  openHostFile: (path: string) => void;
  createEntry: (name: string, kind: 'canvas') => Promise<string>;
  notify: (message: string | null) => void;
}

export interface CanvasTools {
  /** True when the open document is a canvas and canvases are on. */
  active: boolean;
  /** The editor drawn instead of the Markdown panes; null for any other document. */
  editor: ReactNode;
  /** The dialog asking the name of a new canvas. */
  dialog: ReactNode;
  /** "New canvas" in the vault panel; absent when the feature is off. */
  create: (() => void) | undefined;
  handlers: Record<string, () => void>;
}

/** The text of a canvas's text nodes, whose links the preview resolves. */
export function canvasLinkText(content: string): string {
  const parsed = parseCanvasContent(content);
  return parsed.ok ? canvasTexts(parsed.canvas).join('\n\n') : '';
}

/** Canvases (PRD V2.14): `.canvas` files open in the canvas editor, behind the `canvas` flag. */
export function useCanvasTools({
  root,
  document,
  vaultPath,
  onContentChange,
  links,
  openNote,
  openHostFile,
  createEntry,
  notify,
}: CanvasToolsInput): CanvasTools {
  const enabled = useFeatureFlag('canvas');
  const active = enabled && Boolean(document?.path && isCanvasPath(document.path));

  const [asking, setAsking] = useState(false);
  const create = useCallback(() => setAsking(true), []);
  const dialog = (
    <NewCanvasDialog
      open={asking}
      onClose={() => setAsking(false)}
      onCreate={async (name) => {
        const path = await createEntry(name, 'canvas');
        setAsking(false);
        openHostFile(path);
      }}
    />
  );

  const editor =
    active && document?.path ? (
      <CanvasEditor
        key={document.id}
        path={document.path}
        vaultPath={vaultPath}
        vaultRoot={root}
        content={document.content}
        onChange={onContentChange}
        links={links}
        openNote={openNote}
        notify={notify}
      />
    ) : null;

  const vaultOpen = enabled && root !== null;
  const handlers = useMemo(() => {
    const list: Record<string, () => void> = {};
    if (vaultOpen) list['vault.newCanvas'] = create;
    return list;
  }, [vaultOpen, create]);
  return { active, editor, dialog: vaultOpen ? dialog : null, create: vaultOpen ? create : undefined, handlers };
}
