import { useMemo, useRef } from 'react';
import { vaultErrorCodeOf, type PropertySetRequest, type PropertyValueType, type QueryRowItem } from '@doku/application';
import { setPageProperty, setPlanning, type PlanningKind } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';
import { trackWrite } from '../../leaving.js';
import { useLinkRewrites } from '../links/useLinkRewrites.js';
import type { TaskActions } from '../journal/useTaskActions.js';

/** A value a view writes: a scalar, or a flat list. */
export type WritableValue = PropertySetRequest['value'];

interface QueryActionsInput {
  root: string | null;
  /** Vault path and live text of the note in the editor. */
  activePath: string | null;
  activeContent: string;
  applyContent: (next: string) => void;
  openAt: (path: string, line: number) => void;
  openNote: (path: string) => void;
  openDay: (date: string) => void;
  notify: (message: string | null) => void;
  taskActions: TaskActions | null;
}

/** What a query view can do with its rows. The writes resolve to false when nothing was written. */
export interface QueryActions {
  open: (row: QueryRowItem) => void;
  openDay: (date: string) => void;
  /** Writes page property `key` of the row's note (front matter, or Logseq `key::` lines). */
  setProperty: (row: QueryRowItem, key: string, value: WritableValue, type: PropertyValueType) => Promise<boolean>;
  /** Puts the row on another day: its `dateField` property, or the task's date. */
  moveToDay: (row: QueryRowItem, date: string, dateField: string | null) => Promise<boolean>;
  setDone: ((row: QueryRowItem, done: boolean) => Promise<void>) | null;
}

/**
 * Writes from query views (table cells, kanban cards, calendar items): the
 * open note changes in the editor, so Undo works and the autosave saves
 * it; any other note is written on disk after a copy in `.doku/history/`,
 * unless its tab has unsaved edits, then it opens instead. The actions keep
 * their identity while the note is typed in, so the views do not redraw.
 */
export function useQueryActions(input: QueryActionsInput): QueryActions {
  const dict = useDict();
  const rewrites = useLinkRewrites(input.root);
  const live = useRef({ input, dict, rewrites });
  live.current = { input, dict, rewrites };
  const hasTasks = input.taskActions !== null;

  return useMemo(() => {
    /** Runs `edit` on the open note's text, or `write` on disk; false when nothing was written. */
    const change = async (row: QueryRowItem, edit: (text: string) => string | null, write: () => Promise<unknown>) => {
      const { input: current, dict: copy, rewrites: tabs } = live.current;
      if (row.path === current.activePath) {
        const next = edit(current.activeContent);
        if (next === null) {
          current.notify(copy.tasks.stale);
          return false;
        }
        if (next !== current.activeContent) current.applyContent(next);
        return true;
      }
      const unsaved = tabs.unsavedAmong([row.path]);
      if (unsaved.length > 0) {
        current.openAt(row.path, row.line ?? 0);
        current.notify(copy.tasks.unsaved.replace('{{title}}', unsaved[0]!));
        return false;
      }
      try {
        await trackWrite(write());
        await tabs.reload([row.path]);
        return true;
      } catch (error) {
        current.notify(vaultErrorCodeOf(error) === 'stale-content' ? copy.tasks.stale : copy.queries.failed);
        return false;
      }
    };

    const setProperty = (row: QueryRowItem, key: string, value: WritableValue, type: PropertyValueType) =>
      change(
        row,
        (text) => setPageProperty(text, key, { value, type }),
        () => window.doku.vault.setProperty({ path: row.path, key, value, type }),
      );

    const moveToDay = async (row: QueryRowItem, date: string, dateField: string | null) => {
      const field = dateField ?? (row.values.scheduled ? 'scheduled' : row.values.deadline ? 'deadline' : null);
      if (row.kind === 'block' && row.line !== null && row.lineText !== null && (field === 'scheduled' || field === 'deadline' || field === null)) {
        const kind: PlanningKind = field === 'deadline' ? 'DEADLINE' : 'SCHEDULED';
        const line = row.line;
        const lineText = row.lineText;
        return change(
          row,
          (text) => {
            if ((text.split('\n')[line] ?? '').replace(/\r$/, '') !== lineText) return null;
            return setPlanning(text, line, kind, date).text;
          },
          () => window.doku.vault.setPlanning({ path: row.path, line, text: lineText, kind, date }),
        );
      }
      // Other blocks keep their dates in the text: only notes take a property.
      return row.kind === 'note' ? setProperty(row, field ?? 'date', date, 'date') : false;
    };

    return {
      open: (row: QueryRowItem) =>
        row.line !== null ? live.current.input.openAt(row.path, row.line) : live.current.input.openNote(row.path),
      openDay: (date: string) => live.current.input.openDay(date),
      setProperty,
      moveToDay,
      setDone: hasTasks
        ? (row: QueryRowItem, done: boolean) => {
            const tasks = live.current.input.taskActions;
            return tasks && row.line !== null && row.lineText !== null
              ? tasks.setDone(row.path, row.line, row.lineText, done)
              : Promise.resolve();
          }
        : null,
    };
  }, [hasTasks]);
}
