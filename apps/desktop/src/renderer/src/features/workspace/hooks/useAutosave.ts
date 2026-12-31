import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { DocumentSession, Settings, SettingsPatch } from '@doku/application';
import type { Dictionary } from '../../../i18n/keys.js';
import { ipcErrorMessage } from '../../../ipcError.js';
import { useWorkspaceStore } from '../state/workspaceStore.js';
import type { SaveMode, SaveState, WorkspaceDocumentTab } from '../workspaceTypes.js';
import { logWorkspaceEvent, resolveDocumentSaveTitle } from '../workspaceDocuments.js';

interface AutosaveOptions {
  document: DocumentSession | null;
  saveState: SaveState;
  defaultMarkdownAppPrompt: Settings['defaultMarkdownAppPrompt'];
  dict: Dictionary;
  onUpdate: (patch: SettingsPatch) => Promise<void>;
  replaceActiveTabWithDocument: (document: DocumentSession, saveState?: SaveState, written?: DocumentSession) => void;
  addDocumentTab: (document: DocumentSession, state: Pick<WorkspaceDocumentTab, 'saveState' | 'errorMessage'>) => void;
  setActiveTabSaveState: (state: SaveState | ((tab: WorkspaceDocumentTab) => SaveState), tabId?: string) => void;
  setActiveTabErrorMessage: (message: string | null, tabId?: string) => void;
  /** A file was written to disk (`mode` tells a save from an autosave). */
  onSaved?: (path: string, mode: SaveMode) => void;
  /** Tells the person something about the save. */
  notify?: (message: string) => void;
}

/** Text that is only in this tab: waiting for its save, being saved, or left by a save that failed. */
function hasUnsavedText({ document, saveState }: WorkspaceDocumentTab): boolean {
  if (!document) return false;
  return saveState === 'dirty' || saveState === 'saving' || (saveState === 'error' && document.content !== document.savedContent);
}

/**
 * Owns: saving the active document (save, save as, 900 ms autosave, Ctrl+S /
 * Ctrl+Shift+S), a tab left before its autosave, and the one-time "default
 * Markdown app" prompt after a save.
 * Exposes: `saveDocument`, `saveAll` (every tab with unsaved text) and the
 * prompt state with its close handler.
 * Does not: track dirty state; the editor marks the tab dirty.
 */
