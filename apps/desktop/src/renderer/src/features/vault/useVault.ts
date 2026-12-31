import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EMPTY_INDEX_STATUS,
  vaultErrorCodeOf,
  type IndexStatus,
  type Settings,
  type SettingsPatch,
  type VaultErrorCode,
  type VaultChange,
  type VaultInfo,
  type WorkspaceNode,
} from '@doku/application';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { useTemplateLocale } from '../templates/useTemplateLocale.js';
import { trackWrite } from '../../leaving.js';

export interface VaultFailure {
  code: VaultErrorCode;
  /** Root of the vault that failed, when known (offers "remove from recents"). */
  rootPath: string | null;
  name: string | null;
}

export interface VaultState {
  enabled: boolean;
  vault: VaultInfo | null;
  status: IndexStatus;
  tree: WorkspaceNode[];
  recents: VaultInfo[];
  opening: boolean;
  failure: VaultFailure | null;
  openWithDialog: () => Promise<void>;
  openPath: (rootPath: string) => Promise<void>;
  close: () => Promise<void>;
  removeRecent: (rootPath: string) => void;
  createEntry: (name: string, kind: 'markdown' | 'canvas' | 'directory') => Promise<string>;
}

/** Reopening the last vault happens once per app run, not per remount. */
let startupReopenDone = false;

/**
 * Owns: the open vault as seen by the renderer, its index status, its folder
 * tree, the last failure, and the one-time reopen at startup (PLAN K1.4).
 * Exposes: state plus open/close/remove-recent/create actions.
 * Does not: touch the disk (everything goes through `window.doku.vault`) or
 * render anything. With the `vault` flag off it stays inert.
 */
export function useVault(
  settings: Pick<Settings, 'vault'>,
  onUpdate: (patch: SettingsPatch) => void | Promise<void>,
): VaultState {
  const enabled = useFeatureFlag('vault');
  const templateLocale = useTemplateLocale();
  const [vault, setVault] = useState<VaultInfo | null>(null);
  const [status, setStatus] = useState<IndexStatus>(EMPTY_INDEX_STATUS);
  const [tree, setTree] = useState<WorkspaceNode[]>([]);
  const [opening, setOpening] = useState(false);
  const [failure, setFailure] = useState<VaultFailure | null>(null);
  const vaultRef = useRef(vault);
  vaultRef.current = vault;
  const settingsRef = useRef(settings.vault);
  settingsRef.current = settings.vault;

  // The main process writes recents and `lastOpenedPath`: re-read them after
  // every vault operation so later patches never spread a stale copy.
  const resyncSettings = useCallback(() => onUpdate({}), [onUpdate]);

  /** Reads the tree again. A vault that cannot be read is said, with the last tree, and never looks empty. */
  const refreshTree = useCallback(async (of: VaultInfo | null = vaultRef.current) => {
    const rootPath = of?.rootPath ?? null;
    try {
      setTree(await window.doku.vault.tree());
      setFailure((current) => (current?.rootPath === rootPath ? null : current));
    } catch (error) {
      // No vault open: a change noticed while it was closing.
      if (!of) return;
      setFailure({ code: vaultErrorCodeOf(error), rootPath, name: of.name });
    }
  }, []);

  const openWith = useCallback(
    async (run: () => Promise<VaultInfo | null>, target: { rootPath: string | null; name: string | null }) => {
      setOpening(true);
      try {
        const opened = await run();
        if (!opened) return;
        setVault(opened);
        setTree([]);
        setFailure(null);
        await refreshTree(opened);
      } catch (error) {
        setFailure({ code: vaultErrorCodeOf(error), ...target });
      } finally {
        setOpening(false);
        await resyncSettings();
      }
    },
    [refreshTree, resyncSettings],
  );

  const openPath = useCallback(
    (rootPath: string) => {
      const known = settingsRef.current.recent.find((item) => item.rootPath === rootPath);
      return openWith(() => window.doku.vault.open(rootPath), {
        rootPath,
        name: known?.name ?? rootPath.split(/[\\/]/).filter(Boolean).pop() ?? rootPath,
      });
    },
    [openWith],
  );

  const openWithDialog = useCallback(
    () => openWith(() => window.doku.vault.openWithDialog(), { rootPath: null, name: null }),
    [openWith],
  );

  const close = useCallback(async () => {
    await window.doku.vault.close();
    setVault(null);
    setTree([]);
    setFailure(null);
    await resyncSettings();
  }, [resyncSettings]);

  const removeRecent = useCallback(
    (rootPath: string) => {
      const current = settingsRef.current;
      void onUpdate({
        vault: {
          ...current,
          recent: current.recent.filter((item) => item.rootPath !== rootPath),
          lastOpenedPath: current.lastOpenedPath === rootPath ? null : current.lastOpenedPath,
        },
      });
      setFailure((value) => (value?.rootPath === rootPath ? null : value));
    },
    [onUpdate],
  );

  const createEntry = useCallback(
    async (name: string, kind: 'markdown' | 'canvas' | 'directory') => {
      const result = await trackWrite(window.doku.vault.createEntry({ parent: '', name, kind, locale: templateLocale }));
      await refreshTree();
      return result.path;
    },
    [refreshTree, templateLocale],
  );

  // Live index status and tree refresh after changes on disk.
  useEffect(() => {
    if (!enabled) return undefined;
    const offStatus = window.doku.index.onStatus(setStatus);
    const offChange = window.doku.vault.onChange(() => void refreshTree());
    void window.doku.index.status().then(setStatus, () => undefined);
    return () => {
      offStatus();
      offChange();
    };
  }, [enabled, refreshTree]);

  // Pick up a vault already open in the main process, else reopen the last one once.
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void (async () => {
      const current = await window.doku.vault.current().catch(() => null);
      if (cancelled) return;
      if (current) {
        setVault(current);
        await refreshTree(current);
        return;
      }
      const { lastOpenedPath, reopenLastOnStartup } = settingsRef.current;
      const reopen = !startupReopenDone && reopenLastOnStartup && lastOpenedPath;
      startupReopenDone = true;
      if (reopen) await openPath(lastOpenedPath);
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, openPath, refreshTree]);

  // Turning the flag off closes the vault: the app is back to v1 behaviour.
  useEffect(() => {
    if (enabled || !vault) return;
    void close();
  }, [enabled, vault, close]);

  return {
    enabled,
    vault,
    status,
    tree,
    recents: settings.vault.recent.filter((item) => item.rootPath !== vault?.rootPath),
    opening,
    failure,
    openWithDialog,
    openPath,
    close,
    removeRecent,
    createEntry,
  };
}

/** Whether a change concerns only files that are not notes. */
const leavesNotesAlone = (change?: VaultChange): boolean =>
  Boolean(change?.others) && change!.added.length + change!.changed.length + change!.removed.length === 0;

/**
 * A number that grows on every change of the notes of the open vault (with `everyFile`, of any file
 * in it) while `enabled`; as an effect dependency it asks the index again after each change.
 */
export function useVaultRevision(enabled = true, everyFile = false): number {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!enabled) return undefined;
    return window.doku.vault.onChange((change) => {
      if (everyFile || !leavesNotesAlone(change)) setRevision((value) => value + 1);
    });
  }, [enabled, everyFile]);
  return revision;
}
