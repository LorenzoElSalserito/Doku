import {
  createContext,
  createElement,
  useContext,
  useMemo,
  useReducer,
  useRef,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import type { DocumentSummary } from '@doku/application';
import type { WorkspaceDocumentTab } from '../workspaceTypes.js';
import { createDraftDocumentId } from '../workspaceDocuments.js';
import { handOverDraft } from './handOverDraft.js';

/**
 * Owns: the open tabs, the active tab id, the pending open request (summary or
 * new draft), the question about closing a tab without saving, the session-restore
 * flag and the editor notice.
 * Exposes: the state plus stable setters with `useState` semantics (value or
 * updater; equal values do not re-render), `tabsRef` for event handlers (the
 * tabs with every edit so far, also those not drawn yet: text typed a moment
 * ago counts as unsaved when its tab or the window closes), and
 * `navigationRef`, a count of the user's choices of what to show (a tab, a
 * file, a recent document, a new draft): a file read meanwhile does not take
 * the place of a newer choice. Bringing a tab to the front first takes the text
 * from the field being edited, for the note that leaves.
 * Does not: load, save or persist anything. Hooks do that through the setters.
 */
export interface WorkspaceState {
  tabs: WorkspaceDocumentTab[];
  activeTabId: string | null;
  activeSummary: DocumentSummary | null;
  draftRequestId: string | null;
  /** The tab Doku is asking whether to close without saving: nothing of it is saved meanwhile. */
  closingTab: { readonly id: string } | null;
  sessionRestoreComplete: boolean;
  noticeMessage: string | null;
}

type StateUpdate<T> = T | ((current: T) => T);
type Setter<T> = (update: StateUpdate<T>) => void;

type WorkspaceAction = {
  [K in keyof WorkspaceState]: { key: K; update: StateUpdate<WorkspaceState[K]> };
}[keyof WorkspaceState];

export interface WorkspaceStore extends WorkspaceState {
  tabsRef: MutableRefObject<WorkspaceDocumentTab[]>;
  navigationRef: MutableRefObject<number>;
  setTabs: Setter<WorkspaceDocumentTab[]>;
  setActiveTabId: Setter<string | null>;
  setActiveSummary: Setter<DocumentSummary | null>;
  setDraftRequestId: Setter<string | null>;
  setClosingTab: Setter<WorkspaceState['closingTab']>;
  setSessionRestoreComplete: Setter<boolean>;
  setNoticeMessage: Setter<string | null>;
}

export function workspaceReducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState {
  const current = state[action.key];
  const next =
    typeof action.update === 'function'
      ? (action.update as (value: typeof current) => typeof current)(current)
      : action.update;
  if (Object.is(next, current)) {
    return state;
  }
  return { ...state, [action.key]: next };
}

export function createInitialWorkspaceState(restoringTabs: boolean): WorkspaceState {
  return {
    tabs: [],
    activeTabId: null,
    activeSummary: null,
    draftRequestId: restoringTabs ? null : createDraftDocumentId(),
    closingTab: null,
    sessionRestoreComplete: !restoringTabs,
    noticeMessage: null,
  };
}

const WorkspaceStoreContext = createContext<WorkspaceStore | null>(null);

export function WorkspaceStoreProvider({
  restoringTabs,
  children,
}: {
  restoringTabs: boolean;
  children: ReactNode;
}) {
  const [state, dispatch] = useReducer(
    workspaceReducer,
    restoringTabs,
    createInitialWorkspaceState,
  );
  const tabsRef = useRef<WorkspaceDocumentTab[]>([]);
  const navigationRef = useRef(0);

  const setters = useMemo(() => {
    const setter =
      <K extends keyof WorkspaceState>(key: K): Setter<WorkspaceState[K]> =>
      (update) =>
        dispatch({ key, update } as WorkspaceAction);
    const setTabs = setter('tabs');
    return {
      setTabs: ((update) => {
        tabsRef.current = typeof update === 'function' ? update(tabsRef.current) : update;
        setTabs(tabsRef.current);
      }) satisfies Setter<WorkspaceState['tabs']>,
      setActiveTabId: ((update) => {
        // Another tab comes to the front; an update from the current one only follows its new id.
        if (typeof update !== 'function') handOverDraft();
        dispatch({ key: 'activeTabId', update });
      }) satisfies Setter<WorkspaceState['activeTabId']>,
      setActiveSummary: setter('activeSummary'),
      setDraftRequestId: setter('draftRequestId'),
      setClosingTab: setter('closingTab'),
      setSessionRestoreComplete: setter('sessionRestoreComplete'),
      setNoticeMessage: setter('noticeMessage'),
    };
  }, []);

  const store = useMemo<WorkspaceStore>(
    () => ({ ...state, ...setters, tabsRef, navigationRef }),
    [state, setters],
  );

  return createElement(WorkspaceStoreContext.Provider, { value: store }, children);
}

export function useWorkspaceStore(): WorkspaceStore {
  const store = useContext(WorkspaceStoreContext);
  if (!store) {
    throw new Error('useWorkspaceStore must be used inside WorkspaceStoreProvider.');
  }
  return store;
}
