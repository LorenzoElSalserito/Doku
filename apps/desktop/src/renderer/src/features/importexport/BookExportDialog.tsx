import { useEffect, useId, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import type { NoteSummary } from '@doku/application';
import { Button, Dialog, Icon, IconButton, Input, SegmentedControl, Switch, type SegmentedOption } from '@doku/ui';
import { noteTitleFromPath } from '@doku/domain';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { fill } from '../scripts/fill.js';

/** What the person chose: the chapters in order, and the title page. */
export interface BookSpec {
  title: string;
  subtitle: string;
  author: string;
  contents: boolean;
  tagIndex: boolean;
  paths: string[];
}

type Mode = 'pick' | 'folder' | 'query' | 'contents';

interface BookExportDialogProps {
  open: boolean;
  onClose: () => void;
  /** Every note of the vault; null while it loads. */
  notes: readonly NoteSummary[] | null;
  defaultTitle: string;
  /** Paths of the notes a `doku-query` finds, in its order, or the message of its error. */
  runQuery: (text: string) => Promise<string[] | { error: string }>;
  /** Paths of the notes a note links to, in the order of its links. */
  linksOf: (path: string) => Promise<string[]>;
  /** Prints the book; resolves with a message when it could not. */
  onPrepare: (spec: BookSpec) => Promise<string | null>;
}

const SHOWN = 60;
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Several notes into one PDF (PRD V2.18): which notes, in what order, under what title. */
export function BookExportDialog({ open, onClose, notes, defaultTitle, runQuery, linksOf, onPrepare }: BookExportDialogProps) {
  const copy = useDict().book;
  const { language } = useI18n();
  const count = (value: number) => new Intl.NumberFormat(language).format(value);
  const id = useId();
  const [mode, setMode] = useState<Mode>('pick');
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState('');
  const [query, setQuery] = useState('');
  const [paths, setPaths] = useState<string[]>([]);
  const [title, setTitle] = useState(defaultTitle);
  const [subtitle, setSubtitle] = useState('');
  const [author, setAuthor] = useState('');
  const [contents, setContents] = useState(true);
  const [tagIndex, setTagIndex] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'source' | 'prepare' | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const dragged = useRef<number | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode('pick');
    setSearch('');
    setFolder('');
    setQuery('');
    setPaths([]);
    setTitle(defaultTitle);
    setSubtitle('');
    setAuthor('');
    setContents(true);
    setTagIndex(true);
    setNotice(null);
    setError(null);
    setBusy(null);
  }, [open, defaultTitle]);

  const byPath = useMemo(() => new Map((notes ?? []).map((note) => [note.path, note])), [notes]);
  const sorted = useMemo(() => [...(notes ?? [])].sort((a, b) => collator.compare(a.path, b.path)), [notes]);
  const folders = useMemo(() => {
    const set = new Set<string>();
    for (const note of sorted) {
      const parts = note.path.split('/').slice(0, -1);
      parts.forEach((_, index) => set.add(parts.slice(0, index + 1).join('/')));
    }
    return [...set].sort(collator.compare);
  }, [sorted]);
  const matches = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return sorted.filter((note) => words.every((word) => `${note.title} ${note.path}`.toLowerCase().includes(word)));
  }, [search, sorted]);
  const inFolder = useMemo(
    () => (folder ? sorted.filter((note) => note.path.startsWith(`${folder}/`)) : sorted),
    [folder, sorted],
  );
  const chosen = new Set(paths);
  const titleOf = (path: string) => byPath.get(path)?.title ?? noteTitleFromPath(path);

  const add = (more: readonly string[]) => {
    setNotice(null);
    setPaths((current) => {
      const next = [...current];
      for (const path of more) if (byPath.has(path) && !next.includes(path)) next.push(path);
      return next;
    });
  };

  const fromSource = async (load: () => Promise<string[] | { error: string }>, empty: string) => {
    setBusy('source');
    setNotice(null);
    try {
      const found = await load();
      if (!Array.isArray(found)) setNotice(found.error);
      else if (found.length === 0) setNotice(empty);
      else add(found);
    } catch {
      setNotice(copy.errors.generic);
    } finally {
      setBusy(null);
    }
  };

  const move = (from: number, to: number, announce: boolean) => {
    if (to < 0 || to >= paths.length || from === to) return;
    const next = [...paths];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    setPaths(next);
    if (announce) {
      setAnnouncement(fill(copy.moved, { title: titleOf(item!), position: count(to + 1) }));
      // The moved row keeps the focus, so the arrows can go on.
      requestAnimationFrame(() => listRef.current?.querySelectorAll<HTMLElement>('[data-chapter]')[to]?.focus());
    }
  };

  const onRowKey = (event: KeyboardEvent<HTMLLIElement>, index: number) => {
    if (event.target !== event.currentTarget || !event.altKey) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      move(index, index + (event.key === 'ArrowUp' ? -1 : 1), true);
    }
  };

  const onDragOver = (event: DragEvent<HTMLLIElement>, index: number) => {
    if (dragged.current === null) return;
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    setDropAt(event.clientY > box.top + box.height / 2 ? index + 1 : index);
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    const from = dragged.current;
    dragged.current = null;
    if (from === null || dropAt === null) return setDropAt(null);
    move(from, dropAt > from ? dropAt - 1 : dropAt, false);
    setDropAt(null);
  };

  const prepare = async () => {
    setBusy('prepare');
    setError(null);
    const message = await onPrepare({ title: title.trim(), subtitle, author, contents, tagIndex, paths }).catch(
      () => copy.errors.generic,
    );
    setBusy(null);
    if (message) setError(message);
  };

  const modes: SegmentedOption<Mode>[] = (['pick', 'folder', 'query', 'contents'] as const).map((value) => ({
    value,
    label: copy.modes[value],
  }));
  const list = matches.slice(0, SHOWN);

  return (
    <Dialog
      open={open}
      onClose={busy === 'prepare' ? () => {} : onClose}
      title={copy.title}
      subtitle={copy.subtitle}
      className="doku-dialog--wide book-dialog"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy === 'prepare'}>
            {copy.cancel}
          </Button>
          <Button
            variant="primary"
            onClick={() => void prepare()}
            disabled={paths.length === 0 || !title.trim() || busy !== null}
            loading={busy === 'prepare'}
          >
            {busy === 'prepare' ? copy.preparing : copy.continue}
          </Button>
        </>
      }
    >
      <div className="book-dialog__layout">
        <section className="book-dialog__panel" aria-labelledby={`${id}-source`}>
          <h3 id={`${id}-source`} className="book-dialog__heading">
            {copy.sourceHeading}
          </h3>
          <SegmentedControl
            value={mode}
            options={modes}
            onChange={(value) => {
              setMode(value);
              setNotice(null);
            }}
            ariaLabel={copy.sourceHeading}
            fullWidth
            idPrefix={`${id}-mode`}
          />
          <p className="book-dialog__hint">{copy.modeHints[mode]}</p>

          {notes === null ? (
            <p className="book-dialog__hint" role="status">
              {copy.loading}
            </p>
          ) : mode === 'folder' ? (
            <div className="book-dialog__source">
              <label className="book-dialog__field">
                <span>{copy.folderLabel}</span>
                <select className="doku-input" value={folder} onChange={(event) => setFolder(event.target.value)}>
                  <option value="">{copy.vaultRoot}</option>
                  {folders.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <Button variant="secondary" onClick={() => add(inFolder.map((note) => note.path))} disabled={inFolder.length === 0}>
                {fill(copy.addFolder, { count: count(inFolder.length) })}
              </Button>
            </div>
          ) : mode === 'query' ? (
            <div className="book-dialog__source">
              <label className="book-dialog__field">
                <span>{copy.queryLabel}</span>
                <textarea
                  className="doku-input book-dialog__query"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={copy.queryPlaceholder}
                  rows={5}
                  spellCheck={false}
                />
              </label>
              <Button
                variant="secondary"
                onClick={() => void fromSource(() => runQuery(query), copy.queryEmpty)}
                disabled={!query.trim() || busy !== null}
                loading={busy === 'source'}
              >
                {copy.runQuery}
              </Button>
            </div>
          ) : (
            <div className="book-dialog__source">
              <label className="book-dialog__field">
                <span>{mode === 'contents' ? copy.contentsLabel : copy.searchLabel}</span>
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={copy.searchPlaceholder}
                />
              </label>
              {list.length === 0 ? (
                <p className="book-dialog__hint">{copy.noMatches}</p>
              ) : (
                <ul className="book-dialog__matches">
                  {list.map((note) => (
                    <li key={note.path} className="book-dialog__match">
                      <span className="book-dialog__note">
                        <span className="book-dialog__note-title">{note.title}</span>
                        <span className="book-dialog__note-path">{note.path}</span>
                      </span>
                      {mode === 'contents' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void fromSource(() => linksOf(note.path), copy.linksEmpty)}
                          disabled={busy !== null}
                          aria-label={fill(copy.useLinksNamed, { title: note.title })}
                        >
                          {copy.useLinks}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => add([note.path])}
                          disabled={chosen.has(note.path)}
                          aria-label={fill(copy.addNamed, { title: note.title })}
                        >
                          {chosen.has(note.path) ? copy.added : copy.add}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {matches.length > SHOWN ? (
                <p className="book-dialog__hint">{fill(copy.moreMatches, { count: count(matches.length - SHOWN) })}</p>
              ) : null}
            </div>
          )}
          {notice ? (
            <p className="book-dialog__notice" role="status">
              {notice}
            </p>
          ) : null}
        </section>

        <section className="book-dialog__panel" aria-labelledby={`${id}-book`}>
          <h3 id={`${id}-book`} className="book-dialog__heading">
            {copy.bookHeading}
          </h3>
          <div className="book-dialog__fields">
            <label className="book-dialog__field book-dialog__field--wide">
              <span>{copy.titleLabel}</span>
              <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required />
            </label>
            <label className="book-dialog__field">
              <span>
                {copy.subtitleLabel} <span className="book-dialog__optional">{copy.optional}</span>
              </span>
              <Input value={subtitle} onChange={(event) => setSubtitle(event.target.value)} maxLength={300} />
            </label>
            <label className="book-dialog__field">
              <span>
                {copy.authorLabel} <span className="book-dialog__optional">{copy.optional}</span>
              </span>
              <Input value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={300} />
            </label>
          </div>
          <div className="book-dialog__switches">
            <label className="book-dialog__switch">
              <Switch checked={contents} onChange={(event) => setContents(event.target.checked)} />
              <span>{copy.tocLabel}</span>
            </label>
            <label className="book-dialog__switch">
              <Switch checked={tagIndex} onChange={(event) => setTagIndex(event.target.checked)} />
              <span>{copy.tagIndexLabel}</span>
            </label>
          </div>

          <div className="book-dialog__chapters-head">
            <h4 id={`${id}-chapters`} className="book-dialog__subheading">
              {fill(copy.chapters, { count: count(paths.length) })}
            </h4>
            {paths.length > 0 ? (
              <Button size="sm" variant="ghost" onClick={() => setPaths([])}>
                {copy.clear}
              </Button>
            ) : null}
          </div>
          {paths.length === 0 ? (
            <p className="book-dialog__empty">{copy.empty}</p>
          ) : (
            <>
              <p className="book-dialog__hint" id={`${id}-reorder`}>
                {copy.reorderHint}
              </p>
              <ol
                ref={listRef}
                className="book-dialog__chapters"
                aria-labelledby={`${id}-chapters`}
                aria-describedby={`${id}-reorder`}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropAt(null);
                }}
              >
                {paths.map((path, index) => (
                  <li
                    key={path}
                    data-chapter
                    tabIndex={0}
                    draggable
                    className={[
                      'book-dialog__chapter',
                      dropAt === index ? 'book-dialog__chapter--drop-before' : '',
                      dropAt === index + 1 && index === paths.length - 1 ? 'book-dialog__chapter--drop-after' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onKeyDown={(event) => onRowKey(event, index)}
                    onDragStart={(event) => {
                      dragged.current = index;
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', path);
                    }}
                    onDragEnd={() => {
                      dragged.current = null;
                      setDropAt(null);
                    }}
                    onDragOver={(event) => onDragOver(event, index)}
                    onDrop={onDrop}
                  >
                    <span className="book-dialog__grip" aria-hidden="true">
                      <Icon name="grip-vertical" size={14} />
                    </span>
                    <span className="book-dialog__number" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span className="book-dialog__note">
                      <span className="book-dialog__note-title">{titleOf(path)}</span>
                      <span className="book-dialog__note-path">{path}</span>
                    </span>
                    <span className="book-dialog__row-actions">
                      <IconButton
                        size="sm"
                        label={fill(copy.moveUp, { title: titleOf(path) })}
                        onClick={() => move(index, index - 1, true)}
                        disabled={index === 0}
                      >
                        <Icon name="arrow-up" size={14} />
                      </IconButton>
                      <IconButton
                        size="sm"
                        label={fill(copy.moveDown, { title: titleOf(path) })}
                        onClick={() => move(index, index + 1, true)}
                        disabled={index === paths.length - 1}
                      >
                        <Icon name="arrow-down" size={14} />
                      </IconButton>
                      <IconButton
                        size="sm"
                        label={fill(copy.remove, { title: titleOf(path) })}
                        onClick={() => setPaths((current) => current.filter((item) => item !== path))}
                      >
                        <Icon name="x-lg" size={14} />
                      </IconButton>
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
          <p className="sr-only" aria-live="polite">
            {announcement}
          </p>
        </section>
      </div>
      {error ? (
        <p className="book-dialog__error" role="alert">
          <Icon name="exclamation-circle" size={16} />
          <span>{error}</span>
        </p>
      ) : null}
    </Dialog>
  );
}
