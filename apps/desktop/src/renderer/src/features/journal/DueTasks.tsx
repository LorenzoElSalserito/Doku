import { useId } from 'react';
import type { TaskItem } from '@doku/application';
import { dueByToday, type IsoDate } from '@doku/domain';
import { Icon } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { TaskList, type TaskListActions } from './TaskList.js';

interface DueTasksProps {
  tasks: readonly TaskItem[];
  today: IsoDate;
  /** The note this section closes: its own tasks are already on the page. */
  notePath: string;
  actions: TaskListActions;
}

/**
 * "Deadlines and scheduled" at the end of today's journal (PRD V2.7): open
 * tasks due by today from every note, drawn under the note and never written
 * in it. Nothing is shown when nothing is due.
 */
export function DueTasks({ tasks, today, notePath, actions }: DueTasksProps) {
  const copy = useDict().journal;
  const headingId = useId();
  const due = dueByToday(
    tasks.filter((task) => task.path !== notePath),
    today,
  );
  if (due.length === 0) return null;
  return (
    <section className="due-tasks" aria-labelledby={headingId} data-testid="due-tasks">
      <h3 id={headingId} className="due-tasks__title">
        <Icon name="alarm" size={14} />
        {copy.dueTitle}
      </h3>
      <p className="due-tasks__hint">{copy.dueHint}</p>
      <TaskList tasks={due} today={today} actions={actions} />
    </section>
  );
}
