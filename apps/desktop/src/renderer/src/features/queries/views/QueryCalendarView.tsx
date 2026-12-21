import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import type { QueryRowItem } from '@doku/application';
import { addDays, isoDate, monthGrid, weekdayOf, type IsoDate } from '@doku/domain';
import { Icon, IconButton, SegmentedControl } from '@doku/ui';
import { useDict, useI18n } from '../../../i18n/I18nProvider.js';
import { longDate, monthTitle, weekStartOf, weekdayNames } from '../../journal/dateLabels.js';
import { useToday } from '../../journal/useJournalData.js';
import { isBuiltinField } from '../queryValues.js';
import { blockLabel, isDone, rowKey } from '../queryRows.js';
import type { QueryViewProps } from './viewProps.js';

const DRAG_TYPE = 'application/x-doku-query-row';
/** Items a day of the month grid shows before "+N more". */
const MONTH_ITEMS = 3;

type Mode = 'month' | 'week';

const monthOf = (date: IsoDate) => ({ year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) - 1 });
const startOfWeek = (date: IsoDate, weekStart: 0 | 1): IsoDate =>
  addDays(date, -((weekdayOf(date) - weekStart + 7) % 7));

/**
 * Results on a calendar (PRD V2.10.3), by `date:` or by each row's own day
 * (scheduled, deadline, `date` property, daily note). Month or week; an
 * item dragged to another day, or moved with Alt and the arrows, gets that
 * date written in its note; a click on a day opens its daily note.
 */
