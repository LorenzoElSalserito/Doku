/**
 * One surface to find and do everything (PRD V2.9; PLAN K3.3): commands
 * (Ctrl/Cmd+K), notes by title or alias (Ctrl/Cmd+O) and full-text search of
 * the vault with operators (Ctrl/Cmd+Shift+F), plus replace (Ctrl/Cmd+Shift+H).
 *
 * Owns: the dialog, the three tabs, the query of each tab, keyboard
 * navigation, loading notes and results, the replace preview.
 * Does not: run commands or open files itself; the workspace passes handlers.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  commandShortcut,
  matchesShortcut,
  type NoteSearchResult,
  type NoteSummary,
  type ReplacePlan,
  vaultErrorCodeOf,
} from '@doku/application';
import { Button, Icon, Input, Kbd, formatShortcut, isMac, type ConfirmOptions } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import type { RunnableCommand } from '../../commands/registry.js';
import { PaletteList } from './PaletteList.js';
import { ReplacePanel } from './ReplacePanel.js';
import {
  commandRows,
  isSelectable,
  noteRows,
  resultRows,
  type PaletteMode,
  type PaletteRow,
} from './paletteRows.js';
import { trackWrite } from '../../leaving.js';

export type { PaletteMode } from './paletteRows.js';

const MODES: readonly { mode: PaletteMode; shortcut: string }[] = [
  { mode: 'commands', shortcut: commandShortcut('search.commands')! },
  { mode: 'notes', shortcut: commandShortcut('search.notes')! },
  { mode: 'search', shortcut: commandShortcut('search.text')! },
];
const REPLACE_SHORTCUT = commandShortcut('search.replace')!;
const RECENT_KEY = 'doku.palette.recent-commands';
const MAX_RECENT = 5;
const SEARCH_DELAY_MS = 120;
const PLAN_DELAY_MS = 250;
const PAGE = 8;

function readRecent(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export interface CommandPaletteProps {
  mode: PaletteMode;
  replace: boolean;
  commands: readonly RunnableCommand[];
  vaultOpen: boolean;
  indexing: boolean;
  onModeChange: (mode: PaletteMode) => void;
  onReplaceChange: (replace: boolean) => void;
  onClose: () => void;
  onOpenVault: () => void;
  onOpenNote: (path: string, line?: number) => void;
  /** Absent when notes cannot be created here (links off): no create row. */
  onCreateNote?: (name: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  describeError: (error: unknown) => string;
}

