import { useCallback } from 'react';
import { vaultErrorCodeOf, type TaskItem } from '@doku/application';
import { setTaskLineDone, type TaskWorkflow } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';
import { trackWrite } from '../../leaving.js';
import { useLinkRewrites } from '../links/useLinkRewrites.js';
import type { TaskListActions } from './TaskList.js';

interface TaskActionsInput {
  root: string | null;
  /** Vault path and live text of the note in the editor. */
  activePath: string | null;
  activeContent: string;
  /** Writes the editor text as one undoable edit. */
  applyContent: (next: string) => void;
  openAt: (path: string, line: number) => void;
  notify: (message: string | null) => void;
  workflow: TaskWorkflow;
}

export interface TaskActions extends TaskListActions {
  /** Marks the task on 0-based `line` of `path` done or open; `lineText` is that line as drawn. */
  setDone: (path: string, line: number, lineText: string, done: boolean) => Promise<void>;
}

/**
 * Completing a task from a view (Agenda, journal, the note's preview): the
 * open note is edited in the editor, so Undo works and nothing races the
 * autosave; any other note is written on disk, unless its tab has unsaved
 * edits, then the note opens at the task instead.
 */
export function useTaskActions({
  root,
  activePath,
  activeContent,
  applyContent,
  openAt,
  notify,
  workflow,
}: TaskActionsInput): TaskActions {
  const copy = useDict().tasks;
  const rewrites = useLinkRewrites(root);

  const setDone = useCallback(
    async (path: string, line: number, lineText: string, done: boolean) => {
      if (path === activePath) {
        const lines = activeContent.split('\n');
        const current = lines[line];
        if (current === undefined || current.replace(/\r$/, '') !== lineText.replace(/\r$/, '')) {
          notify(copy.stale);
          return;
        }
        const next = setTaskLineDone(current, done, workflow);
        if (next === null || next === current) return;
        lines[line] = next;
        applyContent(lines.join('\n'));
        return;
      }
      const unsaved = rewrites.unsavedAmong([path]);
      if (unsaved.length > 0) {
        // Opening a note clears notices: say why after it.
        openAt(path, line);
        notify(copy.unsaved.replace('{{title}}', unsaved[0]!));
        return;
      }
      try {
        await trackWrite(window.doku.vault.setTask({ path, line, text: lineText, done }));
        await rewrites.reload([path]);
      } catch (error) {
        notify(vaultErrorCodeOf(error) === 'stale-content' ? copy.stale : copy.failed);
      }
    },
    [activePath, activeContent, applyContent, copy, notify, openAt, rewrites, workflow],
  );

  return {
    setDone,
    complete: (task: TaskItem) => setDone(task.path, task.line, task.lineText, true),
    open: (task: TaskItem) => openAt(task.path, task.line),
  };
}
