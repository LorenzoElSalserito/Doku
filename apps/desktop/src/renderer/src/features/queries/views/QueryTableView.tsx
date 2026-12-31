import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { PropertyValueType, QueryRowItem, QueryValue } from '@doku/application';
import { sortRows } from '@doku/domain';
import { Icon } from '@doku/ui';
import { useDict, useI18n } from '../../../i18n/I18nProvider.js';
import { editKindOf, editText, fieldLabel, formatValue, writeOf, type EditKind } from '../queryValues.js';
import { blockLabel, rowKey } from '../queryRows.js';
import type { WritableValue } from '../useQueryActions.js';
import type { QueryViewProps } from './viewProps.js';

const ROW_HEIGHT = { comfortable: 36, compact: 28 } as const;
/** Rows drawn above and below the visible ones. */
const OVERSCAN = 12;
/** Below this many rows every row is drawn. */
const VIRTUAL_FROM = 80;
const MIN_WIDTH = 72;
const MAX_WIDTH = 640;
const RESIZE_STEP = 16;

type Sort = { field: string; dir: 'asc' | 'desc' } | null;
interface Editing {
  row: number;
  col: number;
  kind: EditKind;
  text: string;
  invalid: boolean;
}

const defaultWidth = (field: string) => (field === 'text' ? 280 : field === 'title' ? 200 : 128);

/**
 * Results as a table (PRD V2.10.3): a keyboard grid (arrows, Home/End,
 * Enter or F2 to edit, Escape to leave), sortable columns, widths that
 * drag or step with the arrow keys, rows drawn only near the viewport.
 * A cell of a note property writes that property in the note.
 */