export function useAutosave({
  document,
  saveState,
  defaultMarkdownAppPrompt,
  dict,
  onUpdate,
  replaceActiveTabWithDocument,
  addDocumentTab,
  setActiveTabSaveState,
  setActiveTabErrorMessage,
  onSaved,
  notify,
}: AutosaveOptions) {
  const { activeTabId, closingTab, tabs, tabsRef } = useWorkspaceStore();
  const [defaultAppPromptOpen, setDefaultAppPromptOpen] = useState(false);
  const defaultAppPromptRef = useRef(defaultMarkdownAppPrompt);
  const autosaveTimeoutRef = useRef<number | null>(null);
  // Read when a save ends, so a new callback each render does not restart the autosave timer.
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;
  const activeTabIdRef = useRef(activeTabId);
  activeTabIdRef.current = activeTabId;
  const closingTabRef = useRef(closingTab);
  closingTabRef.current = closingTab;

  useEffect(() => {
    defaultAppPromptRef.current = defaultMarkdownAppPrompt;
  }, [defaultMarkdownAppPrompt]);

  /** Tells the person something about a document, by name when another one is on screen. */
  const tell = useCallback(
    ({ id, title }: DocumentSession, text: string) => {
      const shown = tabsRef.current.find((tab) => tab.id === activeTabIdRef.current)?.document;
      notify?.(shown?.id === id ? text : `${title}: ${text}`);
    },
    [notify, tabsRef],
  );

  /** Writes a document. False when its text could not be saved. */
  const write = useCallback(
    async (document: DocumentSession, mode: SaveMode): Promise<boolean> => {
      const tabId = tabsRef.current.find((tab) => tab.document?.id === document.id)?.id ?? '';
      setActiveTabSaveState('saving', tabId);
      setActiveTabErrorMessage(null, tabId);
      logWorkspaceEvent('document-save-started', {
        mode,
        id: document.id,
        kind: document.kind,
        title: document.title,
        path: document.path,
        contentLength: document.content.length,
      });

      try {
        const result = await window.doku.documents.saveDocument({
          id: document.id,
          kind: document.kind,
          title: mode === 'autosave' ? document.title : resolveDocumentSaveTitle(document),
          path: document.path,
          content: document.content,
          mode,
          base: document.savedContent,
        });

        // Text typed while the file was written stays, and is saved next. At once: a key pressed in
        // between would be typed without the edits joined from the file, and a save would miss them.
        flushSync(() => replaceActiveTabWithDocument(result.document, 'saved', document));
        if (result.outsideEdit === 'kept') tell(result.document, dict.workspace.outsideEditKept);
        if (result.outsideEdit === 'replaced') tell(result.document, dict.workspace.outsideEditReplaced);
        if (result.document.kind === 'file' && result.document.path) onSavedRef.current?.(result.document.path, mode);
        await onUpdate({ launcher: result.launcher });
        if (
          mode !== 'autosave' &&
          result.document.kind === 'file' &&
          !defaultAppPromptRef.current.shown &&
          !defaultAppPromptRef.current.dismissed
        ) {
          const nextPrompt = {
            ...defaultAppPromptRef.current,
            shown: true,
          };
          defaultAppPromptRef.current = nextPrompt;
          await onUpdate({ defaultMarkdownAppPrompt: nextPrompt });
          setDefaultAppPromptOpen(true);
        }
        logWorkspaceEvent('document-save-completed', {
          mode,
          id: result.document.id,
          kind: result.document.kind,
          path: result.document.path,
        });
        return true;
      } catch (error: unknown) {
        const message = ipcErrorMessage(error, dict.workspace.editorErrorBody);
        if (message === 'Save operation canceled.') {
          // The text the tab has now: some may have been typed since the save was asked for.
          setActiveTabSaveState(({ document: now }) => (now?.path && now.content === now.savedContent ? 'saved' : 'dirty'), tabId);
          return false;
        }
        const open = tabsRef.current.find((tab) => tab.document?.id === document.id)?.document;
        if (!open || (open.content === open.savedContent && open.content !== document.content)) {
          // Closed, and maybe opened again, while it was being saved: its text is nowhere else.
          addDocumentTab(document, { saveState: 'error', errorMessage: message });
          notify?.(message);
          return false;
        }
        setActiveTabSaveState('error', tabId);
        setActiveTabErrorMessage(message, tabId);
        // The message of a tab shows only while the tab is on screen.
        if (activeTabIdRef.current !== tabId) tell(document, message);
        logWorkspaceEvent('document-save-failed', { mode, message });
        return false;
      }
    },
    [
      dict.workspace.editorErrorBody,
      dict.workspace.outsideEditKept,
      dict.workspace.outsideEditReplaced,
      addDocumentTab,
      notify,
      onUpdate,
      replaceActiveTabWithDocument,
      setActiveTabErrorMessage,
      setActiveTabSaveState,
      tabsRef,
      tell,
    ],
  );

  /** The last save of each document, while it runs. */
  const savesRef = useRef(new Map<string, Promise<boolean>>());
  /** The save of each document that starts when the running one ends. */
  const nextSavesRef = useRef(new Map<string, Promise<boolean>>());

  /** One save of a document at a time: the next one takes the document as the one before left it. */
  const save = useCallback(
    async (target: DocumentSession, mode: SaveMode): Promise<boolean> => {
      const { id } = target;
      const saves = savesRef.current;
      const nextSaves = nextSavesRef.current;
      const next = nextSaves.get(id);
      if (next && mode === 'autosave') return next;
      const before = saves.get(id);
      const current = before
        ? before.then(() => {
            nextSaves.delete(id);
            const left = tabsRef.current.find((tab) => tab.document?.id === id);
            // The person is saying whether to keep this text: a later save takes it if so.
            if (!left?.document || (mode === 'autosave' && closingTabRef.current?.id === left.id)) return true;
            return write(left.document, mode);
          })
        : write(target, mode);
      saves.set(id, current);
      if (before) nextSaves.set(id, current);
      const saved = await current;
      if (saves.get(id) === current) saves.delete(id);
      return saved;
    },
    [tabsRef, write],
  );

  const saveDocument = useCallback(
    async (mode: SaveMode) => {
      if (document) await save(document, mode);
    },
    [document, save],
  );

  /** Saves every tab with unsaved text, also what is typed meanwhile. False when some of it could not be saved. */
  const saveAll = useCallback(async (): Promise<boolean> => {
    const waiting = tabsRef.current.filter(hasUnsavedText);
    if (waiting.length === 0) return true;
    const saved = await Promise.all(
      waiting.map(({ document, saveState }) => (saveState === 'saving' && savesRef.current.get(document!.id)) || save(document!, 'autosave')),
    );
    return saved.every(Boolean) && saveAll();
  }, [save, tabsRef]);

  // Only the tab on screen waits for a pause in the typing. A tab that Doku asks about before closing it
  // waits for the answer: "close without saving" must find its text not saved.
  useEffect(() => {
    for (const tab of tabs) {
      if (tab.document && tab.id !== activeTabId && tab.id !== closingTab?.id && tab.saveState === 'dirty') void save(tab.document, 'autosave');
    }
  }, [activeTabId, closingTab, save, tabs]);

  const closing = closingTab !== null && closingTab.id === activeTabId;
  useEffect(() => {
    if (!document || saveState !== 'dirty' || closing) {
      return;
    }

    if (autosaveTimeoutRef.current) {
      window.clearTimeout(autosaveTimeoutRef.current);
    }

    autosaveTimeoutRef.current = window.setTimeout(() => {
      void saveDocument('autosave');
    }, 900);

    return () => {
      if (autosaveTimeoutRef.current) {
        window.clearTimeout(autosaveTimeoutRef.current);
      }
    };
  }, [closing, document, saveDocument, saveState]);

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      const usesPrimaryModifier = event.metaKey || event.ctrlKey;
      if (!usesPrimaryModifier || event.altKey || event.key.toLowerCase() !== 's') {
        return;
      }

      event.preventDefault();
      if (!event.repeat) void saveDocument(event.shiftKey ? 'saveAs' : 'save');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [saveDocument]);

  const closeDefaultAppPrompt = useCallback(
    ({ dontAskAgain }: { dontAskAgain: boolean }, openPreferences: boolean) => {
      const nextPrompt = {
        ...defaultAppPromptRef.current,
        dismissed: dontAskAgain,
        shown: true,
      };
      defaultAppPromptRef.current = nextPrompt;
      void onUpdate({ defaultMarkdownAppPrompt: nextPrompt });
      if (openPreferences) {
        void window.doku.system.openDefaultAppsPreferences();
      }
      setDefaultAppPromptOpen(false);
    },
    [onUpdate],
  );

  return { saveDocument, saveAll, defaultAppPromptOpen, closeDefaultAppPrompt };
}
