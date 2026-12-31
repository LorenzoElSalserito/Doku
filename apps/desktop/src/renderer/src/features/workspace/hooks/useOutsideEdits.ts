import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import { toVaultPath } from '../../links/vaultPaths.js';
import { useWorkspaceStore } from '../state/workspaceStore.js';
import { toDocumentSummary } from '../workspaceDocuments.js';

/**
 * Owns: bringing into the open tabs what something else wrote to their notes and canvases (an
 * assistant, a script, another program), while the vault at `root` is open.
 * Does not: touch a tab with unsaved edits. Its save joins the two texts (see `useAutosave`).
 */
export function useOutsideEdits(root: string | null): void {
  const { tabsRef, setTabs } = useWorkspaceStore();

  useEffect(() => {
    if (!root) return undefined;
    return window.doku.vault.onChange(({ added, changed, others = [] }) => {
      const written = new Set([...added, ...changed, ...others]);
      for (const { id, saveState, summary, document: shown } of tabsRef.current) {
        if (saveState !== 'saved' || !summary || !shown || !written.has(toVaultPath(shown.path, root) ?? '')) continue;
        void window.doku.documents
          .loadDocument(summary)
          .then((document) => {
            if (!document || document.content === shown.content) return;
            // At once, so no key is typed over the older text meanwhile.
            flushSync(() =>
              setTabs((tabs) =>
                tabs.map((tab) =>
                  tab.id === id && tab.saveState === 'saved' && tab.document?.content === shown.content
                    ? { ...tab, document, summary: toDocumentSummary(document) }
                    : tab,
                ),
              ),
            );
          })
          .catch(() => undefined);
      }
    });
  }, [root, setTabs, tabsRef]);
}
