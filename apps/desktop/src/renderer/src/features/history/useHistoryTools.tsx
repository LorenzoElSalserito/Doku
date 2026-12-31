import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { vaultErrorCodeOf } from '@doku/application';
import { noteTitleFromPath } from '@doku/domain';
import type { HistoryVersionRef, TrashEntryData } from '@doku/schemas';
import type { ConfirmOptions, MenuEntry } from '@doku/ui';
import type { CommandHandlers } from '../../commands/registry.js';
import { useDict } from '../../i18n/I18nProvider.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { useLinkRewrites } from '../links/useLinkRewrites.js';
import { toVaultPath } from '../links/vaultPaths.js';
import { useVaultRevision } from '../vault/useVault.js';
import { useWorkspaceStore } from '../workspace/state/workspaceStore.js';
import { HistoryView, type HistoryApi } from './HistoryView.js';
import { TrashSection } from './TrashSection.js';
import { trackWrite } from '../../leaving.js';

interface HistoryToolsInput {
  /** Vault folder on disk; null without an open vault. */
  root: string | null;
  /** The note of the active tab (vault path), null for anything else. */
  notePath: string | null;
  /** Opens a file of the vault by its path on disk. */
  openHostFile: (hostPath: string) => void;
  /** Closes tabs without asking (their documents are clean). */
  closeTabs: (tabIds: readonly string[]) => void;
  notify: (message: string | null) => void;
  /** Called before the history opens (other views over the editor close). */
  onShowView: () => void;
  /** The workspace's confirmation dialog. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** This computer allows the vault's automatic Git commit (asked in the history view). */
  autoCommit: boolean;
  onAutoCommitChange: (allowed: boolean) => void;
}

export interface HistoryTools {
  enabled: boolean;
  overlay: ReactNode;
  closeView: () => void;
  handlers: CommandHandlers;
  /** Entries of the header's "More" menu for the active note. */
  menuEntries: MenuEntry[];
  /** Moves a file or folder of the vault to the trash (Delete in the tree); true once it is there. */
  trash: ((path: string) => Promise<boolean>) | undefined;
  trashSection: ReactNode;
  trashCount: number | undefined;
}

/** Thrown when the note to restore has unsaved changes in a tab. */
class HistoryNoteUnsavedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HistoryNoteUnsavedError';
  }
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => String(values[key] ?? match));

/** The last segment of a vault path. */
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

const pad = (value: number) => String(value).padStart(2, '0');

