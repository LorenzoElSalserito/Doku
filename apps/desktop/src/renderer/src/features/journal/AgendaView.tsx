import { useId, useMemo, useState } from 'react';
import { Icon, IconButton, SegmentedControl } from '@doku/ui';
import type { TaskItem } from '@doku/application';
import { buildAgenda, type AgendaBucket, type AgendaGrouping, type IsoDate } from '@doku/domain';
import { countText } from '../../i18n/countText.js';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useEmptyText } from '../vault/indexReady.js';
import { useOverlayView } from './useOverlayView.js';
import { TaskList, noteLabel, type TaskListActions } from './TaskList.js';

interface AgendaViewProps {
  tasks: TaskItem[] | null;
  failed: boolean;
  today: IsoDate;
  actions: TaskListActions;
  onClose: () => void;
}

const BUCKET_ICONS: Record<AgendaBucket, 'exclamation-triangle' | 'calendar-event' | 'calendar3' | 'clock-history' | 'list-check'> = {
  overdue: 'exclamation-triangle',
  today: 'calendar-event',
  upcoming: 'calendar3',
  later: 'clock-history',
  undated: 'list-check',
};

/** Grouping kept for the session, so the Agenda opens as it was left. */
let lastGrouping: AgendaGrouping = 'none';

/**
 * The Agenda (PRD V2.8.3): every open task of the vault, in date buckets,
 * optionally grouped by note, tag or priority. A view over the editor, not
 * a file; Escape goes back to the editor.
 */
export function AgendaView({ tasks, failed, today, actions, onClose }: AgendaViewProps) {
  const dict = useDict();
  const copy = dict.agenda;
  const emptyText = useEmptyText();
  const { language } = useI18n();
  const [grouping, setGrouping] = useState<AgendaGrouping>(lastGrouping);
  const headingId = useId();
  const { viewRef, headingRef } = useOverlayView(onClose);
  const sections = useMemo(() => (tasks ? buildAgenda(tasks, today, grouping) : []), [tasks, today, grouping]);
  const format = new Intl.NumberFormat(language);

  const changeGrouping = (value: AgendaGrouping) => {
    lastGrouping = value;
    setGrouping(value);
  };

  const groupLabel = (key: string, label: string) => {
    if (grouping === 'note') return noteLabel({ path: key, title: label }, today, language);
    if (key !== '') return label;
    return grouping === 'tag' ? copy.noTag : grouping === 'priority' ? copy.noPriority : '';
  };

  return (
    <section className="overlay-page agenda" aria-labelledby={headingId} data-testid="agenda" ref={viewRef}>
      <header className="overlay-page__header">
        <div className="overlay-page__title-row">
          <span className="overlay-page__icon" aria-hidden="true">
            <Icon name="list-check" size={20} />
          </span>
          <h2 id={headingId} ref={headingRef} className="overlay-page__title" tabIndex={-1}>
            {copy.title}
          </h2>
          <IconButton label={dict.journal.close} onClick={onClose}>
            <Icon name="x-lg" size={16} />
          </IconButton>
        </div>
        <div className="overlay-page__toolbar">
          {tasks ? (
            <p className="overlay-page__summary">{countText(copy.summaryOne, copy.summary, tasks.length, language)}</p>
          ) : null}
          <div className="agenda__grouping">
            <span className="agenda__grouping-label" aria-hidden="true">
              {copy.groupBy}
            </span>
            <SegmentedControl
              value={grouping}
              onChange={changeGrouping}
              ariaLabel={copy.groupBy}
              idPrefix="agenda-group"
              options={(['none', 'note', 'tag', 'priority'] as const).map((value) => ({
                value,
                label: copy.groups[value],
              }))}
            />
          </div>
        </div>
      </header>

      <div className="overlay-page__body" aria-busy={tasks === null && !failed ? true : undefined}>
        {failed ? (
          <p className="overlay-page__error" role="alert">
            {copy.error}
          </p>
        ) : tasks === null ? (
          <p className="workspace__panel-meta">{copy.loading}</p>
        ) : sections.length === 0 ? (
          <p className="overlay-page__empty">{emptyText(copy.empty)}</p>
        ) : (
          sections.map((section) => (
            <section
              key={section.bucket}
              className={`agenda__bucket agenda__bucket--${section.bucket}`}
              aria-labelledby={`${headingId}-${section.bucket}`}
            >
              <h3 id={`${headingId}-${section.bucket}`} className="agenda__bucket-title">
                <Icon name={BUCKET_ICONS[section.bucket]} size={14} />
                <span>{copy.buckets[section.bucket]}</span>
                <span className="agenda__count">{format.format(section.count)}</span>
              </h3>
              {section.groups.map((group) => {
                const label = groupLabel(group.key, group.label);
                return (
                  <div key={group.key || '-'} className="agenda__group">
                    {label ? <h4 className="agenda__group-title">{label}</h4> : null}
                    <TaskList tasks={group.tasks} today={today} actions={actions} showNote={grouping !== 'note'} />
                  </div>
                );
              })}
            </section>
          ))
        )}
      </div>
    </section>
  );
}
