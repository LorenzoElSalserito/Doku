import { useCallback, useEffect, useMemo } from 'react';
import type { ConfirmOptions } from '@doku/ui';
import type { DocumentSession } from '@doku/application';
import type { Dictionary } from '../../../i18n/keys.js';
import { useWorkspaceStore } from '../state/workspaceStore.js';
import type { SaveState, WorkspaceDocumentTab } from '../workspaceTypes.js';
import {
  createDraftDocumentId,
  logWorkspaceEvent,
  reorderTabs,
  resolveDocumentTabId,
  toDocumentSummary,
} from '../workspaceDocuments.js';

/**
 * Owns: every change to the tab list (activate, close, reorder, replace) and
 * the tab keyboard shortcuts (Ctrl+Tab, Ctrl+W, Ctrl+1…9).
 * Exposes: the active tab and its document plus setters scoped to it.
 * Does not: load or save documents from disk.
 */
export function useDocumentTabs(
  tabLabels: Dictionary['workspace']['tabs'],
  confirm: (options: ConfirmOptions) => Promise<boolean>,
) {
  const {
    tabs,
    activeTabId,
    tabsRef,
    navigationRef,
    setTabs,
    setActiveTabId,
    setActiveSummary,
    setDraftRequestId,
    setNoticeMessage,
  } = useWorkspaceStore();

  const activeTab = useMemo(
    () => tabs.find((tab) => tab.id === activeTabId) ?? null,
    [activeTabId, tabs],
  );

  const updateActiveTab = useCallback(
    (updater: (tab: WorkspaceDocumentTab) => WorkspaceDocumentTab) => {
      setTabs((current) => current.map((tab) => (tab.id === activeTabId ? updater(tab) : tab)));
    },
    [activeTabId, setTabs],
  );

  const setActiveTabDocument = useCallback(
    (updater: DocumentSession | ((current: DocumentSession | null) => DocumentSession | null)) => {
      updateActiveTab((tab) => {
        const nextDocument = typeof updater === 'function' ? updater(tab.document) : updater;
        return {
          ...tab,
          document: nextDocument,
          summary: toDocumentSummary(nextDocument),
        };
      });
    },
    [updateActiveTab],
  );

  /**
   * An edit of the active document, read against the latest state (not the
   * last render, which can lag behind typing): the tab turns dirty unless
   * `edit` returns the document itself.
   */
  const editActiveTabDocument = useCallback(
    (edit: (current: DocumentSession) => DocumentSession) => {
      setTabs((current) => {
        let changed = false;
        const next = current.map((tab) => {
          if (tab.id !== activeTabId || !tab.document) return tab;
          const document = edit(tab.document);
          if (document === tab.document) return tab;
          changed = true;
          return { ...tab, document, summary: toDocumentSummary(document), saveState: 'dirty' as const };
        });
        return changed ? next : current;
      });
    },
    [activeTabId, setTabs],
  );

  const setActiveTabSaveState = useCallback(
    (nextState: SaveState) => {
      updateActiveTab((tab) => ({ ...tab, saveState: nextState }));
    },
    [updateActiveTab],
  );

  const setActiveTabErrorMessage = useCallback(
    (nextMessage: string | null) => {
      updateActiveTab((tab) => ({ ...tab, errorMessage: nextMessage }));
    },
    [updateActiveTab],
  );

  const activateDocumentTab = useCallback(
    (nextDocument: DocumentSession, nextSaveState: SaveState = 'saved') => {
      const tabId = resolveDocumentTabId(nextDocument);
      setTabs((current) => {
        const existingIndex = current.findIndex((tab) => tab.id === tabId);
        const nextTab: WorkspaceDocumentTab = {
          id: tabId,
          document: nextDocument,
          summary: toDocumentSummary(nextDocument),
          saveState: nextSaveState,
          loadState: 'ready',
          errorMessage: null,
        };

        if (existingIndex === -1) {
          return [...current, nextTab];
        }

        return current.map((tab, index) => (index === existingIndex ? nextTab : tab));
      });
      setActiveTabId(tabId);
    },
    [setActiveTabId, setTabs],
  );

  /** A document in a new tab behind the active one; a tab it already has stays as it is. */
  const addDocumentTab = useCallback(
    (nextDocument: DocumentSession) => {
      const tabId = resolveDocumentTabId(nextDocument);
      setTabs((current) =>
        current.some((tab) => tab.id === tabId)
          ? current
          : [
              ...current,
              {
                id: tabId,
                document: nextDocument,
                summary: toDocumentSummary(nextDocument),
                saveState: 'saved',
                loadState: 'ready',
                errorMessage: null,
              },
            ],
      );
    },
    [setTabs],
  );

  /**
   * `written`, after a save: the document as it went to disk. Text typed
   * meanwhile is already queued in the tabs (maybe not rendered yet, so this
   * reads it inside the update): it stays, and the tab stays dirty.
   */
  const replaceActiveTabWithDocument = useCallback(
    (nextDocument: DocumentSession, nextSaveState: SaveState = 'saved', written?: DocumentSession) => {
      const nextTabId = resolveDocumentTabId(nextDocument);
      const tabFor = (document: DocumentSession, saveState: SaveState): WorkspaceDocumentTab => ({
        id: nextTabId,
        document,
        summary: toDocumentSummary(document),
        saveState,
        loadState: 'ready',
        errorMessage: null,
      });

      setTabs((current) => {
        const typed = written ? current.find((tab) => tab.document?.id === written.id)?.document : null;
        const nextTab =
          written && typed && typed.content !== written.content
            ? tabFor({ ...nextDocument, title: typed.title, content: typed.content, snippet: typed.snippet }, 'dirty')
            : tabFor(nextDocument, nextSaveState);
        const activeIndex = current.findIndex((tab) => tab.id === activeTabId);
        const existingIndex = current.findIndex((tab) => tab.id === nextTabId);

        if (existingIndex !== -1) {
          return current
            .map((tab, index) => (index === existingIndex ? nextTab : tab))
            .filter((tab, index) => index !== activeIndex || tab.id === nextTabId);
        }

        if (activeIndex !== -1) {
          return current.map((tab, index) => (index === activeIndex ? nextTab : tab));
        }

        return [...current, nextTab];
      });
      setActiveTabId(nextTabId);
    },
    [activeTabId, setActiveTabId, setTabs],
  );

  /**
   * The user picked a tab: any pending open request has been served, so it
   * is dropped. Otherwise a later re-run of the document loader would bring
   * the last opened document back to the front (or reopen a closed one).
   */
  const clearOpenRequests = useCallback(() => {
    // A request still loading must finish: dropping it would cancel the load.
    if (tabsRef.current.some((tab) => tab.loadState === 'loading')) return;
    setActiveSummary(null);
    setDraftRequestId(null);
  }, [setActiveSummary, setDraftRequestId, tabsRef]);

  const handleActivateTab = useCallback(
    (tabId: string) => {
      navigationRef.current += 1;
      clearOpenRequests();
      setActiveTabId(tabId);
      setNoticeMessage(null);
      logWorkspaceEvent('document-tab-activated', { tabId });
    },
    [clearOpenRequests, navigationRef, setActiveTabId, setNoticeMessage],
  );

  const handleCloseTab = useCallback(
    async (tabId: string) => {
      const closingTab = tabsRef.current.find((tab) => tab.id === tabId);
      if (!closingTab) {
        return;
      }
      navigationRef.current += 1;

      if (
        closingTab.saveState === 'dirty' &&
        !(await confirm({
          title: tabLabels.closeDirtyTitle,
          message: tabLabels.closeDirtyConfirm,
          confirmLabel: tabLabels.closeDirtyAction,
          cancelLabel: tabLabels.closeDirtyCancel,
          tone: 'danger',
        }))
      ) {
        return;
      }

      const currentTabs = tabsRef.current;
      const remainingTabs = currentTabs.filter((tab) => tab.id !== tabId);
      if (remainingTabs.length === 0) {
        setActiveSummary(null);
        setDraftRequestId(createDraftDocumentId());
      } else {
        clearOpenRequests();
        if (tabId === activeTabId) {
          setActiveTabId(nextTabAfterClose(currentTabs, tabId));
        }
      }

      setTabs(remainingTabs);
      setNoticeMessage(null);
      logWorkspaceEvent('document-tab-closed', { tabId });
    },
    [
      activeTabId,
      clearOpenRequests,
      setActiveSummary,
      setActiveTabId,
      setDraftRequestId,
      setNoticeMessage,
      setTabs,
      confirm,
      navigationRef,
      tabLabels,
      tabsRef,
    ],
  );

  /**
   * Closes several tabs at once, without asking: their files are gone (moved to the trash), so
   * only clean tabs are passed. One update, so none of them is left open by a later one.
   */
  const handleCloseTabs = useCallback(
    (tabIds: readonly string[]) => {
      const closing = new Set(tabIds);
      const currentTabs = tabsRef.current;
      const remainingTabs = currentTabs.filter((tab) => !closing.has(tab.id));
      if (remainingTabs.length === currentTabs.length) return;
      if (remainingTabs.length === 0) {
        setActiveSummary(null);
        setDraftRequestId(createDraftDocumentId());
      } else {
        clearOpenRequests();
        if (activeTabId !== null && closing.has(activeTabId)) {
          let list: readonly { id: string }[] = currentTabs;
          let next: string | null = activeTabId;
          while (next !== null && closing.has(next)) {
            const closed: string = next;
            next = nextTabAfterClose(list, closed);
            list = list.filter((tab) => tab.id !== closed);
          }
          setActiveTabId(next);
        }
      }
      setTabs(remainingTabs);
      setNoticeMessage(null);
      logWorkspaceEvent('document-tabs-closed', { count: currentTabs.length - remainingTabs.length });
    },
    [activeTabId, clearOpenRequests, setActiveSummary, setActiveTabId, setDraftRequestId, setNoticeMessage, setTabs, tabsRef],
  );

  const handleReorderTabs = useCallback(
    (fromId: string, toId: string) => {
      if (fromId === toId) {
        return;
      }

      setTabs((current) => reorderTabs(current, fromId, toId));
      logWorkspaceEvent('document-tabs-reordered', { fromId, toId });
    },
    [setTabs],
  );

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      const usesPrimaryModifier = event.metaKey || event.ctrlKey;
      if (!usesPrimaryModifier || event.altKey || tabsRef.current.length === 0) {
        return;
      }

      const currentTabs = tabsRef.current;
      const activeIndex = currentTabs.findIndex((tab) => tab.id === activeTabId);
      const normalizedKey = event.key.toLowerCase();

      if (normalizedKey === 'tab') {
        event.preventDefault();
        const direction = event.shiftKey ? -1 : 1;
        const baseIndex = activeIndex === -1 ? 0 : activeIndex;
        const nextIndex = (baseIndex + direction + currentTabs.length) % currentTabs.length;
        const nextTab = currentTabs[nextIndex];
        if (nextTab) {
          handleActivateTab(nextTab.id);
        }
        return;
      }

      if (normalizedKey === 'w') {
        if (!activeTabId) {
          return;
        }

        event.preventDefault();
        void handleCloseTab(activeTabId);
        return;
      }

      if (!event.shiftKey && /^[1-9]$/.test(event.key)) {
        const tabIndex = Number.parseInt(event.key, 10) - 1;
        const nextTab = currentTabs[tabIndex];
        if (!nextTab) {
          return;
        }

        event.preventDefault();
        handleActivateTab(nextTab.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeTabId, handleActivateTab, handleCloseTab, tabsRef]);

  return {
    activeTab,
    document: activeTab?.document ?? null,
    saveState: activeTab?.saveState ?? ('saved' as SaveState),
    loadState: activeTab?.loadState ?? 'loading',
    errorMessage: activeTab?.errorMessage ?? null,
    setActiveTabDocument,
    editActiveTabDocument,
    setActiveTabSaveState,
    setActiveTabErrorMessage,
    activateDocumentTab,
    addDocumentTab,
    replaceActiveTabWithDocument,
    handleActivateTab,
    handleCloseTab,
    handleCloseTabs,
    handleReorderTabs,
  };
}

export type DocumentTabsControls = ReturnType<typeof useDocumentTabs>;

/**
 * Tab that becomes active when `closedId` (the active one) closes: the
 * neighbour on the right, else the one on the left, as in a browser.
 */
export function nextTabAfterClose(
  tabs: readonly { id: string }[],
  closedId: string,
): string | null {
  const index = tabs.findIndex((tab) => tab.id === closedId);
  if (index === -1) return tabs.at(-1)?.id ?? null;
  return tabs[index + 1]?.id ?? tabs[index - 1]?.id ?? null;
}