/** `2026-12-19 03.15`, local time: sorts well and every file system accepts it. */
const fileStamp = (time: number) => {
  const date = new Date(time);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}.${pad(date.getMinutes())}`;
};

/** A name Windows, macOS and Linux all accept for a note. */
const safeName = (name: string) => name.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 180);

/** Note history and trash (PRD V2.16), behind the `history` flag and an open vault. */
export function useHistoryTools(input: HistoryToolsInput): HistoryTools {
  const flag = useFeatureFlag('history');
  const enabled = flag && input.root !== null;
  const dict = useDict();
  const copy = dict.history;
  const trashCopy = dict.trash;
  const revision = useVaultRevision(enabled);
  const rewrites = useLinkRewrites(enabled ? input.root : null);
  const { tabsRef } = useWorkspaceStore();
  const [shown, setShown] = useState<{ path: string; key: number } | null>(null);
  const [trashEntries, setTrashEntries] = useState<TrashEntryData[] | null>(null);
  const [trashRevision, setTrashRevision] = useState(0);
  const live = useRef({ input, rewrites, copy, trashCopy });
  live.current = { input, rewrites, copy, trashCopy };

  // The vault keeps versions while the history is on.
  useEffect(() => {
    if (input.root === null) return;
    void window.doku.vault.historyEnable({ enabled, autoCommit: enabled && input.autoCommit, root: input.root }).catch(() => undefined);
  }, [enabled, input.autoCommit, input.root]);

  // The text a note has when its tab opens is kept first, so its first edit can be undone.
  useEffect(() => {
    if (!enabled || !input.notePath) return;
    void window.doku.vault.historyRecord(input.notePath).catch(() => undefined);
  }, [enabled, input.notePath]);

  useEffect(() => {
    if (!enabled) {
      setShown(null);
      setTrashEntries(null);
      return undefined;
    }
    let cancelled = false;
    window.doku.vault
      .trashList()
      .then((entries) => {
        if (!cancelled) setTrashEntries(entries);
      })
      .catch(() => {
        if (!cancelled) setTrashEntries([]);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, revision, trashRevision]);

  const closeView = useCallback(() => setShown(null), []);
  const open = useCallback((path: string) => {
    live.current.input.onShowView();
    setShown((current) => ({ path, key: (current?.key ?? 0) + 1 }));
  }, []);

  /** Open tabs of `path` (a file, or anything under a folder). */
  const tabsUnder = useCallback(
    (path: string) => {
      const root = live.current.input.root;
      return tabsRef.current.filter((tab) => {
        const inVault = toVaultPath(tab.document?.path, root);
        return inVault !== null && (inVault === path || inVault.startsWith(`${path}/`));
      });
    },
    [tabsRef],
  );

  const trash = useCallback(
    async (path: string): Promise<boolean> => {
      const { input: current, trashCopy: text } = live.current;
      const name = nameOf(path);
      const unsavedTab = () => tabsUnder(path).find(isUnsaved);
      const unsaved = unsavedTab();
      if (unsaved) {
        current.notify(fill(text.unsaved, { title: unsaved.document?.title ?? name }));
        return false;
      }
      try {
        const entry = await trackWrite(window.doku.vault.trashPut(path));
        // Typed into one of its tabs meanwhile: put it back rather than close that tab on the edit.
        const edited = unsavedTab();
        if (edited) {
          await trackWrite(window.doku.vault.trashRestore(entry.id)).catch(() => undefined);
          setTrashRevision((value) => value + 1);
          current.notify(fill(text.unsaved, { title: edited.document?.title ?? name }));
          return false;
        }
        current.closeTabs(tabsUnder(path).map((tab) => tab.id));
        if (shown?.path === path || shown?.path.startsWith(`${path}/`)) setShown(null);
        current.notify(fill(text.moved, { name }));
        setTrashRevision((value) => value + 1);
        return true;
      } catch {
        current.notify(fill(text.failed, { name }));
        return false;
      }
    },
    [shown, tabsUnder],
  );

  const restoreEntry = useCallback(async (entry: TrashEntryData) => {
    const { input: current, trashCopy: text } = live.current;
    const name = nameOf(entry.path);
    try {
      const { path } = await trackWrite(window.doku.vault.trashRestore(entry.id));
      current.notify(path === entry.path ? fill(text.restored, { name }) : fill(text.restoredAs, { name, path }));
    } catch {
      current.notify(fill(text.failedRestore, { name }));
    }
    setTrashRevision((value) => value + 1);
  }, []);

  const purge = useCallback(
    async (entry: TrashEntryData | null) => {
      const { input: current, trashCopy: text } = live.current;
      const name = entry ? nameOf(entry.path) : '';
      const ok = await current.confirm({
        title: entry ? fill(text.deleteTitle, { name }) : text.emptyTitle,
        message: entry ? text.deleteMessage : text.emptyMessage,
        confirmLabel: text.deleteConfirm,
        cancelLabel: text.cancel,
        tone: 'danger',
      });
      if (!ok) return;
      try {
        await trackWrite(window.doku.vault.trashPurge(entry ? entry.id : null));
      } catch {
        current.notify(text.failedDelete);
      }
      setTrashRevision((value) => value + 1);
    },
    [],
  );

  const path = shown?.path ?? null;
  const api = useMemo<HistoryApi | null>(() => {
    if (!path) return null;
    return {
      list: () => window.doku.vault.historyList(path),
      read: async (ref: HistoryVersionRef) => (await window.doku.vault.historyRead({ path, ref })).content,
      current: async () => (await window.doku.vault.read(path)).content,
      restore: async (ref: HistoryVersionRef) => {
        const { rewrites: tabs, copy: text } = live.current;
        const unsaved = tabs.unsavedAmong([path]);
        if (unsaved.length > 0) throw new HistoryNoteUnsavedError(fill(text.noteUnsaved, { title: unsaved[0]! }));
        await trackWrite(window.doku.vault.historyRestore({ path, ref }));
        await tabs.reload([path]);
      },
      openAsNote: async (ref: HistoryVersionRef, time: number) => {
        const { content } = await window.doku.vault.historyRead({ path, ref });
        const folder = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
        const base = safeName(fill(live.current.copy.copyName, { title: noteTitleFromPath(path), time: fileStamp(time) }));
        for (let round = 1; round <= 20; round += 1) {
          const name = round === 1 ? base : `${base} ${round}`;
          try {
            const created = await trackWrite(window.doku.vault.createEntry({ parent: folder, name, kind: 'markdown', content }));
            live.current.input.openHostFile(created.path);
            setShown(null);
            return `${name}.md`;
          } catch (error) {
            if (vaultErrorCodeOf(error) !== 'already-exists') throw error;
          }
        }
        throw new Error('no free name');
      },
    };
  }, [path]);

  const notePath = input.notePath;
  const handlers: CommandHandlers =
    enabled && notePath
      ? {
          'vault.history': () => open(notePath),
          'vault.trash': () => void trash(notePath),
        }
      : {};
  const menuEntries: MenuEntry[] =
    enabled && notePath
      ? [
          { kind: 'item', key: 'history', label: copy.title, icon: 'clock-history', onSelect: () => open(notePath) },
          { kind: 'item', key: 'trash', label: trashCopy.moveToTrash, icon: 'trash3', onSelect: () => void trash(notePath) },
        ]
      : [];

  if (!enabled) {
    return { enabled, overlay: undefined, closeView, handlers, menuEntries, trash: undefined, trashSection: undefined, trashCount: undefined };
  }
  return {
    enabled,
    closeView,
    handlers,
    menuEntries,
    trash: (target) => trash(target),
    trashSection: (
      <TrashSection
        entries={trashEntries}
        onRestore={(entry) => void restoreEntry(entry)}
        onDelete={(entry) => void purge(entry)}
        onEmpty={() => void purge(null)}
      />
    ),
    trashCount: trashEntries?.length,
    overlay:
      shown && api ? (
        <HistoryView
          key={`${shown.path}:${shown.key}`}
          path={shown.path}
          title={noteTitleFromPath(shown.path)}
          api={api}
          revision={revision}
          notify={input.notify}
          onClose={closeView}
          autoCommit={input.autoCommit}
          onAutoCommitChange={input.onAutoCommitChange}
        />
      ) : undefined,
  };
}

/** A tab whose text the disk does not have yet; a failed save ('error') counts too. */
function isUnsaved(tab: { saveState: string }): boolean {
  return tab.saveState === 'dirty' || tab.saveState === 'saving' || tab.saveState === 'error';
}