export function QueryTableView({
  rows,
  shape,
  actions,
  compact,
  labelledBy,
}: QueryViewProps & { compact: boolean; /** Id of the block's title, which names the grid. */ labelledBy?: string }) {
  const copy = useDict().queries;
  const { language } = useI18n();
  const columns = shape.columns;
  const rowHeight = compact ? ROW_HEIGHT.compact : ROW_HEIGHT.comfortable;
  const [sort, setSort] = useState<Sort>(null);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [active, setActive] = useState({ row: 0, col: 0 });
  const [editing, setEditing] = useState<Editing | null>(null);
  // Values written from here, shown until the next answer of the query carries them.
  const [written, setWritten] = useState<Map<string, QueryValue>>(() => new Map());
  const [scroll, setScroll] = useState({ top: 0, height: 480 });
  const scroller = useRef<HTMLDivElement>(null);
  const focusCell = useRef(false);

  useEffect(() => setWritten(new Map()), [rows]);

  const ordered = useMemo(() => (sort ? sortRows(rows, [sort]) : rows), [rows, sort]);
  const valueOf = (row: QueryRowItem, field: string): QueryValue =>
    written.get(`${rowKey(row)}\u0000${field}`) ?? row.values[field] ?? null;
  const samples = useMemo(
    () => Object.fromEntries(columns.map((field) => [field, rows.slice(0, 50).map((row) => row.values[field] ?? null)])),
    [columns, rows],
  );
  const kindOf = (row: QueryRowItem, field: string): EditKind | null =>
    row.kind === 'note' ? editKindOf(field, valueOf(row, field), samples[field]) : null;

  const virtual = ordered.length >= VIRTUAL_FROM;
  const first = virtual ? Math.max(0, Math.floor(scroll.top / rowHeight) - OVERSCAN) : 0;
  const last = virtual
    ? Math.min(ordered.length, Math.ceil((scroll.top + scroll.height) / rowHeight) + OVERSCAN)
    : ordered.length;

  // Keeps the active cell drawn and in view, then focuses it when asked.
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    if (virtual) {
      const top = active.row * rowHeight;
      const head = rowHeight;
      if (top < box.scrollTop) box.scrollTop = top;
      else if (top + rowHeight + head > box.scrollTop + box.clientHeight) box.scrollTop = top + rowHeight + head - box.clientHeight;
    }
    if (!focusCell.current) return;
    const cell = box.querySelector<HTMLElement>(`[data-cell="${active.row}:${active.col}"]`);
    if (cell) {
      focusCell.current = false;
      cell.focus({ preventScroll: !virtual });
      if (!virtual) cell.scrollIntoView?.({ block: 'nearest' });
    }
  });

  const moveTo = (row: number, col: number) => {
    focusCell.current = true;
    setActive({ row: Math.max(0, Math.min(ordered.length - 1, row)), col: Math.max(0, Math.min(columns.length - 1, col)) });
  };

  const startEdit = (rowIndex: number, col: number) => {
    const row = ordered[rowIndex]!;
    const field = columns[col]!;
    const kind = kindOf(row, field);
    if (!kind) return;
    if (kind === 'boolean') {
      void commitValue(row, field, valueOf(row, field) !== true, 'boolean');
      return;
    }
    setEditing({ row: rowIndex, col, kind, text: editText(kind, valueOf(row, field)), invalid: false });
  };

  const commitValue = async (row: QueryRowItem, field: string, value: WritableValue, type: PropertyValueType) => {
    const key = `${rowKey(row)}\u0000${field}`;
    setWritten((current) => new Map(current).set(key, value));
    // Nothing written (stale line, unsaved tab, error): the cell shows the note again.
    if (!(await actions.setProperty(row, field, value, type))) {
      setWritten((current) => {
        if (current.get(key) !== value) return current;
        const next = new Map(current);
        next.delete(key);
        return next;
      });
    }
  };

  const finishEdit = (save: boolean) => {
    if (!editing) return;
    if (save) {
      const write = writeOf(editing.kind, editing.text);
      if (!write) {
        setEditing({ ...editing, invalid: true });
        return;
      }
      const row = ordered[editing.row]!;
      const field = columns[editing.col]!;
      const before = editText(editing.kind, valueOf(row, field));
      if (editing.text.trim() !== before.trim()) void commitValue(row, field, write.value, write.type);
    }
    setEditing(null);
    focusCell.current = true;
  };

  const onCellKey = (event: KeyboardEvent<HTMLTableCellElement>, rowIndex: number, col: number) => {
    if (editing) return;
    const page = Math.max(1, Math.floor(scroll.height / rowHeight) - 1);
    const moves: Record<string, () => void> = {
      ArrowUp: () => moveTo(rowIndex - 1, col),
      ArrowDown: () => moveTo(rowIndex + 1, col),
      ArrowLeft: () => moveTo(rowIndex, col - 1),
      ArrowRight: () => moveTo(rowIndex, col + 1),
      Home: () => moveTo(event.ctrlKey ? 0 : rowIndex, 0),
      End: () => moveTo(event.ctrlKey ? ordered.length - 1 : rowIndex, columns.length - 1),
      PageUp: () => moveTo(rowIndex - page, col),
      PageDown: () => moveTo(rowIndex + page, col),
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      move();
      return;
    }
    const row = ordered[rowIndex]!;
    const field = columns[col]!;
    if (event.key === 'Enter' || event.key === 'F2' || (event.key === ' ' && kindOf(row, field) === 'boolean')) {
      event.preventDefault();
      if (kindOf(row, field)) startEdit(rowIndex, col);
      else if (event.key === 'Enter' && (field === 'title' || field === 'text')) actions.open(row);
    }
  };

  const cycleSort = (field: string) =>
    setSort((current) =>
      current?.field !== field ? { field, dir: 'asc' } : current.dir === 'asc' ? { field, dir: 'desc' } : null,
    );

  const widthOf = (field: string) => widths[field] ?? defaultWidth(field);
  const setWidth = (field: string, width: number) =>
    setWidths((current) => ({ ...current, [field]: Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.round(width))) }));

  const startResize = (event: PointerEvent<HTMLSpanElement>, field: string) => {
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    const startWidth = widthOf(field);
    const move = (next: globalThis.PointerEvent) => setWidth(field, startWidth + next.clientX - startX);
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  };

  const total = columns.reduce((sum, field) => sum + widthOf(field), 0);
  const visible = ordered.slice(first, last);

  return (
    <div
      ref={scroller}
      className={`query-table${compact ? ' query-table--compact' : ''}`}
      onScroll={(event) => {
        const box = event.currentTarget;
        if (virtual) setScroll({ top: box.scrollTop, height: box.clientHeight });
      }}
    >
      <table role="grid" aria-labelledby={labelledBy} aria-rowcount={ordered.length + 1} aria-colcount={columns.length} style={{ width: total, minWidth: '100%' }}>
        <colgroup>
          {columns.map((field) => (
            <col key={field} style={{ width: widthOf(field) }} />
          ))}
        </colgroup>
        <thead>
          <tr aria-rowindex={1}>
            {columns.map((field, col) => {
              const label = fieldLabel(field, copy);
              const dir = sort?.field === field ? sort.dir : null;
              return (
                <th
                  key={field}
                  scope="col"
                  aria-colindex={col + 1}
                  aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none'}
                >
                  <button
                    type="button"
                    className="query-table__sort"
                    title={copy.sortBy.replace('{{field}}', label)}
                    onClick={() => cycleSort(field)}
                  >
                    <span className="query-table__label">{label}</span>
                    {dir ? <Icon name={dir === 'asc' ? 'caret-up-fill' : 'caret-down-fill'} size={10} /> : null}
                  </button>
                  <span
                    role="separator"
                    tabIndex={0}
                    aria-orientation="vertical"
                    aria-label={copy.resize.replace('{{field}}', label)}
                    aria-valuemin={MIN_WIDTH}
                    aria-valuemax={MAX_WIDTH}
                    aria-valuenow={widthOf(field)}
                    className="query-table__resize"
                    onPointerDown={(event) => startResize(event, field)}
                    onKeyDown={(event) => {
                      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                      event.preventDefault();
                      setWidth(field, widthOf(field) + (event.key === 'ArrowRight' ? RESIZE_STEP : -RESIZE_STEP));
                    }}
                  />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {first > 0 ? <tr aria-hidden="true" className="query-table__spacer" style={{ height: first * rowHeight }} /> : null}
          {visible.map((row, offset) => {
            const rowIndex = first + offset;
            return (
              <tr key={rowKey(row)} aria-rowindex={rowIndex + 2} style={{ height: rowHeight }}>
                {columns.map((field, col) => {
                  const isActive = active.row === rowIndex && active.col === col;
                  const kind = kindOf(row, field);
                  const value = valueOf(row, field);
                  const isEditing = editing?.row === rowIndex && editing.col === col;
                  const text = field === 'text' ? blockLabel(row) : formatValue(value, copy, language);
                  return (
                    <td
                      key={field}
                      role="gridcell"
                      aria-colindex={col + 1}
                      aria-readonly={kind ? undefined : true}
                      tabIndex={isActive && !isEditing ? 0 : -1}
                      data-cell={`${rowIndex}:${col}`}
                      className={`query-table__cell${kind ? ' query-table__cell--editable' : ''}`}
                      onFocus={() => {
                        if (!isActive) setActive({ row: rowIndex, col });
                      }}
                      onKeyDown={(event) => onCellKey(event, rowIndex, col)}
                      onDoubleClick={() => (kind && kind !== 'boolean' ? startEdit(rowIndex, col) : undefined)}
                    >
                      {isEditing ? (
                        <input
                          autoFocus
                          data-draft
                          className="query-table__input"
                          type={editing.kind === 'date' ? 'date' : 'text'}
                          inputMode={editing.kind === 'number' ? 'decimal' : undefined}
                          value={editing.text}
                          aria-invalid={editing.invalid || undefined}
                          aria-label={copy.editCell.replace('{{field}}', fieldLabel(field, copy)).replace('{{title}}', row.title)}
                          onChange={(event) => setEditing({ ...editing, text: event.target.value, invalid: false })}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault();
                              finishEdit(true);
                            } else if (event.key === 'Escape') {
                              event.preventDefault();
                              event.stopPropagation();
                              finishEdit(false);
                            }
                          }}
                          onBlur={() => finishEdit(true)}
                        />
                      ) : kind === 'boolean' ? (
                        <input
                          type="checkbox"
                          tabIndex={-1}
                          className="query-table__check"
                          checked={value === true}
                          aria-label={copy.editCell.replace('{{field}}', fieldLabel(field, copy)).replace('{{title}}', row.title)}
                          onChange={() => void commitValue(row, field, value !== true, 'boolean')}
                        />
                      ) : field === 'title' || field === 'text' ? (
                        <button
                          type="button"
                          tabIndex={-1}
                          className="query-table__open"
                          title={copy.openNote.replace('{{title}}', row.title)}
                          onClick={() => actions.open(row)}
                        >
                          {text}
                        </button>
                      ) : (
                        <span className="query-table__value" title={text || undefined}>
                          {text}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
          {last < ordered.length ? (
            <tr aria-hidden="true" className="query-table__spacer" style={{ height: (ordered.length - last) * rowHeight }} />
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
