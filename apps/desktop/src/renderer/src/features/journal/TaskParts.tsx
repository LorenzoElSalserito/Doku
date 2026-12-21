/**
 * Small pieces of a task, shared by the preview, the Agenda and the journal:
 * the marker chip, the priority chip and the date chip. Colour is never the
 * only cue: each chip has an icon and a text.
 */
import { Icon } from '@doku/ui';
import { taskStatus, type IsoDate, type PlanningKind, type TaskMarker } from '@doku/domain';
import type { Dictionary } from '../../i18n/keys.js';
import { longDate, relativeDay, shortDate } from './dateLabels.js';

/** Words the reader already gets from the checkbox are not repeated as a chip. */
export function markerNeedsChip(marker: TaskMarker, checkbox: boolean): boolean {
  if (checkbox) return false;
  return !['TODO', 'DONE'].includes(marker);
}

export function MarkerChip({ marker, labels }: { marker: TaskMarker; labels: Dictionary['tasks'] }) {
  return (
    <span className={`task-chip task-chip--marker task-chip--${taskStatus(marker)}`} title={marker}>
      {labels.markers[marker]}
    </span>
  );
}

export function PriorityChip({ priority, labels }: { priority: 'A' | 'B' | 'C'; labels: Dictionary['tasks'] }) {
  return (
    <span
      className={`task-chip task-chip--priority task-chip--priority-${priority.toLowerCase()}`}
      title={labels.priority.replace('{{priority}}', priority)}
    >
      <Icon name="flag" size={11} />
      {priority}
    </span>
  );
}

interface DateChipProps {
  kind: PlanningKind;
  date: IsoDate;
  today: IsoDate;
  /** Time or repeater written after the date. */
  extra?: string;
  /** A finished task is never late. */
  open: boolean;
  language: string;
  labels: Dictionary['tasks'];
}

export function DateChip({ kind, date, today, extra, open, language, labels }: DateChipProps) {
  const late = open && date < today;
  const name = kind === 'DEADLINE' ? labels.deadline : labels.scheduled;
  const icon = late ? 'exclamation-triangle' : kind === 'DEADLINE' ? 'alarm' : 'calendar-event';
  const classes = ['task-chip', 'task-chip--date', `task-chip--${kind === 'DEADLINE' ? 'deadline' : 'scheduled'}`];
  if (late) classes.push('task-chip--late');
  if (open && date === today) classes.push('task-chip--due-today');
  return (
    <span className={classes.join(' ')} title={`${name}: ${longDate(date, language)}${extra ? ` ${extra}` : ''}`}>
      <Icon name={icon} size={11} />
      <span className="task-chip__label">{name}</span>
      <time dateTime={date}>
        {shortDate(date, language, today)}
        {extra ? ` ${extra}` : ''}
      </time>
      {open ? <span className="task-chip__relative">· {relativeDay(date, today, language)}</span> : null}
    </span>
  );
}
