import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { vaultErrorCodeOf, type SavedView } from '@doku/application';
import { isQueryOnlyNote } from '@doku/domain';
import { ListRow } from '@doku/ui';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import type { TaskActions } from '../journal/useTaskActions.js';
import { weekStartOf } from '../journal/dateLabels.js';
import { useVaultRevision } from '../vault/useVault.js';
import type { PreviewQueries } from '../workspace/MarkdownPreview.js';
import type { QueryTokenMeta } from './markdownItQueries.js';
import { printableQueries } from './printQueries.js';
import { QueryBlock, type QueryHost } from './QueryBlock.js';
import { useQueryActions } from './useQueryActions.js';
import { trackWrite } from '../../leaving.js';

/** Folder of the vault that "Open as note" writes saved views into. */
const VIEWS_FOLDER = 'Views';
const MAX_NAME_TRIES = 50;

interface QueryToolsInput {
  root: string | null;
  /** Changes when the index is ready or the vault changes. */
  indexKey: string;
  notePath: string | null;
  content: string;
  applyContent: (next: string) => void;
  openAt: (path: string, line: number) => void;
  openNote: (path: string) => void;
  openHostFile: (hostPath: string) => void;
  openDay: (date: string) => void;
  notify: (message: string | null) => void;
  taskActions: TaskActions | null;
}

export interface QueryTools {
  /** Query blocks of the preview; undefined when the feature is off. */
  previewQueries: PreviewQueries | undefined;
  /** "Views" section of the vault sidebar. */
  sidebar: ReactNode;
  views: SavedView[];
  /** The note for a PDF: query blocks replaced by their results. */
  printable: ((markdown: string) => Promise<string>) | undefined;
}

/** The text of a note made of one query. */
function viewNote(meta: QueryTokenMeta, title: string): string {
  const query = meta.syntax === 'doku' ? `\`\`\`doku-query\n${meta.text.replace(/\n?$/, '\n')}\`\`\`` : `{{query ${meta.text}}}`;
  return `# ${title}\n\n${query}\n`;
}

/**
 * Queries and views (PRD V2.10) for the workspace: query blocks in the
 * preview, writes from their views, saved views in the sidebar and the
 * static form of queries for PDF exports; behind the `queries` flag and an
 * open vault.
 */
export function useQueryTools(input: QueryToolsInput): QueryTools {
  const copy = useDict().queries;
  const { language } = useI18n();
  const flag = useFeatureFlag('queries');
  const available = flag && input.root !== null;
  const revision = useVaultRevision(available);
  const [views, setViews] = useState<SavedView[]>([]);
  // The callbacks of the shell change on every render: read them when used, so the query host stays the same.
  const shell = useRef({ notify: input.notify, openHostFile: input.openHostFile });
  shell.current = { notify: input.notify, openHostFile: input.openHostFile };

  const actions = useQueryActions({
    root: input.root,
    activePath: input.notePath,
    activeContent: input.content,
    applyContent: input.applyContent,
    openAt: input.openAt,
    openNote: input.openNote,
    openDay: input.openDay,
    notify: input.notify,
    taskActions: input.taskActions,
  });

  useEffect(() => {
    if (!available) {
      setViews([]);
      return undefined;
    }
    let live = true;
    window.doku.index
      .views()
      .then((list) => {
        if (live) setViews(list);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [available, input.indexKey, revision]);

  const saveAsNote = useCallback(
    async (meta: QueryTokenMeta, title: string | null) => {
      const { notify, openHostFile } = shell.current;
      const base = (title ?? copy.untitled).replace(/[\\/:*?"<>|#^[\]]+/g, ' ').trim() || copy.untitled;
      try {
        await trackWrite(window.doku.vault.createEntry({ parent: '', name: VIEWS_FOLDER, kind: 'directory' })).catch((error: unknown) => {
          if (vaultErrorCodeOf(error) !== 'already-exists') throw error;
        });
        for (let attempt = 1; attempt <= MAX_NAME_TRIES; attempt += 1) {
          const name = attempt === 1 ? base : `${base} ${attempt}`;
          try {
            const created = await trackWrite(window.doku.vault.createEntry({
              parent: VIEWS_FOLDER,
              name,
              kind: 'markdown',
              content: viewNote(meta, name),
            }));
            openHostFile(created.path);
            notify(copy.savedAs.replace('{{title}}', name));
            return;
          } catch (error) {
            if (vaultErrorCodeOf(error) !== 'already-exists') throw error;
          }
        }
        notify(copy.failed);
      } catch {
        notify(copy.failed);
      }
    },
    [copy],
  );

  const savedView = useMemo(() => isQueryOnlyNote(input.content), [input.content]);
  const host = useMemo<QueryHost | null>(
    () =>
      available
        ? {
            root: input.root!,
            revision,
            actions,
            saveAsNote: savedView ? undefined : (meta, title) => void saveAsNote(meta, title),
          }
        : null,
    [actions, available, input.root, revision, saveAsNote, savedView],
  );
  const previewQueries = useMemo<PreviewQueries | undefined>(
    () => (host ? { render: (meta) => <QueryBlock meta={meta} host={host} /> } : undefined),
    [host],
  );

  const weekStart = weekStartOf(language);
  const printable = useMemo(
    () =>
      available
        ? (markdown: string) =>
            printableQueries(markdown, copy, (syntax, text) => window.doku.index.query({ syntax, text, weekStart }))
        : undefined,
    [available, copy, weekStart],
  );

  const sidebar = available ? (
    views.length === 0 ? (
      <p className="query-views__empty">{copy.noViews}</p>
    ) : (
      <ul className="query-views">
        {views.map((view) => (
          <li key={view.path}>
            <ListRow
              icon="funnel"
              label={view.title}
              current={view.path === input.notePath}
              onClick={() => input.openNote(view.path)}
            />
          </li>
        ))}
      </ul>
    )
  ) : undefined;

  return { previewQueries, sidebar, views, printable };
}
