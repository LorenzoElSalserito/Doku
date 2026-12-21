import type { QueryRowItem } from '@doku/application';
import { groupRows, type TaskMarker } from '@doku/domain';
import { useDict, useI18n } from '../../../i18n/I18nProvider.js';
import { DateChip, MarkerChip, PriorityChip, markerNeedsChip } from '../../journal/TaskParts.js';
import { useToday } from '../../journal/useJournalData.js';
import { fieldLabel, formatValue } from '../queryValues.js';
import { blockLabel, isDone, isTask, rowKey } from '../queryRows.js';
import type { QueryViewProps } from './viewProps.js';

const PLAIN = new Set(['title', 'text', 'task', 'priority', 'scheduled', 'deadline', 'path']);

interface Section {
  key: string;
  heading: string | null;
  /** The note a heading opens (block results grouped by note). */
  note: QueryRowItem | null;
  rows: QueryRowItem[];
}

/**
 * Results as a list (PRD V2.10.3): blocks under the note they come from,
 * with their breadcrumb, tasks with a checkbox that writes the file; notes
 * with a few of their properties. `group:` puts them under its values.
 */
export function QueryListView({ rows, shape, actions }: QueryViewProps) {
  const dict = useDict();
  const copy = dict.queries;
  const { language } = useI18n();
  const today = useToday();
  const meta = shape.columns.filter((field) => !PLAIN.has(field)).slice(0, 3);

  let sections: Section[];
  if (shape.group) {
    sections = groupRows(rows, shape.group).map((group) => ({
      key: group.key ?? '\u0000',
      heading: group.key === null ? copy.noValue : formatValue(group.value, copy, language),
      note: null,
      rows: group.rows,
    }));
  } else if (rows.some((row) => row.kind === 'block')) {
    const byNote = new Map<string, Section>();
    for (const row of rows) {
      let section = byNote.get(row.path);
      if (!section) {
        section = { key: row.path, heading: row.title, note: { ...row, line: null }, rows: [] };
        byNote.set(row.path, section);
      }
      section.rows.push(row);
    }
    sections = [...byNote.values()];
  } else sections = [{ key: '', heading: null, note: null, rows }];

  return (
    <div className="query-list">
      {sections.map((section) => (
        <section key={section.key} className="query-list__section">
          {section.heading !== null ? (
            <h4 className="query-list__heading">
              {section.note ? (
                <button
                  type="button"
                  className="query-list__link"
                  onClick={() => actions.open(section.note!)}
                  title={copy.openNote.replace('{{title}}', section.heading)}
                >
                  {section.heading}
                </button>
              ) : (
                section.heading
              )}
              <span className="query-list__heading-count">{section.rows.length}</span>
            </h4>
          ) : null}
          <ul className="query-list__items">
            {section.rows.map((row) => {
              const task = isTask(row);
              const done = isDone(row);
              const marker = String(row.values.task ?? '') as TaskMarker;
              const priority = row.values.priority as 'A' | 'B' | 'C' | null;
              const label = blockLabel(row);
              const breadcrumb = section.note ? row.breadcrumb : [row.kind === 'block' ? row.title : '', ...row.breadcrumb].filter(Boolean);
              return (
                <li key={rowKey(row)} className={`query-list__item${done ? ' query-list__item--done' : ''}`}>
                  {task ? (
                    <input
                      type="checkbox"
                      className={`doku-task doku-task--input${done ? ' doku-task--checked' : ''}`}
                      checked={done}
                      disabled={!actions.setDone}
                      aria-label={(done ? dict.tasks.markOpen : dict.tasks.markDone).replace('{{text}}', label)}
                      onChange={() => void actions.setDone?.(row, !done)}
                    />
                  ) : null}
                  <div className="query-list__body">
                    {breadcrumb.length > 0 ? <p className="query-list__crumbs">{breadcrumb.join(' › ')}</p> : null}
                    <p className="query-list__line">
                      {task && markerNeedsChip(marker, false) && dict.tasks.markers[marker] ? (
                        <MarkerChip marker={marker} labels={dict.tasks} />
                      ) : null}
                      {priority ? <PriorityChip priority={priority} labels={dict.tasks} /> : null}
                      <button
                        type="button"
                        className="query-list__link query-list__text"
                        onClick={() => actions.open(row)}
                      >
                        {label}
                      </button>
                    </p>
                    {row.values.scheduled || row.values.deadline || meta.length > 0 ? (
                      <p className="query-list__meta">
                        {typeof row.values.scheduled === 'string' ? (
                          <DateChip kind="SCHEDULED" date={row.values.scheduled} today={today} open={!done} language={language} labels={dict.tasks} />
                        ) : null}
                        {typeof row.values.deadline === 'string' ? (
                          <DateChip kind="DEADLINE" date={row.values.deadline} today={today} open={!done} language={language} labels={dict.tasks} />
                        ) : null}
                        {meta.map((field) => {
                          const text = formatValue(row.values[field] ?? null, copy, language);
                          return text ? (
                            <span key={field} className="query-list__field">
                              <span className="query-list__field-key">{fieldLabel(field, copy)}</span> {text}
                            </span>
                          ) : null;
                        })}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
