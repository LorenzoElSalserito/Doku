import { useLayoutEffect, useRef, useState } from 'react';
import type { TaskItem } from '@doku/application';
import { DEFAULT_JOURNAL_FORMAT, journalDateOf, type IsoDate } from '@doku/domain';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { DateChip, MarkerChip, PriorityChip, markerNeedsChip } from './TaskParts.js';
import { shortDate } from './dateLabels.js';

export interface TaskListActions {
  /** Marks the task done; resolves when written (or refused). */
  complete: (task: TaskItem) => Promise<void>;
  open: (task: TaskItem) => void;
}

interface TaskListProps {
  tasks: readonly TaskItem[];
  today: IsoDate;
  actions: TaskListActions;
  /** Shows the note of each task (off when the list is grouped by note). */
  showNote?: boolean;
}

/**
 * Open tasks as rows: a checkbox that completes the task in its file, the
 * text (opens the note at the task), then marker, priority, dates and note.
 */
export function TaskList({ tasks, today, actions, showNote = true }: TaskListProps) {
  const copy = useDict();
  const { language } = useI18n();
  // Rows being written stay ticked until the index drops them.
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const listRef = useRef<HTMLUListElement>(null);
  // Row of the last completed task: when it leaves the list, focus goes to the row now there.
  const leftAt = useRef<number | null>(null);
  const keyOf = (task: TaskItem) => `${task.path}:${task.line}`;

  useLayoutEffect(() => {
    const at = leftAt.current;
    if (at === null || (document.activeElement && document.activeElement !== document.body)) return;
    leftAt.current = null;
    const boxes = listRef.current?.querySelectorAll<HTMLInputElement>('.task-list__check');
    if (boxes && boxes.length > 0) boxes[Math.min(at, boxes.length - 1)]!.focus();
  }, [tasks]);

  const complete = (task: TaskItem) => {
    const key = keyOf(task);
    leftAt.current = tasks.indexOf(task);
    setPending((current) => new Set(current).add(key));
    void actions.complete(task).finally(() =>
      setPending((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      }),
    );
  };

  return (
    <ul className="task-list" ref={listRef}>
      {tasks.map((task) => {
        const key = keyOf(task);
        const ticked = pending.has(key);
        return (
          <li key={key} className={`task-list__row${ticked ? ' task-list__row--done' : ''}`}>
            <input
              type="checkbox"
              className="doku-task doku-task--input task-list__check"
              checked={ticked}
              // Not `disabled`: that would drop the focus while the file is written.
              aria-disabled={ticked || undefined}
              aria-label={copy.tasks.markDone.replace('{{text}}', task.text)}
              onChange={() => {
                if (!ticked) complete(task);
              }}
            />
            <div className="task-list__body">
              <button
                type="button"
                className="task-list__text"
                title={copy.agenda.openAt.replace('{{title}}', task.title).replace('{{line}}', String(task.line + 1))}
                onClick={() => actions.open(task)}
              >
                {task.text || task.lineText.trim()}
              </button>
              <div className="task-list__meta">
                {markerNeedsChip(task.marker, false) ? <MarkerChip marker={task.marker} labels={copy.tasks} /> : null}
                {task.priority ? <PriorityChip priority={task.priority} labels={copy.tasks} /> : null}
                {task.scheduled ? (
                  <DateChip kind="SCHEDULED" date={task.scheduled} today={today} open language={language} labels={copy.tasks} />
                ) : null}
                {task.deadline ? (
                  <DateChip kind="DEADLINE" date={task.deadline} today={today} open language={language} labels={copy.tasks} />
                ) : null}
                {showNote ? <span className="task-list__note">{noteLabel(task, today, language)}</span> : null}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** A daily note is named by its date, written as a date. */
export function noteLabel(task: Pick<TaskItem, 'path' | 'title'>, today: IsoDate, language: string): string {
  const date = journalDateOf(task.path, DEFAULT_JOURNAL_FORMAT);
  return date ? shortDate(date, language, today) : task.title;
}
