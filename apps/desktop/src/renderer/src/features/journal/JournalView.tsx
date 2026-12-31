import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button, Icon, IconButton } from '@doku/ui';
import type { JournalEntry, TaskItem } from '@doku/application';
import type { IsoDate } from '@doku/domain';
import { countText } from '../../i18n/countText.js';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useEmptyText } from '../vault/indexReady.js';
import { usePreviewLinks } from '../links/usePreviewLinks.js';
import { toHostPath } from '../links/vaultPaths.js';
import { MarkdownPreview, type PreviewProperties, type PreviewTasks } from '../workspace/MarkdownPreview.js';
import { DueTasks } from './DueTasks.js';
import { useOverlayView } from './useOverlayView.js';
import { longDate, relativeDay } from './dateLabels.js';
import type { TaskActions } from './useTaskActions.js';

interface JournalViewProps {
  /** Vault folder on disk (images of the notes). */
  root: string;
  journals: JournalEntry[] | null;
  tasks: TaskItem[] | null;
  failed: boolean;
  today: IsoDate;
  /** Changes when the vault changes: the days load again. */
  revision: number;
  actions: TaskActions;
  /** Opens (creating it if needed) the daily note of `date` in the editor. */
  openDay: (date: IsoDate) => void;
  openNote: (path: string) => void;
  createNote: (name: string) => Promise<void>;
  notify: (message: string | null) => void;
  properties?: PreviewProperties;
  onClose: () => void;
}

const PAGE = 7;

/**
 * The Journal view (PRD V2.7): daily notes one under the other, newest
 * first, read as previews. Tasks tick in place; a day's title opens the note
 * in the editor. Older days load as the reader reaches the end.
 */