export function CommandPalette({
  mode,
  replace,
  commands,
  vaultOpen,
  indexing,
  onModeChange,
  onReplaceChange,
  onClose,
  onOpenVault,
  onOpenNote,
  onCreateNote,
  confirm,
  describeError,
}: CommandPaletteProps) {
  const copy = useDict().palette;
  const baseId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [queries, setQueries] = useState<Record<PaletteMode, string>>({
    commands: '',
    notes: '',
    search: '',
  });
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recent, setRecent] = useState<string[]>(readRecent);
  // Null until the list arrives: an empty list would say that no note exists. `complete` when the index had them all.
  const [notes, setNotes] = useState<{ list: NoteSummary[]; complete: boolean } | null>(null);
  // Enter pressed before the list: it opens the note once the list is there.
  const [enterWaits, setEnterWaits] = useState(false);
  const [results, setResults] = useState<NoteSearchResult[] | null>(null);
  const [replacement, setReplacement] = useState('');
  const [plan, setPlan] = useState<ReplacePlan | null>(null);
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());
  const [status, setStatus] = useState('');
  // A new callback each render must not start a search again.
  const describeRef = useRef(describeError);
  describeRef.current = describeError;
  const [refresh, setRefresh] = useState(0);
  const query = queries[mode];
  const replacing = mode === 'search' && replace && vaultOpen;

  // Opens as a modal dialog; Escape and a click outside close it.
  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!node.open) node.showModal();
    const handleCancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    node.addEventListener('cancel', handleCancel);
    return () => {
      node.removeEventListener('cancel', handleCancel);
      if (node.open) node.close();
      if (opener?.isConnected) window.requestAnimationFrame(() => opener.focus());
    };
  }, [onClose]);

  // Each mode change puts the caret back in the query.
  useEffect(() => {
    inputRef.current?.focus();
    setStatus('');
  }, [mode]);

  useEffect(() => {
    if (mode !== 'notes' || !vaultOpen) return;
    let alive = true;
    void window.doku.index
      .listNotes({ limit: 10_000 })
      .then((list) => {
        if (!alive) return;
        setNotes({ list, complete: !indexing });
        setStatus('');
      })
      .catch((error: unknown) => {
        if (alive) setStatus(describeRef.current(error));
      });
    return () => {
      alive = false;
    };
  }, [mode, vaultOpen, indexing]);

  useEffect(() => {
    if (mode !== 'search' || !vaultOpen || replacing || !query.trim()) {
      setResults(null);
      if (mode === 'search' && !query.trim()) setStatus('');
      return;
    }
    let alive = true;
    const timer = window.setTimeout(() => {
      void window.doku.index
        .search({ query, limit: 50 })
        .then((list) => {
          if (!alive) return;
          setResults(list);
          setStatus('');
        })
        .catch((error: unknown) => {
          if (!alive) return;
          setResults(null);
          setStatus(describeRef.current(error));
        });
    }, SEARCH_DELAY_MS);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [mode, query, vaultOpen, replacing, indexing, refresh]);

  useEffect(() => {
    if (!replacing || !query.trim()) {
      setPlan(null);
      return;
    }
    let alive = true;
    const timer = window.setTimeout(() => {
      void window.doku.vault
        .planReplace({ query, replacement })
        .then((next) => {
          if (!alive) return;
          setPlan(next);
          setStatus('');
        })
        .catch((error: unknown) => {
          if (!alive) return;
          setPlan(null);
          setStatus(vaultErrorCodeOf(error) === 'invalid-request' ? copy.replace.nothing : describeRef.current(error));
        });
    }, PLAN_DELAY_MS);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [replacing, query, replacement, refresh, copy.replace.nothing]);

  // Commands are rebuilt on every workspace render (their handlers close over
  // its state), so their rows are kept apart from the costlier note rows.
  // A note missing from an incomplete list may well exist.
  const canCreate = Boolean(onCreateNote) && Boolean(notes?.complete);
  const commandList = useMemo(
    () => (mode === 'commands' ? commandRows(commands, query, recent, copy.recent) : null),
    [mode, commands, query, recent, copy.recent],
  );
  const vaultRows = useMemo<PaletteRow[]>(() => {
    if (mode === 'commands' || !vaultOpen) return [];
    if (mode === 'notes') return notes ? noteRows(notes.list, query, canCreate) : [];
    return results ? resultRows(results) : [];
  }, [mode, vaultOpen, notes, query, canCreate, results]);
  const rows = commandList ?? vaultRows;
  // Identity of the list: new rows, not a new render of the same rows.
  const rowsKey = rows.map((row) => row.key).join('\n');

  // The first selectable row is active whenever the list changes, in the same
  // render: an Enter right after typing must not meet the index of the old list.
  const [activeFor, setActiveFor] = useState<string | null>(null);
  if (activeFor !== rowsKey) {
    setActiveFor(rowsKey);
    setActiveIndex(rows.findIndex(isSelectable));
  }

  /** Moves the active row by `step`, skipping headers, stopping at the ends. */
  const move = (step: number) => {
    const target = Math.min(rows.length - 1, Math.max(0, activeIndex + step));
    const direction = Math.sign(step);
    for (const dir of [direction, -direction]) {
      for (let index = target; index >= 0 && index < rows.length; index += dir) {
        if (isSelectable(rows[index]!)) {
          setActiveIndex(index);
          return;
        }
      }
    }
  };

  const choose = useCallback(
    (index: number) => {
      const row = rows[index];
      if (!row) return;
      switch (row.kind) {
        case 'command': {
          const next = [row.command.id, ...recent.filter((id) => id !== row.command.id)].slice(
            0,
            MAX_RECENT,
          );
          setRecent(next);
          window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
          onClose();
          // After the palette has closed and handed focus back.
          window.requestAnimationFrame(() => window.requestAnimationFrame(() => row.command.run()));
          return;
        }
        case 'note':
          onClose();
          onOpenNote(row.note.path);
          return;
        case 'create':
          onClose();
          onCreateNote?.(row.name);
          return;
        case 'result':
          onClose();
          onOpenNote(row.result.path, row.result.matches[0]?.line);
          return;
        case 'match':
          onClose();
          onOpenNote(row.path, row.match.line);
          return;
        default:
          return;
      }
    },
    [rows, recent, onClose, onOpenNote, onCreateNote],
  );

  useEffect(() => {
    if (!enterWaits || notes === null) return;
    setEnterWaits(false);
    const row = rows[activeIndex];
    if (mode !== 'notes' || row?.kind !== 'note') return;
    // From an incomplete list the best match may be another note: only the one with that name opens.
    const name = query.trim().toLowerCase();
    const named = [row.note.title, ...row.note.aliases].some((label) => label.toLowerCase() === name);
    if (notes.complete || named) choose(activeIndex);
  }, [enterWaits, notes, mode, query, rows, activeIndex, choose]);

  const switchMode = (step: number) => {
    const index = MODES.findIndex((item) => item.mode === mode);
    onModeChange(MODES[(index + step + MODES.length) % MODES.length]!.mode);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'PageDown' || event.key === 'PageUp') {
      event.preventDefault();
      move(event.key === 'PageDown' ? PAGE : -PAGE);
    } else if (event.key === 'Enter' && !replacing) {
      event.preventDefault();
      if (mode === 'notes' && vaultOpen && notes === null && query.trim()) setEnterWaits(true);
      else choose(activeIndex);
    } else if (
      event.key === 'Tab' &&
      !replacing &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault();
      switchMode(event.shiftKey ? -1 : 1);
    }
  };

  // The shortcut of a tab, pressed inside the palette, switches to that tab.
  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    const mac = isMac();
    const target = MODES.find((item) => matchesShortcut(event, item.shortcut, mac));
    if (target) {
      event.preventDefault();
      onModeChange(target.mode);
      if (target.mode === 'search') onReplaceChange(false);
    } else if (matchesShortcut(event, REPLACE_SHORTCUT, mac)) {
      event.preventDefault();
      onModeChange('search');
      onReplaceChange(true);
    }
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next =
      event.key === 'ArrowRight'
        ? index + 1
        : event.key === 'ArrowLeft'
          ? index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? MODES.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    const target = (next + MODES.length) % MODES.length;
    tabRefs.current[target]?.focus();
    onModeChange(MODES[target]!.mode);
  };

  const keptFiles = plan ? plan.files.filter((file) => !excluded.has(file.path)) : [];
  const keptCount = keptFiles.reduce((sum, file) => sum + file.count, 0);

  const applyReplace = async () => {
    if (keptFiles.length === 0) return;
    const ok = await confirm({
      title: copy.replace.confirmTitle,
      message: copy.replace.confirmBody
        .replace('{{count}}', String(keptCount))
        .replace('{{files}}', String(keptFiles.length))
        .replace('{{text}}', replacement),
      confirmLabel: copy.replace.confirm,
      cancelLabel: copy.replace.cancel,
    });
    if (!ok) return;
    try {
      const result = await trackWrite(window.doku.vault.replace({
        query,
        replacement,
        paths: keptFiles.map((file) => file.path),
      }));
      setStatus(
        copy.replace.done
          .replace('{{count}}', String(result.count))
          .replace('{{files}}', String(result.updated.length)),
      );
      setExcluded(new Set());
      setRefresh((value) => value + 1);
    } catch (error) {
      setStatus(copy.replace.failed.replace('{{error}}', describeError(error)));
    }
  };

  const listId = `${baseId}-list`;
  const optionId = (index: number) => `${baseId}-option-${index}`;
  const activeRow = rows[activeIndex];
  const noteCount = rows.filter((row) => row.kind === 'note').length;
  const resultCount = results?.length ?? 0;
  const lineCount = results?.reduce((sum, result) => sum + result.matchCount, 0) ?? 0;

  let summary = '';
  if (mode === 'notes' && vaultOpen && notes && query.trim())
    summary = copy.notesCount.replace('{{count}}', String(noteCount));
  if (mode === 'search' && vaultOpen && results && !replacing) {
    summary = copy.resultsCount
      .replace('{{count}}', String(resultCount))
      .replace('{{lines}}', String(lineCount));
  }

  let empty: ReactNode = null;
  if (mode !== 'commands' && !vaultOpen) {
    empty = (
      <div className="palette__empty palette__empty--vault">
        <p>{copy.noVault}</p>
        <Button
          variant="primary"
          onClick={() => {
            onClose();
            onOpenVault();
          }}
        >
          {copy.openVault}
        </Button>
      </div>
    );
  } else if (mode === 'search' && !query.trim()) {
    empty = (
      <div className="palette__operators">
        <h3 className="palette__operators-title">{copy.operatorsTitle}</h3>
        <ul>
          {copy.operators.map((operator) => (
            <li key={operator.syntax}>
              <button
                type="button"
                className="palette__operator"
                onClick={() => {
                  setQueries((current) => ({
                    ...current,
                    search: `${current.search}${current.search && !current.search.endsWith(' ') ? ' ' : ''}${operator.syntax}`,
                  }));
                  inputRef.current?.focus();
                }}
              >
                <code>{operator.syntax}</code>
                <span>{operator.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  } else if (indexing && mode !== 'commands' && rows.length === 0) {
    empty = <p className="palette__empty">{copy.indexing}</p>;
  } else if (rows.length === 0 && !replacing && !status && (mode !== 'search' || results !== null) && (mode !== 'notes' || notes !== null)) {
    empty = <p className="palette__empty">{copy.noResults}</p>;
  }

  return (
    <dialog
      ref={dialogRef}
      className="palette"
      aria-label={copy.title}
      onKeyDown={handleDialogKeyDown}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="palette__card">
        <div role="tablist" aria-label={copy.title} className="palette__tabs">
          {MODES.map((item, index) => (
            <button
              key={item.mode}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.mode}`}
              aria-selected={item.mode === mode}
              aria-controls={`${baseId}-panel`}
              tabIndex={item.mode === mode ? 0 : -1}
              className={item.mode === mode ? 'palette__tab palette__tab--active' : 'palette__tab'}
              onClick={() => onModeChange(item.mode)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              <span>{copy.modes[item.mode]}</span>
              <Kbd>{formatShortcut(item.shortcut)}</Kbd>
            </button>
          ))}
          {mode === 'search' && vaultOpen ? (
            <button
              type="button"
              className={
                replace
                  ? 'palette__replace-toggle palette__replace-toggle--on'
                  : 'palette__replace-toggle'
              }
              aria-pressed={replace}
              onClick={() => onReplaceChange(!replace)}
            >
              <Icon name="arrow-repeat" size={14} />
              <span>{copy.replace.toggle}</span>
            </button>
          ) : null}
        </div>

        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${mode}`}
          className="palette__panel"
        >
          <div className="palette__field">
            <Icon
              name={mode === 'commands' ? 'command' : 'search'}
              size={16}
              className="palette__field-icon"
            />
            <Input
              ref={inputRef}
              role="combobox"
              aria-expanded={rows.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                activeRow && isSelectable(activeRow) ? optionId(activeIndex) : undefined
              }
              aria-label={copy.placeholders[mode]}
              placeholder={copy.placeholders[mode]}
              value={query}
              spellCheck={false}
              onChange={(event) => {
                setEnterWaits(false);
                setQueries((current) => ({ ...current, [mode]: event.target.value }));
              }}
              onKeyDown={handleInputKeyDown}
            />
          </div>

          {replacing ? (
            <div className="palette__field palette__field--replace">
              <Icon name="arrow-return-left" size={16} className="palette__field-icon" />
              <Input
                aria-label={copy.replace.label}
                placeholder={copy.replace.placeholder}
                value={replacement}
                spellCheck={false}
                onChange={(event) => setReplacement(event.target.value)}
              />
              <Button
                variant="primary"
                disabled={keptFiles.length === 0}
                onClick={() => void applyReplace()}
              >
                {copy.replace.apply.replace('{{count}}', String(keptCount))}
              </Button>
            </div>
          ) : null}

          <p className="palette__summary" role="status" aria-live="polite">
            {status || summary}
          </p>

          <div className="palette__body">
            {replacing ? (
              <ReplacePanel
                plan={plan}
                waiting={indexing && query.trim() !== ''}
                excluded={excluded}
                copy={copy}
                onToggle={(path) =>
                  setExcluded((current) => {
                    const next = new Set(current);
                    if (next.has(path)) next.delete(path);
                    else next.add(path);
                    return next;
                  })
                }
              />
            ) : (
              <>
                {empty}
                {rows.length > 0 ? (
                  <PaletteList
                    id={listId}
                    label={copy.modes[mode]}
                    rows={rows}
                    rowsKey={rowsKey}
                    activeIndex={activeIndex}
                    optionId={optionId}
                    copy={copy}
                    onHover={setActiveIndex}
                    onChoose={choose}
                  />
                ) : null}
              </>
            )}
          </div>
        </div>

        <p className="palette__hint" aria-hidden="true">
          {copy.keyboardHint}
        </p>
      </div>
    </dialog>
  );
}