export function QueryCalendarView({ rows, shape, actions }: QueryViewProps) {
  const copy = useDict().queries;
  const { language } = useI18n();
  const today = useToday();
  const weekStart = weekStartOf(language);
  const dated = rows.filter((row) => row.date !== null);
  const [mode, setMode] = useState<Mode>('month');
  // The first dated row decides where the calendar opens, else today.
  const [anchor, setAnchor] = useState<IsoDate>(() => (dated[0]?.date as IsoDate | undefined) ?? today);
  const [moved, setMoved] = useState<Map<string, IsoDate>>(() => new Map());
  const [over, setOver] = useState<IsoDate | null>(null);
  const focusKey = useRef<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => setMoved(new Map()), [rows]);
  useEffect(() => {
    if (!focusKey.current) return;
    root.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(focusKey.current)}"]`)?.focus();
    focusKey.current = null;
  });

  const dayOf = (row: QueryRowItem): IsoDate | null => moved.get(rowKey(row)) ?? (row.date as IsoDate | null);
  const byDay = new Map<IsoDate, QueryRowItem[]>();
  for (const row of dated) {
    const day = dayOf(row)!;
    byDay.set(day, [...(byDay.get(day) ?? []), row]);
  }

  const editable = (row: QueryRowItem) =>
    row.kind === 'note'
      ? shape.dateField === null || !isBuiltinField(shape.dateField)
      : row.lineText !== null && (shape.dateField === null || shape.dateField === 'scheduled' || shape.dateField === 'deadline');

  const moveTo = (row: QueryRowItem, date: IsoDate) => {
    if (!editable(row) || dayOf(row) === date) return;
    const key = rowKey(row);
    setMoved((current) => new Map(current).set(key, date));
    void actions.moveToDay(row, date, shape.dateField).then((done) => {
      if (done) return;
      setMoved((current) => {
        if (current.get(key) !== date) return current;
        const next = new Map(current);
        next.delete(key);
        return next;
      });
    });
  };

  const onItemKey = (event: KeyboardEvent<HTMLButtonElement>, row: QueryRowItem) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!event.altKey || !(event.key in steps)) return;
    event.preventDefault();
    const next = addDays(dayOf(row)!, steps[event.key]!);
    focusKey.current = rowKey(row);
    moveTo(row, next);
    setAnchor(next);
  };

  const onDrop = (event: DragEvent<HTMLElement>, date: IsoDate) => {
    event.preventDefault();
    setOver(null);
    const row = rows.find((item) => rowKey(item) === event.dataTransfer.getData(DRAG_TYPE));
    if (row) moveTo(row, date);
  };

  const shown = monthOf(anchor);
  const weeks =
    mode === 'month'
      ? monthGrid(shown.year, shown.month, weekStart)
      : [Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(anchor, weekStart), index))];
  const names = weekdayNames(language, weekStart);
  const step = (direction: 1 | -1) =>
    setAnchor((current) =>
      mode === 'week'
        ? addDays(current, 7 * direction)
        : isoDate(new Date(monthOf(current).year, monthOf(current).month + direction, 1, 12)),
    );
  const title =
    mode === 'month'
      ? monthTitle(shown.year, shown.month, language)
      : `${longDate(weeks[0]![0]!, language)} – ${longDate(weeks[0]![6]!, language)}`;

  return (
    <div className={`query-calendar query-calendar--${mode}`} ref={root}>
      <div className="query-calendar__bar">
        <h4 className="query-calendar__title" aria-live="polite">
          {title}
        </h4>
        <div className="query-calendar__nav">
          <IconButton size="sm" label={copy.previous} onClick={() => step(-1)}>
            <Icon name="chevron-left" size={14} />
          </IconButton>
          <button type="button" className="query-calendar__today" onClick={() => setAnchor(today)}>
            {copy.today}
          </button>
          <IconButton size="sm" label={copy.next} onClick={() => step(1)}>
            <Icon name="chevron-right" size={14} />
          </IconButton>
        </div>
        <SegmentedControl<Mode>
          value={mode}
          ariaLabel={copy.views.calendar}
          options={[
            { value: 'month', label: copy.month },
            { value: 'week', label: copy.week },
          ]}
          onChange={setMode}
        />
      </div>
      {dated.some(editable) ? <p className="query-calendar__hint">{copy.dayHint}</p> : null}
      <div className="query-calendar__grid" role="table" aria-label={title}>
        <div className="query-calendar__row query-calendar__row--head" role="row">
          {names.map((name) => (
            <span key={name.long} role="columnheader" className="query-calendar__weekday" title={name.long}>
              {mode === 'week' ? name.long : name.short}
            </span>
          ))}
        </div>
        {weeks.map((week, index) => (
          <div key={index} className="query-calendar__row" role="row">
            {week.map((date, column) => {
              if (!date) return <span key={column} role="cell" className="query-calendar__day query-calendar__day--pad" />;
              const items = byDay.get(date) ?? [];
              const limit = mode === 'month' ? MONTH_ITEMS : Infinity;
              const classes = ['query-calendar__day'];
              if (date === today) classes.push('query-calendar__day--today');
              if (over === date) classes.push('query-calendar__day--over');
              return (
                <div
                  key={date}
                  role="cell"
                  className={classes.join(' ')}
                  onDragOver={(event) => {
                    if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                    setOver(date);
                  }}
                  onDragLeave={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
                  }}
                  onDrop={(event) => onDrop(event, date)}
                >
                  <button
                    type="button"
                    className="query-calendar__date"
                    aria-label={copy.openDay.replace('{{date}}', longDate(date, language))}
                    aria-current={date === today ? 'date' : undefined}
                    onClick={() => actions.openDay(date)}
                  >
                    {Number(date.slice(8, 10))}
                  </button>
                  <ul className="query-calendar__items">
                    {items.slice(0, limit).map((row) => {
                      const canMove = editable(row);
                      return (
                        <li key={rowKey(row)}>
                          <button
                            type="button"
                            data-item={rowKey(row)}
                            draggable={canMove}
                            title={row.kind === 'block' ? `${row.title}: ${blockLabel(row)}` : row.title}
                            aria-keyshortcuts={canMove ? 'Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown' : undefined}
                            className={`query-calendar__item${isDone(row) ? ' query-calendar__item--done' : ''}${canMove ? '' : ' query-calendar__item--fixed'}`}
                            onDragStart={(event) => {
                              event.dataTransfer.setData(DRAG_TYPE, rowKey(row));
                              event.dataTransfer.effectAllowed = 'move';
                            }}
                            onKeyDown={(event) => onItemKey(event, row)}
                            onClick={() => actions.open(row)}
                          >
                            {blockLabel(row)}
                          </button>
                        </li>
                      );
                    })}
                    {items.length > limit ? (
                      <li>
                        <button
                          type="button"
                          className="query-calendar__more"
                          onClick={() => {
                            setAnchor(date);
                            setMode('week');
                          }}
                        >
                          {copy.more.replace('{{count}}', String(items.length - limit))}
                        </button>
                      </li>
                    ) : null}
                  </ul>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