export function JournalView({
  root,
  journals,
  tasks,
  failed,
  today,
  revision,
  actions,
  openDay,
  openNote,
  createNote,
  notify,
  properties,
  onClose,
}: JournalViewProps) {
  const dict = useDict();
  const copy = dict.journal;
  const emptyText = useEmptyText();
  const { language } = useI18n();
  const headingId = useId();
  const { viewRef, headingRef } = useOverlayView(onClose);
  const moreRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(PAGE);
  const days = journals ?? [];
  const todayEntry = days.find((entry) => entry.date === today);
  const older = days.filter((entry) => entry.date < today);
  const visible = older.slice(0, Math.max(0, shown - 1));
  const hasMore = visible.length < older.length;

  useEffect(() => {
    const sentinel = moreRef.current;
    if (!sentinel || !hasMore || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setShown((count) => count + PAGE);
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, visible.length]);

  const dayProps = { root, today, revision, actions, openNote, createNote, notify, properties, openDay };

  return (
    <section className="overlay-page journal" aria-labelledby={headingId} data-testid="journal" ref={viewRef}>
      <header className="overlay-page__header">
        <div className="overlay-page__title-row">
          <span className="overlay-page__icon" aria-hidden="true">
            <Icon name="journal-text" size={20} />
          </span>
          <h2 id={headingId} ref={headingRef} className="overlay-page__title" tabIndex={-1}>
            {copy.view}
          </h2>
          <IconButton label={copy.close} onClick={onClose}>
            <Icon name="x-lg" size={16} />
          </IconButton>
        </div>
        {journals ? (
          <p className="overlay-page__summary">
            {countText(copy.summaryOne, copy.summary, journals.length, language)}
          </p>
        ) : null}
      </header>

      <div className="overlay-page__body journal__days" aria-busy={journals === null && !failed ? true : undefined}>
        {failed ? (
          <p className="overlay-page__error" role="alert">
            {copy.error}
          </p>
        ) : journals === null ? (
          <p className="workspace__panel-meta">{copy.loading}</p>
        ) : (
          <>
            {todayEntry ? (
              <JournalDay entry={todayEntry} isToday {...dayProps}>
                <DueTasks tasks={tasks ?? []} today={today} notePath={todayEntry.path} actions={actions} />
              </JournalDay>
            ) : (
              <article className="journal-day journal-day--today journal-day--empty" aria-label={copy.today}>
                <DayHeading date={today} today={today} onOpen={() => openDay(today)} />
                <div className="journal-day__placeholder">
                  <p>{emptyText(copy.noToday)}</p>
                  <Button variant="primary" size="sm" onClick={() => openDay(today)}>
                    <Icon name="plus-lg" size={14} />
                    {copy.createToday}
                  </Button>
                </div>
                <DueTasks tasks={tasks ?? []} today={today} notePath="" actions={actions} />
              </article>
            )}
            {visible.map((entry) => (
              <JournalDay key={entry.path} entry={entry} isToday={false} {...dayProps} />
            ))}
            {older.length === 0 && !todayEntry ? <p className="overlay-page__empty">{emptyText(copy.empty)}</p> : null}
            {hasMore ? (
              <div ref={moreRef} className="journal__more">
                <Button variant="ghost" size="sm" onClick={() => setShown((count) => count + PAGE)}>
                  {copy.loadOlder}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}

function DayHeading({ date, today, onOpen }: { date: IsoDate; today: IsoDate; onOpen: () => void }) {
  const { language } = useI18n();
  const copy = useDict().journal;
  const title = longDate(date, language);
  return (
    <h3 className="journal-day__title">
      <button
        type="button"
        className="journal-day__open"
        onClick={onOpen}
        title={copy.openNote.replace('{{title}}', title)}
      >
        <time dateTime={date}>{title}</time>
      </button>
      <span className="journal-day__relative">{relativeDay(date, today, language)}</span>
    </h3>
  );
}

interface JournalDayProps {
  root: string;
  entry: JournalEntry;
  isToday: boolean;
  today: IsoDate;
  revision: number;
  actions: TaskActions;
  openDay: (date: IsoDate) => void;
  openNote: (path: string) => void;
  createNote: (name: string) => Promise<void>;
  notify: (message: string | null) => void;
  properties?: PreviewProperties;
  children?: ReactNode;
}

function JournalDay({
  root,
  entry,
  isToday,
  today,
  revision,
  actions,
  openDay,
  openNote,
  createNote,
  notify,
  properties,
  children,
}: JournalDayProps) {
  const dict = useDict();
  const { language } = useI18n();
  const [content, setContent] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    window.doku.vault
      .read(entry.path)
      .then((note) => {
        if (cancelled) return;
        setContent(note.content);
        setMissing(false);
      })
      .catch(() => {
        if (!cancelled) setMissing(true);
      });
    return () => {
      cancelled = true;
    };
  }, [entry.path, revision]);

  const links = usePreviewLinks({ notePath: entry.path, content: content ?? '', openNote, createNote, notify });
  const lines = content?.split('\n') ?? [];
  const previewTasks: PreviewTasks = {
    today,
    language,
    labels: dict.tasks,
    toggle: (line, done) => void actions.setDone(entry.path, line, lines[line] ?? '', done),
  };

  return (
    <article
      className={`journal-day${isToday ? ' journal-day--today' : ''}`}
      aria-label={longDate(entry.date, language)}
      data-date={entry.date}
    >
      <DayHeading date={entry.date} today={today} onOpen={() => openDay(entry.date)} />
      {missing ? (
        <p className="overlay-page__error">{dict.journal.error}</p>
      ) : content === null ? (
        <p className="workspace__panel-meta">{dict.journal.loading}</p>
      ) : (
        <div className="journal-day__body">
          <MarkdownPreview
            content={content}
            emptyLabel={dict.journal.emptyDay}
            sourcePath={toHostPath(entry.path, root)}
            links={links.links}
            properties={properties}
            tasks={previewTasks}
          />
        </div>
      )}
      {children}
    </article>
  );
}
