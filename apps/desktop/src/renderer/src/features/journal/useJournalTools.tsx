import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { setPlanning, type IsoDate, type PlanningKind } from '@doku/domain';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useTemplateLocale } from '../templates/useTemplateLocale.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { useVaultRevision } from '../vault/useVault.js';
import type { MonacoEditorHandle } from '../workspace/MonacoEditor.js';
import type { PreviewProperties, PreviewTasks } from '../workspace/MarkdownPreview.js';
import type { EditorTaskSource } from './monacoTasks.js';
import { AgendaView } from './AgendaView.js';
import { CalendarPanel } from './CalendarPanel.js';
import { DatePickerPopover } from './DatePickerPopover.js';
import { DueTasks } from './DueTasks.js';
import { JournalLinks } from './JournalLinks.js';
import { JournalView } from './JournalView.js';
import { useJournalData, useToday } from './useJournalData.js';
import { useTaskActions, type TaskActions } from './useTaskActions.js';

interface JournalToolsInput {
  /** Vault folder on disk; null without an open vault. */
  root: string | null;
  /** Changes when the index is ready or the vault changes (data is asked again). */
  indexKey: string;
  /** Vault path and text of the note in the editor. */
  notePath: string | null;
  content: string;
  applyContent: (next: string) => void;
  openAt: (path: string, line: number) => void;
  openHostFile: (hostPath: string) => void;
  openNote: (path: string) => void;
  createNote: (name: string) => Promise<void>;
  notify: (message: string | null) => void;
  editorRef: MutableRefObject<MonacoEditorHandle | null>;
  properties?: PreviewProperties;
  /** Called before a journal view opens (other views over the editor close). */
  onShowView: () => void;
  /** A daily note was created on disk (its host path, its day). */
  onJournalCreated?: (hostPath: string, date: string) => void;
}

type View = 'journal' | 'agenda' | null;

export interface JournalTools {
  /** Command handlers by registry id; empty when the feature is off. */
  handlers: Record<string, () => void>;
  /** The Journal or Agenda view, drawn over the editor. */
  overlay: ReactNode;
  calendarPane: ReactNode;
  /** Today / Journal / Agenda rows for the vault sidebar. */
  sidebar: ReactNode;
  editorTasks: EditorTaskSource | null;
  previewTasks: PreviewTasks | undefined;
  /** Tasks due by today under the preview of today's journal. */
  previewAfter: ReactNode;
  /** Opens the calendar for SCHEDULED/DEADLINE at the caret (`/` menu). */
  pickDate: ((kind: PlanningKind) => void) | undefined;
  /** The date picker pop-up, when open. */
  popover: ReactNode;
  /** Completing tasks from other views (query results); null when the feature is off. */
  taskActions: TaskActions | null;
  /** Opens the daily note of a date, created when missing. */
  openDay: (date: IsoDate) => void;
  /** Closes the Journal or Agenda view (another view opens). */
  closeView: () => void;
}

/**
 * Journal, tasks and agenda (PRD V2.7, V2.8.3) for the workspace: data,
 * views, commands and the calendar pane, behind the `journal` flag and an
 * open vault.
 */
