// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { QueryResponse } from '@doku/application';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import type { QueryTokenMeta } from './markdownItQueries.js';
import { QueryBlock, type QueryHost } from './QueryBlock.js';

const EMPTY: QueryResponse = {
  ok: true,
  query: { from: 'notes', view: 'list', group: null, columns: ['title'], title: null, dateField: null, sort: [] },
  rows: [],
  total: 0,
};

let query: ReturnType<typeof vi.fn>;
const host: QueryHost = {
  root: '/vault',
  revision: 0,
  actions: { open: vi.fn(), openDay: vi.fn(), setProperty: vi.fn(), moveToDay: vi.fn(), setDone: vi.fn() },
};

function preview(path: string, text: string) {
  return (
    <I18nProvider language="en">
      <MarkdownPreview
        content={'```doku-query\n' + text + '\n```\n'}
        sourcePath={path}
        emptyLabel=""
        queries={{ render: (meta: QueryTokenMeta) => <QueryBlock meta={meta} host={host} /> }}
      />
    </I18nProvider>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  query = vi.fn(() => Promise.resolve(EMPTY));
  Object.defineProperty(window, 'doku', { value: { index: { query } }, configurable: true, writable: true });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** The pause before a query runs again is for typing, not for opening another note. */
describe('queries when the preview shows another note', () => {
  it('runs the other note’s query at once, and waits while a query is edited', () => {
    const view = render(preview('/vault/A.md', 'where: status = todo'));
    expect(query).toHaveBeenCalledTimes(1);

    view.rerender(preview('/vault/B.md', 'where: status = done'));
    expect(query).toHaveBeenCalledTimes(2);
    expect(query).toHaveBeenLastCalledWith(expect.objectContaining({ text: 'where: status = done\n' }));

    view.rerender(preview('/vault/B.md', 'where: status = doing'));
    expect(query).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(300);
    expect(query).toHaveBeenCalledTimes(3);
  });
});
