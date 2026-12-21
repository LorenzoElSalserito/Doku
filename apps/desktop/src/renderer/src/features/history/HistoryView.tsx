import { useEffect, useId, useMemo, useState } from 'react';
import { diffTexts } from '@doku/domain';
import type { HistoryListResponse, HistoryVersionRef } from '@doku/schemas';
import { Button, Icon, IconButton, useConfirm } from '@doku/ui';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useOverlayView } from '../journal/useOverlayView.js';
import { DiffView } from './DiffView.js';

export interface HistoryApi {
  list: () => Promise<HistoryListResponse>;
  read: (ref: HistoryVersionRef) => Promise<string>;
  /** The note as it is on disk now. */
  current: () => Promise<string>;
  /** Writes a version back; throws with a message the user can read when the note cannot change now. */
  restore: (ref: HistoryVersionRef) => Promise<void>;
  /** Saves the version of `time` as a new note beside it and opens it; returns its name. */
  openAsNote: (ref: HistoryVersionRef, time: number) => Promise<string>;
}

export interface HistoryViewProps {
  path: string;
  title: string;
  api: HistoryApi;
  /** Changes when the vault does (the list and the current text follow). */
  revision: number;
  notify: (message: string | null) => void;
  onClose: () => void;
  /** This computer allows the automatic Git commit the vault config asks for. */
  autoCommit: boolean;
  onAutoCommitChange: (allowed: boolean) => void;
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => String(values[key] ?? match));

type Entry = { ref: HistoryVersionRef; time: number; label: string; meta: string; aria: string };

