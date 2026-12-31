import { useMemo, useState } from 'react';
import { Button, Icon, RailSection } from '@doku/ui';
import type { JournalEntry, TaskItem } from '@doku/application';
import { sortTasks, taskDueDate, type IsoDate } from '@doku/domain';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useEmptyText } from '../vault/indexReady.js';
import { MiniCalendar, type DayMarks } from './MiniCalendar.js';
import { TaskList, type TaskListActions } from './TaskList.js';
import { longDate } from './dateLabels.js';

interface CalendarPanelProps {
  today: IsoDate;
  journals: JournalEntry[] | null;
  tasks: TaskItem[] | null;
  actions: TaskListActions;
  /** Opens (creating it if needed) the daily note of `date`. */
  openDay: (date: IsoDate) => void;
  openJournal: () => void;
  openAgenda: () => void;
}

/**
 * The Calendar pane of the inspector (PRD V2.7): a month with a dot on days
 * that have a daily note and a count on days with tasks due; a click opens
 * that day's note, and the tasks due on the selected day are listed below.
 */
export function CalendarPanel({ today, journals, tasks, actions, openDay, openJournal, openAgenda }: CalendarPanelProps) {
  const copy = useDict().journal;
  const emptyText = useEmptyText();
  const { language } = useI18n();
  const [selected, setSelected] = useState(today);

  const marks = useMemo<DayMarks>(() => {
    const due = new Map<IsoDate, { count: number; overdue: boolean }>();
    for (const task of tasks ?? []) {
      const date = taskDueDate(task);
      if (!date) continue;
      const entry = due.get(date) ?? { count: 0, overdue: date < today };
      entry.count += 1;
      due.set(date, entry);
    }
    return { notes: new Set((journals ?? []).map((entry) => entry.date)), due };
  }, [journals, tasks, today]);

  const dueOnDay = useMemo(
    () => sortTasks((tasks ?? []).filter((task) => taskDueDate(task) === selected)),
    [tasks, selected],
  );

  return (
    <div className="calendar-pane" data-testid="calendar-pane">
      <div className="calendar-pane__actions">
        <Button variant="primary" size="sm" onClick={() => openDay(today)}>
          <Icon name="calendar-event" size={14} />
          {copy.today}
        </Button>
        <Button size="sm" onClick={openJournal}>
          <Icon name="journal-text" size={14} />
          {copy.view}
        </Button>
        <Button size="sm" onClick={openAgenda}>
          <Icon name="list-check" size={14} />
          {copy.agenda}
        </Button>
      </div>
      <MiniCalendar
        today={today}
        selected={selected}
        marks={marks}
        onSelect={setSelected}
        onPick={openDay}
        label={copy.calendar}
      />
      <RailSection id="calendar-due" title={copy.dueOn.replace('{{date}}', longDate(selected, language))} count={dueOnDay.length}>
        {dueOnDay.length === 0 ? (
          <p className="workspace__panel-meta">{emptyText(copy.nothingDue)}</p>
        ) : (
          <TaskList tasks={dueOnDay} today={today} actions={actions} />
        )}
      </RailSection>
    </div>
  );
}
