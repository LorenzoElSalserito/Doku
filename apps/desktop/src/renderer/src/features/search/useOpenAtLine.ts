/**
 * Opens a vault note at a line (PRD V2.9: "Invio apre al punto giusto").
 *
 * Owns: the line waiting for its note to become the active document.
 * Exposes: `openAt(path, line?)`.
 * Does not: open files (the workspace's `openNote` does). In the editor the
 * caret goes to the line; in the preview alone, the block showing that line's
 * text scrolls into the middle of the view.
 */
import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { WorkspaceViewMode } from '@doku/schemas';
import type { MonacoEditorHandle } from '../workspace/MonacoEditor.js';
import { stripMarkdown } from '../workspace/workspaceDocuments.js';
import { toHostPath } from '../links/vaultPaths.js';

interface OpenAtLineOptions {
  root: string | null;
  documentPath: string | undefined;
  content: string;
  viewMode: WorkspaceViewMode;
  openNote: (path: string) => void;
  editorRef: RefObject<MonacoEditorHandle | null>;
  previewRef: RefObject<HTMLElement | null>;
}

/** The preview block whose text contains `needle`, if any. */
function findInPreview(preview: HTMLElement, needle: string): HTMLElement | null {
  const walker = preview.ownerDocument.createTreeWalker(preview, NodeFilter.SHOW_ELEMENT);
  let best: HTMLElement | null = null;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node as HTMLElement;
    if (!element.textContent?.replace(/\s+/g, ' ').includes(needle)) continue;
    best = element; // Keep descending: the innermost block wins.
  }
  return best;
}

export function useOpenAtLine({
  root,
  documentPath,
  content,
  viewMode,
  openNote,
  editorRef,
  previewRef,
}: OpenAtLineOptions) {
  const pendingRef = useRef<{ path: string; line: number } | null>(null);
  const stateRef = useRef({ content, viewMode });
  stateRef.current = { content, viewMode };

  const reveal = useCallback(
    (line: number) => {
      // Two frames: the editor and the preview have taken the new text.
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => {
          const { content: text, viewMode: mode } = stateRef.current;
          if (mode !== 'preview' && editorRef.current) {
            editorRef.current.revealLine(line);
            return;
          }
          const needle = stripMarkdown(text.split('\n')[line] ?? '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 60);
          const target =
            needle && previewRef.current ? findInPreview(previewRef.current, needle) : null;
          target?.scrollIntoView({ block: 'center' });
        }),
      );
    },
    [editorRef, previewRef],
  );

  useEffect(() => {
    const pending = pendingRef.current;
    if (!pending || pending.path !== documentPath) return;
    pendingRef.current = null;
    reveal(pending.line);
  }, [documentPath, content, reveal]);

  return useCallback(
    (path: string, line?: number) => {
      const hostPath = root ? toHostPath(path, root) : null;
      if (line !== undefined && hostPath === documentPath) {
        reveal(line);
        return;
      }
      pendingRef.current = line !== undefined && hostPath ? { path: hostPath, line } : null;
      openNote(path);
    },
    [root, documentPath, openNote, reveal],
  );
}
