import { useCallback } from 'react';
import { moveViewState } from '../workspace/editorViewStates.js';
import { useWorkspaceStore } from '../workspace/state/workspaceStore.js';
import { resolveDocumentTabId, toDocumentSummary } from '../workspace/workspaceDocuments.js';
import { toHostPath } from './vaultPaths.js';

export interface LinkRewrites {
  /** Titles of open tabs among `paths` (vault-relative) with unsaved edits. */
  unsavedAmong: (paths: readonly string[]) => string[];
  /**
   * Reloads the open tabs of `paths` after the main process rewrote them, and
   * moves the tab of a renamed note to its new path.
   */
  reload: (paths: readonly string[], moved?: { from: string; to: string }) => Promise<void>;
}

/**
 * Keeps open tabs in step with files rewritten by link operations (PLAN
 * K2.4, K2.5). The operations refuse to run while an affected tab has unsaved
 * edits, so a reload never drops the user's text.
 */
export function useLinkRewrites(root: string | null): LinkRewrites {
  const { tabsRef, setTabs, setActiveTabId } = useWorkspaceStore();

  const unsavedAmong = useCallback(
    (paths: readonly string[]) => {
      if (!root) return [];
      const hostPaths = new Set(paths.map((path) => toHostPath(path, root)));
      return tabsRef.current
        .filter((tab) => tab.document?.path && hostPaths.has(tab.document.path))
        // A failed save ('error') still holds text the disk does not have.
        .filter((tab) => tab.saveState === 'dirty' || tab.saveState === 'saving' || tab.saveState === 'error')
        .map((tab) => tab.document?.title ?? tab.summary?.title ?? '');
    },
    [root, tabsRef],
  );

  const reload = useCallback(
    async (paths: readonly string[], moved?: { from: string; to: string }) => {
      if (!root) return;
      const targets = new Map<string, string>();
      for (const path of paths) targets.set(toHostPath(path, root), toHostPath(path, root));
      if (moved) targets.set(toHostPath(moved.from, root), toHostPath(moved.to, root));

      for (const tab of tabsRef.current) {
        const current = tab.document?.path;
        const next = current ? targets.get(current) : undefined;
        if (!current || !next) continue;
        const result = await window.doku.documents.openDocumentAtPath(next).catch(() => null);
        if (!result) continue;
        const id = resolveDocumentTabId(result.document);
        if (id !== tab.id) moveViewState(tab.document!.id, result.document.id);
        setTabs((list) =>
          list
            .filter((item) => item.id === tab.id || item.id !== id)
            .map((item) =>
              item.id === tab.id
                ? {
                    ...item,
                    id,
                    document: result.document,
                    summary: toDocumentSummary(result.document),
                    saveState: 'saved',
                    loadState: 'ready',
                    errorMessage: null,
                  }
                : item,
            ),
        );
        setActiveTabId((active) => (active === tab.id ? id : active));
      }
    },
    [root, setActiveTabId, setTabs, tabsRef],
  );

  return { unsavedAmong, reload };
}
