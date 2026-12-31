import { memo, useId, useState, type ReactNode } from 'react';
import type { QueryErrorInfo, QueryShape } from '@doku/application';
import { Icon, IconButton, type BootstrapIconName } from '@doku/ui';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useEmptyText } from '../vault/indexReady.js';
import { weekStartOf } from '../journal/dateLabels.js';
import type { QueryTokenMeta } from './markdownItQueries.js';
import { countLabel, errorMessage } from './printQueries.js';
import type { QueryActions } from './useQueryActions.js';
import { useQueryResult } from './useQueryResult.js';
import { QueryCalendarView } from './views/QueryCalendarView.js';
import { QueryGalleryView } from './views/QueryGalleryView.js';
import { QueryKanbanView } from './views/QueryKanbanView.js';
import { QueryListView } from './views/QueryListView.js';
import { QueryTableView } from './views/QueryTableView.js';

/** What the workspace gives every query block of the preview. */
export interface QueryHost {
  root: string;
  revision: number;
  actions: QueryActions;
  /** Writes the query as a note of its own and opens it; absent in a note that already is one. */
  saveAsNote?: (meta: QueryTokenMeta, title: string | null) => void;
}

const VIEW_ICONS: Record<QueryShape['view'], BootstrapIconName> = {
  list: 'list-ul',
  table: 'table',
  kanban: 'kanban',
  calendar: 'calendar3',
  gallery: 'grid',
};

/**
 * A query of the note drawn in the preview (PRD V2.10): its title and
 * count, then the results as a list, table, kanban, calendar or gallery.
 * Errors point at the line and column of the note. The note is parsed again
 * on every keystroke, so the block compares the query, not the token object.
 */
export const QueryBlock = memo(QueryBlockBody, (before, after) => before.host === after.host && sameQuery(before.meta, after.meta));

const sameQuery = (a: QueryTokenMeta, b: QueryTokenMeta) =>
  a.syntax === b.syntax && a.text === b.text && a.line === b.line && a.column === b.column;

function QueryBlockBody({ meta, host }: { meta: QueryTokenMeta; host: QueryHost }) {
  if (meta.syntax === 'advanced') return <AdvancedQuery text={meta.text} />;
  return <RunQuery meta={meta} syntax={meta.syntax} host={host} />;
}

function AdvancedQuery({ text }: { text: string }) {
  const copy = useDict().queries;
  return (
    <section className="query-block query-block--notice">
      <p className="query-block__notice">
        <Icon name="info-circle" size={14} />
        <span>{copy.advanced}</span>
      </p>
      <pre className="query-block__source">
        <code>{text}</code>
      </pre>
    </section>
  );
}

function RunQuery({ meta, syntax, host }: { meta: QueryTokenMeta; syntax: 'simple' | 'doku'; host: QueryHost }) {
  const copy = useDict().queries;
  const emptyText = useEmptyText();
  const { language } = useI18n();
  const state = useQueryResult(syntax, meta.text, weekStartOf(language), host.revision);
  const [compact, setCompact] = useState(false);
  const titleId = useId();
  const response = state.response;
  const shape = response?.ok ? response.query : null;

  let body: ReactNode;
  if (state.status === 'failed') body = <p className="query-block__status">{copy.failed}</p>;
  else if (!response) body = <p className="query-block__status">{copy.loading}</p>;
  else if (!response.ok) body = <QueryErrorPanel error={response.error} meta={meta} />;
  else if (response.rows.length === 0) body = <p className="query-block__status">{emptyText(copy.empty)}</p>;
  else {
    const props = { rows: response.rows, shape: response.query, actions: host.actions, root: host.root };
    switch (response.query.view) {
      case 'table':
        body = <QueryTableView {...props} compact={compact} labelledBy={titleId} />;
        break;
      case 'kanban':
        body = <QueryKanbanView {...props} />;
        break;
      case 'calendar':
        body = <QueryCalendarView {...props} />;
        break;
      case 'gallery':
        body = <QueryGalleryView {...props} />;
        break;
      default:
        body = <QueryListView {...props} />;
    }
  }

  const count = response?.ok && response.rows.length > 0 ? countLabel(copy, response.rows.length, response.total) : null;

  return (
    <section
      className="query-block"
      aria-labelledby={titleId}
      aria-busy={state.status === 'loading'}
      data-view={shape?.view ?? 'list'}
    >
      <header className="query-block__head">
        <Icon name={VIEW_ICONS[shape?.view ?? 'list']} size={14} className="query-block__icon" />
        <h3 id={titleId} className={`query-block__title${shape?.title ? '' : ' query-block__title--source'}`}>
          {shape?.title ?? (syntax === 'simple' ? meta.text : copy.untitled)}
        </h3>
        {count ? <span className="query-block__count">{count}</span> : null}
        <div className="query-block__actions">
          {shape?.view === 'table' ? (
            <IconButton
              size="sm"
              label={copy.compact}
              aria-pressed={compact}
              className={compact ? 'query-block__toggle--on' : undefined}
              onClick={() => setCompact((value) => !value)}
            >
              <Icon name="distribute-vertical" size={14} />
            </IconButton>
          ) : null}
          {host.saveAsNote ? (
            <IconButton size="sm" label={copy.openAsNote} onClick={() => host.saveAsNote!(meta, shape?.title ?? null)}>
              <Icon name="box-arrow-up-right" size={14} />
            </IconButton>
          ) : null}
        </div>
      </header>
      <div className="query-block__body">{body}</div>
    </section>
  );
}

/** The error in the reader's language, the line of the note it is on, and a caret under the column. */
function QueryErrorPanel({ error, meta }: { error: QueryErrorInfo; meta: QueryTokenMeta }) {
  const copy = useDict().queries;
  const line = meta.line + error.line;
  const column = meta.column + error.column;
  const source = meta.text.split('\n')[error.line - 1] ?? '';
  return (
    <div className="query-block__error">
      <p className="query-block__error-title">
        <Icon name="exclamation-triangle" size={14} />
        <span>{copy.errorTitle}</span>
      </p>
      <p className="query-block__error-message">{errorMessage(copy, error)}</p>
      <p className="query-block__error-at">
        {copy.errorAt.replace('{{line}}', String(line)).replace('{{column}}', String(column))}
      </p>
      {source.trim() ? (
        <pre className="query-block__source" aria-hidden="true">
          <code>
            {source}
            {'\n'}
            {' '.repeat(Math.max(0, error.column - 1))}^
          </code>
        </pre>
      ) : null}
    </div>
  );
}