/** The versions of a note and what changed since each one (PRD V2.16), over the editor. */
export function HistoryView({ path, title, api, revision, notify, onClose, autoCommit, onAutoCommitChange }: HistoryViewProps) {
  const copy = useDict().history;
  const { language } = useI18n();
  const headingId = useId();
  const { viewRef, headingRef } = useOverlayView(onClose);
  const [confirm, confirmDialog] = useConfirm();
  const [list, setList] = useState<HistoryListResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<HistoryVersionRef | null>(null);
  const [texts, setTexts] = useState<{ ref: HistoryVersionRef; old: string; now: string } | null>(null);
  const [busy, setBusy] = useState(false);
  /** The version whose text could not be read (the others stay usable). */
  const [unreadable, setUnreadable] = useState<HistoryVersionRef | null>(null);

  const when = useMemo(() => new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }), [language]);
  // With seconds, for versions of the same minute.
  const precise = useMemo(() => new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'medium' }), [language]);
  const bytes = useMemo(() => new Intl.NumberFormat(language, { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 1 }), [language]);

  const entries = useMemo(() => {
    if (!list) return { versions: [] as Entry[], commits: [] as Entry[], all: [] as Entry[] };
    const minutes = list.versions.map((version) => when.format(version.time));
    const versions = list.versions.map((version, index): Entry => {
      const time = minutes.indexOf(minutes[index]!) === minutes.lastIndexOf(minutes[index]!) ? minutes[index]! : precise.format(version.time);
      const size = bytes.format(Math.max(0.1, version.size / 1024));
      return { ref: { source: 'snapshot', id: version.id }, time: version.time, label: time, meta: size, aria: fill(copy.versionAria, { time, size }) };
    });
    const commits = list.commits.map((commit): Entry => {
      const time = when.format(commit.time);
      return {
        ref: { source: 'git', id: commit.hash },
        time: commit.time,
        label: commit.subject || commit.hash.slice(0, 8),
        meta: `${commit.author} · ${time}`,
        aria: fill(copy.commitAria, { time, author: commit.author, subject: commit.subject }),
      };
    });
    return { versions, commits, all: [...versions, ...commits] };
  }, [bytes, copy.commitAria, copy.versionAria, list, precise, when]);

  useEffect(() => {
    let cancelled = false;
    api
      .list()
      .then((next) => {
        if (!cancelled) setList(next);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [api, revision]);

  // First choice: the newest version that differs from the note now.
  useEffect(() => {
    if (!list || selected) return;
    let cancelled = false;
    void (async () => {
      const now = await api.current().catch(() => null);
      const candidates = entries.all.slice(0, 4);
      for (const entry of candidates) {
        const old = await api.read(entry.ref).catch(() => null);
        if (cancelled) return;
        if (old !== null && old !== now) {
          setSelected(entry.ref);
          return;
        }
      }
      if (!cancelled && candidates[0]) setSelected(candidates[0].ref);
    })();
    return () => {
      cancelled = true;
    };
  }, [api, entries, list, selected]);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setUnreadable(null);
    Promise.all([api.read(selected), api.current()])
      .then(([old, now]) => {
        if (!cancelled) setTexts({ ref: selected, old, now });
      })
      .catch(() => {
        if (!cancelled) setUnreadable(selected);
      });
    return () => {
      cancelled = true;
    };
  }, [api, selected, revision]);

  const diff = useMemo(() => (texts ? diffTexts(texts.old, texts.now) : null), [texts]);
  const isSelected = (ref: HistoryVersionRef) => selected?.source === ref.source && selected.id === ref.id;
  const chosen = entries.all.find((entry) => isSelected(entry.ref)) ?? null;
  // The diff on screen belongs to the selected version, not one still loading.
  const showDiff = diff !== null && texts !== null && isSelected(texts.ref) && !(unreadable && isSelected(unreadable));

  const restore = async () => {
    if (!chosen || busy) return;
    const time = when.format(chosen.time);
    const ok = await confirm({
      title: fill(copy.restoreTitle, { time }),
      message: copy.restoreMessage,
      confirmLabel: copy.restoreConfirm,
      cancelLabel: copy.cancel,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await api.restore(chosen.ref);
      notify(fill(copy.restored, { time }));
      setSelected(null);
      setTexts(null);
    } catch (error) {
      notify(error instanceof Error && error.name === 'HistoryNoteUnsavedError' ? error.message : copy.failedRestore);
    } finally {
      setBusy(false);
    }
  };

  const openAsNote = async () => {
    if (!chosen || busy) return;
    setBusy(true);
    try {
      const name = await api.openAsNote(chosen.ref, chosen.time);
      notify(fill(copy.openedAsNote, { name }));
    } catch {
      notify(copy.failedOpen);
    } finally {
      setBusy(false);
    }
  };

  const item = (entry: Entry) => (
    <li key={`${entry.ref.source}:${entry.ref.id}`}>
      <button
        type="button"
        className="history-view__version"
        aria-pressed={isSelected(entry.ref)}
        aria-label={entry.aria}
        onClick={() => setSelected(entry.ref)}
      >
        <span className="history-view__version-label">{entry.label}</span>
        <span className="history-view__version-meta">{entry.meta}</span>
      </button>
    </li>
  );

  const empty = list !== null && entries.all.length === 0;

  return (
    <section className="overlay-page history-view" aria-labelledby={headingId} data-testid="history-view" ref={viewRef}>
      <header className="overlay-page__header">
        <div className="overlay-page__title-row">
          <span className="overlay-page__icon" aria-hidden="true">
            <Icon name="clock-history" size={20} />
          </span>
          <h2 id={headingId} ref={headingRef} className="overlay-page__title history-view__title" tabIndex={-1} title={path}>
            {fill(copy.heading, { title })}
          </h2>
          <IconButton label={copy.close} onClick={onClose}>
            <Icon name="x-lg" size={16} />
          </IconButton>
        </div>
      </header>

      {failed ? (
        <p className="history-view__state history-view__state--error" role="alert">
          <Icon name="exclamation-triangle" size={16} />
          {copy.failed}
        </p>
      ) : list === null ? (
        <p className="history-view__state" role="status">
          {copy.loading}
        </p>
      ) : empty ? (
        <p className="history-view__state">{copy.noVersions}</p>
      ) : (
        <div className="history-view__body">
          <nav className="history-view__list" aria-label={copy.versions}>
            <h3 className="history-view__list-title">{copy.versions}</h3>
            {entries.versions.length > 0 ? <ul>{entries.versions.map(item)}</ul> : <p className="history-view__list-empty">{copy.noVersions}</p>}
            {list.git ? (
              <>
                <h3 className="history-view__list-title">
                  <Icon name="git" size={12} />
                  {copy.commits}
                </h3>
                <ul>{entries.commits.map(item)}</ul>
                {list.autoCommitMinutes > 0 && list.autoCommitBlocked ? (
                  <div className="history-view__auto-commit">
                    <p>{fill(copy.autoCommitBlocked, { minutes: list.autoCommitMinutes })}</p>
                    {/* Allowed before the filters appeared: the yes can still be taken back. */}
                    {autoCommit ? (
                      <Button size="sm" variant="secondary" onClick={() => onAutoCommitChange(false)}>
                        {copy.autoCommitStop}
                      </Button>
                    ) : null}
                  </div>
                ) : list.autoCommitMinutes > 0 ? (
                  <div className="history-view__auto-commit">
                    <p>{fill(autoCommit ? copy.autoCommitOn : copy.autoCommitAsk, { minutes: list.autoCommitMinutes })}</p>
                    <Button size="sm" variant="secondary" onClick={() => onAutoCommitChange(!autoCommit)}>
                      {autoCommit ? copy.autoCommitStop : copy.autoCommitAllow}
                    </Button>
                  </div>
                ) : null}
              </>
            ) : null}
          </nav>
          <div className="history-view__compare">
            <div className="history-view__toolbar">
              <span className="history-view__summary" role="status">
                {showDiff
                  ? texts.old === texts.now
                    ? copy.same
                    : fill(copy.summary, { removed: diff.removed, added: diff.added })
                  : ''}
              </span>
              <Button size="sm" variant="secondary" disabled={!showDiff || busy} onClick={() => void openAsNote()}>
                <Icon name="file-earmark-plus" size={14} />
                {copy.openAsNote}
              </Button>
              <Button size="sm" variant="primary" disabled={!showDiff || busy || texts.old === texts.now} onClick={() => void restore()}>
                <Icon name="arrow-counterclockwise" size={14} />
                {copy.restore}
              </Button>
            </div>
            {unreadable && isSelected(unreadable) ? (
              <p className="history-view__state history-view__state--error" role="alert">
                <Icon name="exclamation-triangle" size={16} />
                {copy.failedVersion}
              </p>
            ) : showDiff ? (
              <DiffView
                key={`${texts.ref.source}:${texts.ref.id}`}
                diff={diff}
                leftLabel={copy.left}
                rightLabel={copy.right}
                unchangedLabel={copy.unchanged}
                moreLabel={copy.more}
              />
            ) : (
              <p className="history-view__state" role="status">
                {copy.loading}
              </p>
            )}
          </div>
        </div>
      )}
      {confirmDialog}
    </section>
  );
}
