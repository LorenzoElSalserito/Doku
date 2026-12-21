import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon, IconButton } from '@doku/ui';
import { addDays, isoDate, monthGrid, parseIsoDate, type IsoDate } from '@doku/domain';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { longDate, monthTitle, weekStartOf, weekdayNames } from './dateLabels.js';

export interface DayMarks {
  /** Days with a daily note. */
  notes?: ReadonlySet<IsoDate>;
  /** Open tasks due per day; `overdue` when that day is past. */
  due?: ReadonlyMap<IsoDate, { count: number; overdue: boolean }>;
}

interface MiniCalendarProps {
  today: IsoDate;
  /** The highlighted day (keyboard focus starts here). */
  selected: IsoDate;
  marks?: DayMarks;
  onSelect: (date: IsoDate) => void;
  /** Click, Enter or Space on a day. */
  onPick: (date: IsoDate) => void;
  /** Accessible name of the grid. */
  label: string;
  /** Focus the selected day when mounted (date picker). */
  autoFocus?: boolean;
}

function monthOf(iso: IsoDate): { year: number; month: number } {
  const date = parseIsoDate(iso)!;
  return { year: date.getFullYear(), month: date.getMonth() };
}

/** Same day of the month `delta` months away, clamped to the month's length. */
function shiftMonth(iso: IsoDate, delta: number): IsoDate {
  const date = parseIsoDate(iso)!;
  const target = new Date(date.getFullYear(), date.getMonth() + delta, 1, 12);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0, 12).getDate();
  target.setDate(Math.min(date.getDate(), last));
  return isoDate(target);
}

/**
 * A month grid (PRD V2.7): today ringed, days with a daily note dotted,
 * days with tasks due marked. Arrows, Home/End and Page Up/Down move the
 * focus like a date picker; Enter or a click picks the day.
 */
export function MiniCalendar({ today, selected, marks, onSelect, onPick, label, autoFocus }: MiniCalendarProps) {
  const copy = useDict().journal;
  const { language } = useI18n();
  const weekStart = weekStartOf(language);
  const [shown, setShown] = useState(() => monthOf(selected));
  const gridRef = useRef<HTMLTableElement>(null);
  const focusNext = useRef(Boolean(autoFocus));
  const titleId = useId();

  // Follow a selection made outside (another day opened, "back to today").
  useEffect(() => {
    const next = monthOf(selected);
    setShown((current) => (current.year === next.year && current.month === next.month ? current : next));
  }, [selected]);

  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${selected}"]`)?.focus();
  });

  const move = (date: IsoDate) => {
    focusNext.current = true;
    setShown(monthOf(date));
    onSelect(date);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, date: IsoDate) => {
    const weekday = (parseIsoDate(date)!.getDay() - weekStart + 7) % 7;
    const steps: Record<string, () => IsoDate> = {
      ArrowLeft: () => addDays(date, -1),
      ArrowRight: () => addDays(date, 1),
      ArrowUp: () => addDays(date, -7),
      ArrowDown: () => addDays(date, 7),
      Home: () => addDays(date, -weekday),
      End: () => addDays(date, 6 - weekday),
      PageUp: () => shiftMonth(date, event.shiftKey ? -12 : -1),
      PageDown: () => shiftMonth(date, event.shiftKey ? 12 : 1),
    };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    move(step());
  };

  const weeks = monthGrid(shown.year, shown.month, weekStart);
  const names = weekdayNames(language, weekStart);
  const firstOfShown = isoDate(new Date(shown.year, shown.month, 1, 12));
  const selectedMonth = monthOf(selected);
  const selectedShown = selectedMonth.year === shown.year && selectedMonth.month === shown.month;
  // The roving tab stop: the selected day when it is in this month, else the 1st.
  const tabStop = selectedShown ? selected : firstOfShown;

  return (
    <div className="mini-calendar">
      <div className="mini-calendar__head">
        <h3 id={titleId} className="mini-calendar__title" aria-live="polite">
          {monthTitle(shown.year, shown.month, language)}
        </h3>
        <div className="mini-calendar__nav">
          <IconButton size="sm" label={copy.previousMonth} onClick={() => setShown(monthOf(shiftMonth(firstOfShown, -1)))}>
            <Icon name="chevron-left" size={14} />
          </IconButton>
          <button type="button" className="mini-calendar__today" onClick={() => move(today)}>
            {copy.today}
          </button>
          <IconButton size="sm" label={copy.nextMonth} onClick={() => setShown(monthOf(shiftMonth(firstOfShown, 1)))}>
            <Icon name="chevron-right" size={14} />
          </IconButton>
        </div>
      </div>
      <table ref={gridRef} className="mini-calendar__grid" role="grid" aria-label={label} aria-describedby={titleId}>
        <thead>
          <tr>
            {names.map((name) => (
              <th key={name.long} scope="col" abbr={name.long}>
                {name.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, row) => (
            <tr key={row}>
              {week.map((date, column) => {
                if (!date) return <td key={column} role="gridcell" aria-hidden="true" />;
                const hasNote = marks?.notes?.has(date) ?? false;
                const due = marks?.due?.get(date);
                const parts = [longDate(date, language)];
                if (hasNote) parts.push(copy.hasNote);
                if (due) parts.push(copy.dueCount.replace('{{count}}', String(due.count)) + (due.overdue ? `, ${copy.overdue}` : ''));
                const classes = ['mini-calendar__day'];
                if (date === today) classes.push('mini-calendar__day--today');
                if (date === selected) classes.push('mini-calendar__day--selected');
                if (date < today) classes.push('mini-calendar__day--past');
                return (
                  <td key={date} role="gridcell" aria-selected={date === selected}>
                    <button
                      type="button"
                      className={classes.join(' ')}
                      data-date={date}
                      tabIndex={date === tabStop ? 0 : -1}
                      aria-label={parts.join(', ')}
                      aria-current={date === today ? 'date' : undefined}
                      onClick={() => {
                        onSelect(date);
                        onPick(date);
                      }}
                      onKeyDown={(event) => handleKeyDown(event, date)}
                    >
                      <span aria-hidden="true">{Number(date.slice(8))}</span>
                      {hasNote || due ? (
                        <span className="mini-calendar__marks" aria-hidden="true">
                          {hasNote ? <span className="mini-calendar__mark mini-calendar__mark--note" /> : null}
                          {due ? (
                            <span
                              className={`mini-calendar__mark mini-calendar__mark--due${due.overdue ? ' mini-calendar__mark--overdue' : ''}`}
                            />
                          ) : null}
                        </span>
                      ) : null}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
