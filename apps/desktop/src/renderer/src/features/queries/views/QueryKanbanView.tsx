import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import type { PropertyValueType, QueryRowItem, QueryValue } from '@doku/application';
import { groupRows } from '@doku/domain';
import { useDict, useI18n } from '../../../i18n/I18nProvider.js';
import { fieldLabel, formatValue, isBuiltinField } from '../queryValues.js';
import { blockLabel, rowKey } from '../queryRows.js';
import type { WritableValue } from '../useQueryActions.js';
import type { QueryViewProps } from './viewProps.js';

const DRAG_TYPE = 'application/x-doku-query-row';
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const HIDDEN = new Set(['title', 'text', 'path']);

/** The property value a card takes in a column, and its type. */
function writeFor(current: QueryValue, from: string | null, to: QueryValue): { value: WritableValue; type: PropertyValueType } {
  const scalar = (Array.isArray(to) ? (to[0] ?? null) : to) as Exclude<WritableValue, unknown[]>;
  // A list keeps its other items: only the one the card was grouped by changes.
  if (Array.isArray(current)) {
    const items = current.filter((item) => item !== null && !Array.isArray(item)) as Exclude<WritableValue, unknown[] | null>[];
    const name = (item: unknown) => String(item).replace(/^\[\[(.*)\]\]$/, '$1').toLowerCase();
    const target = scalar === null ? null : name(scalar);
    const rest = items.filter((item) => name(item) !== from?.toLowerCase() && name(item) !== target);
    return { value: scalar === null ? rest : [scalar, ...rest], type: 'list' };
  }
  const type: PropertyValueType =
    typeof scalar === 'number' ? 'number' : typeof scalar === 'boolean' ? 'boolean' : typeof scalar === 'string' && ISO_RE.test(scalar) ? 'date' : 'text';
  return { value: scalar, type };
}

/**
 * Results as a board (PRD V2.10.3): one column per value of `group:`, the
 * "no value" column last. Dragging a card, or Alt+←/→ on it, writes the
 * new value in its note; fields Doku computes (task, dates) stay put.
 */
export function QueryKanbanView({ rows, shape, actions }: QueryViewProps) {
  const copy = useDict().queries;
  const { language } = useI18n();
  const field = shape.group ?? 'task';
  // Columns seen so far stay when their last card leaves (until the board groups by another field).
  const seen = useRef<{ field: string; keys: string[] }>({ field, keys: [] });
  if (seen.current.field !== field) seen.current = { field, keys: [] };
  const [moved, setMoved] = useState<Map<string, { value: QueryValue; key: string | null }>>(() => new Map());
  const [over, setOver] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const focusKey = useRef<string | null>(null);
  const board = useRef<HTMLDivElement>(null);

  useEffect(() => setMoved(new Map()), [rows]);

  const shown = rows.map((row) => {
    const change = moved.get(rowKey(row));
    return change ? { ...row, values: { ...row.values, [field]: change.value } } : row;
  });
  const groups = groupRows(shown, field, seen.current.keys);
  for (const group of groups) if (group.key !== null && !seen.current.keys.includes(group.key)) seen.current.keys.push(group.key);
  const editable = (row: QueryRowItem) => row.kind === 'note' && !isBuiltinField(field);
  const extra = shape.columns.filter((name) => !HIDDEN.has(name) && name !== field).slice(0, 3);

  useEffect(() => {
    if (!focusKey.current) return;
    board.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(focusKey.current)}"]`)?.focus();
    focusKey.current = null;
  });

  const move = (row: QueryRowItem, to: number) => {
    const target = groups[to];
    const from = groups.find((group) => group.rows.some((item) => rowKey(item) === rowKey(row)));
    if (!target || !from || target === from || !editable(row)) return;
    const original = rows.find((item) => rowKey(item) === rowKey(row))!.values[field] ?? null;
    const write = writeFor(original, from.key, target.key === null ? null : target.value);
    const key = rowKey(row);
    const change = { value: write.value, key: target.key };
    setMoved((current) => new Map(current).set(key, change));
    const label = target.key === null ? copy.noValue : formatValue(target.value, copy, language);
    setStatus(copy.movedTo.replace('{{value}}', label));
    void actions.setProperty(row, field, write.value, write.type).then((done) => {
      if (done) return;
      setStatus('');
      setMoved((current) => {
        if (current.get(key) !== change) return current;
        const next = new Map(current);
        next.delete(key);
        return next;
      });
    });
  };

  const onCardKey = (event: KeyboardEvent<HTMLElement>, row: QueryRowItem, column: number) => {
    if (!event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    focusKey.current = rowKey(row);
    move(row, column + (event.key === 'ArrowRight' ? 1 : -1));
  };

  const onDrop = (event: DragEvent<HTMLElement>, column: number) => {
    event.preventDefault();
    setOver(null);
    const key = event.dataTransfer.getData(DRAG_TYPE);
    const row = rows.find((item) => rowKey(item) === key);
    if (row) move(row, column);
  };

  return (
    <div className="query-kanban" ref={board}>
      {rows.some(editable) ? <p className="query-kanban__hint">{copy.moveHint}</p> : null}
      <div className="query-kanban__columns">
        {groups.map((group, column) => {
          const heading = group.key === null ? copy.noValue : formatValue(group.value, copy, language) || group.key;
          const id = group.key ?? '\u0000';
          return (
            <section
              key={id}
              className={`query-kanban__column${over === id ? ' query-kanban__column--over' : ''}`}
              aria-label={`${fieldLabel(field, copy)}: ${heading}`}
              onDragOver={(event) => {
                if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                setOver(id);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
              }}
              onDrop={(event) => onDrop(event, column)}
            >
              <h4 className="query-kanban__heading">
                <span className="query-kanban__name">{heading}</span>
                <span className="query-kanban__count">{group.rows.length}</span>
              </h4>
              <ul className="query-kanban__cards">
                {group.rows.map((row) => {
                  const canMove = editable(row);
                  const label = blockLabel(row);
                  return (
                    <li
                      key={rowKey(row)}
                      className={`query-kanban__card${canMove ? '' : ' query-kanban__card--fixed'}`}
                      draggable={canMove}
                      onDragStart={(event) => {
                        event.dataTransfer.setData(DRAG_TYPE, rowKey(row));
                        event.dataTransfer.effectAllowed = 'move';
                      }}
                    >
                      <button
                        type="button"
                        data-card={rowKey(row)}
                        className="query-kanban__title"
                        aria-keyshortcuts={canMove ? 'Alt+ArrowLeft Alt+ArrowRight' : undefined}
                        title={copy.openNote.replace('{{title}}', row.title)}
                        onClick={() => actions.open(row)}
                        onKeyDown={(event) => onCardKey(event, row, column)}
                      >
                        {label}
                      </button>
                      {row.kind === 'block' && label !== row.title ? <p className="query-kanban__note">{row.title}</p> : null}
                      {extra.length > 0 ? (
                        <dl className="query-kanban__fields">
                          {extra.map((name) => {
                            const text = formatValue(row.values[name] ?? null, copy, language);
                            return text ? (
                              <div key={name} className="query-kanban__field">
                                <dt>{fieldLabel(name, copy)}</dt>
                                <dd>{text}</dd>
                              </div>
                            ) : null;
                          })}
                        </dl>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="sr-only" role="status">
        {status}
      </p>
    </div>
  );
}