export function useJournalTools(input: JournalToolsInput): JournalTools {
  const dict = useDict();
  const { language } = useI18n();
  const templateLocale = useTemplateLocale();
  const flag = useFeatureFlag('journal');
  const available = flag && input.root !== null;
  const data = useJournalData(available, input.indexKey);
  const revision = useVaultRevision(available);
  const today = useToday();
  const [view, setView] = useState<View>(null);
  const [picker, setPicker] = useState<{
    kind: PlanningKind;
    line: number;
    anchor: { left: number; top: number; bottom: number };
  } | null>(null);
  const inputRef = useRef(input);
  inputRef.current = input;

  useEffect(() => {
    if (!available) {
      setView(null);
      setPicker(null);
    }
  }, [available]);

  const actions = useTaskActions({
    root: input.root,
    activePath: input.notePath,
    activeContent: input.content,
    applyContent: input.applyContent,
    openAt: (path, line) => {
      setView(null);
      input.openAt(path, line);
    },
    notify: input.notify,
    workflow: data.config.taskWorkflow,
  });

  const openDay = useCallback(
    (date: IsoDate) => {
      window.doku.vault
        .openJournal({ date, locale: templateLocale })
        .then(({ path, created }) => {
          if (created) inputRef.current.onJournalCreated?.(path, date);
          setView(null);
          inputRef.current.openHostFile(path);
        })
        .catch(() => inputRef.current.notify(dict.journal.error));
    },
    [dict.journal.error, templateLocale],
  );

  const show = (next: View) => {
    if (next) input.onShowView();
    setView(next);
  };

  const pickDate = useCallback((kind: PlanningKind) => {
    const editor = inputRef.current.editorRef.current;
    const line = editor?.caretLine();
    const anchor = editor?.caretPoint();
    if (line === null || line === undefined || !anchor) return;
    setPicker({ kind, line, anchor });
  }, []);

  const writeDate = (date: IsoDate | null) => {
    if (!picker) return;
    const { text } = setPlanning(input.content, picker.line, picker.kind, date);
    if (text !== input.content) input.applyContent(text);
  };

  const editorTasks = useMemo(
    () => (available ? { workflow: data.config.taskWorkflow } : null),
    [available, data.config.taskWorkflow],
  );

  if (!available) {
    return {
      handlers: {},
      overlay: undefined,
      calendarPane: undefined,
      sidebar: undefined,
      editorTasks: null,
      previewTasks: undefined,
      previewAfter: undefined,
      pickDate: undefined,
      popover: undefined,
      taskActions: null,
      openDay,
      closeView: () => setView(null),
    };
  }

  const journalEntry = data.journals?.find((entry) => entry.path === input.notePath);
  const onToday = journalEntry?.date === today;
  const close = () => setView(null);

  return {
    handlers: {
      'vault.today': () => openDay(today),
      'vault.journal': () => show('journal'),
      'vault.agenda': () => show('agenda'),
      'insert.cycleTask': () => {
        input.editorRef.current?.cycleTask();
      },
    },
    overlay:
      view === 'journal' ? (
        <JournalView
          root={input.root!}
          journals={data.journals}
          tasks={data.tasks}
          failed={data.failed}
          today={today}
          revision={revision}
          actions={actions}
          openDay={openDay}
          openNote={(path) => {
            setView(null);
            input.openNote(path);
          }}
          createNote={input.createNote}
          notify={input.notify}
          properties={input.properties}
          onClose={close}
        />
      ) : view === 'agenda' ? (
        <AgendaView tasks={data.tasks} failed={data.failed} today={today} actions={actions} onClose={close} />
      ) : undefined,
    calendarPane: (
      <CalendarPanel
        today={today}
        journals={data.journals}
        tasks={data.tasks}
        actions={actions}
        openDay={openDay}
        openJournal={() => show('journal')}
        openAgenda={() => show('agenda')}
      />
    ),
    sidebar: (
      <JournalLinks onToday={() => openDay(today)} onJournal={() => show('journal')} onAgenda={() => show('agenda')} />
    ),
    editorTasks,
    previewTasks: input.notePath
      ? {
          today,
          language,
          labels: dict.tasks,
          toggle: (line, done) => {
            const lineText = input.content.split('\n')[line] ?? '';
            void actions.setDone(input.notePath!, line, lineText, done);
          },
        }
      : undefined,
    previewAfter:
      onToday && input.notePath ? (
        <DueTasks tasks={data.tasks ?? []} today={today} notePath={input.notePath} actions={actions} />
      ) : undefined,
    pickDate,
    popover: picker ? (
      <DatePickerPopover
        anchor={picker.anchor}
        title={picker.kind === 'DEADLINE' ? dict.tasks.deadline : dict.tasks.scheduled}
        today={today}
        onPick={writeDate}
        onRemove={() => writeDate(null)}
        onClose={() => {
          setPicker(null);
          input.editorRef.current?.focus();
        }}
      />
    ) : undefined,
    taskActions: actions,
    openDay,
    closeView: () => setView(null),
  };
}
