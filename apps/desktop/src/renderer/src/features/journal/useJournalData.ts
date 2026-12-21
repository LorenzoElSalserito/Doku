import { useEffect, useState } from 'react';
import { DEFAULT_JOURNAL_SETTINGS, isoDate, type IsoDate } from '@doku/domain';
import type { JournalEntry, TaskItem, VaultConfig } from '@doku/application';
import { useVaultRevision } from '../vault/useVault.js';

export interface JournalData {
  /** Open tasks of the vault; null until the index answered. */
  tasks: TaskItem[] | null;
  journals: JournalEntry[] | null;
  config: Pick<VaultConfig, 'journalFormat' | 'taskWorkflow'>;
  /** True when the index could not answer. */
  failed: boolean;
}

const DEFAULT_CONFIG: JournalData['config'] = {
  journalFormat: DEFAULT_JOURNAL_SETTINGS.format,
  taskWorkflow: DEFAULT_JOURNAL_SETTINGS.workflow,
};
const EMPTY: JournalData = { tasks: null, journals: null, config: DEFAULT_CONFIG, failed: false };

/**
 * Open tasks, daily notes and the journal settings of the open vault, asked
 * again on every vault change (and when `indexKey` changes: index ready,
 * vault switched).
 */
export function useJournalData(enabled: boolean, indexKey: string): JournalData {
  const [data, setData] = useState<JournalData>(EMPTY);
  const revision = useVaultRevision(enabled);

  useEffect(() => {
    if (!enabled) {
      setData(EMPTY);
      return undefined;
    }
    let cancelled = false;
    Promise.all([window.doku.index.tasks(), window.doku.index.journals(), window.doku.vault.config()])
      .then(([tasks, journals, config]) => {
        if (cancelled) return;
        setData({
          tasks,
          journals,
          config: { journalFormat: config.journalFormat, taskWorkflow: config.taskWorkflow },
          failed: false,
        });
      })
      .catch(() => {
        if (!cancelled) setData((current) => ({ ...current, failed: true }));
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, indexKey, revision]);

  return data;
}

/** Today's local date, updated just after midnight. */
export function useToday(): IsoDate {
  const [today, setToday] = useState(() => isoDate(new Date()));
  useEffect(() => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
    const timer = window.setTimeout(() => setToday(isoDate(new Date())), midnight.getTime() - now.getTime());
    return () => window.clearTimeout(timer);
  }, [today]);
  return today;
}
