// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { QueryResponse, QueryRowItem, QueryShape } from '@doku/application';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { en } from '../../i18n/dictionaries/en.js';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import type { QueryTokenMeta } from './markdownItQueries.js';
import { printableQueries } from './printQueries.js';
import { QueryBlock, type QueryHost } from './QueryBlock.js';
import { editKindOf, formatValue, writeOf } from './queryValues.js';
import type { QueryActions } from './useQueryActions.js';

function row(overrides: Partial<QueryRowItem> & { values?: QueryRowItem['values'] }): QueryRowItem {
  return {
    kind: 'note',
    path: 'Books/Dune.md',
    title: 'Dune',
    line: null,
    lineText: null,
    text: null,
    breadcrumb: [],
    date: null,
    image: null,
    ...overrides,
    values: { title: overrides.title ?? 'Dune', ...(overrides.values ?? {}) },
  };
}

function shape(overrides: Partial<QueryShape> = {}): QueryShape {
  return { from: 'notes', view: 'table', group: null, columns: ['title'], title: 'Books', dateField: null, sort: [], ...overrides };
}

function actions(): QueryActions {
  return {
    open: vi.fn(),
    openDay: vi.fn(),
    setProperty: vi.fn(() => Promise.resolve(true)),
    moveToDay: vi.fn(() => Promise.resolve(true)),
    setDone: vi.fn(() => Promise.resolve()),
  };
}

let query: ReturnType<typeof vi.fn>;

function answer(response: QueryResponse) {
  query.mockResolvedValue(response);
}

function block(meta: Partial<QueryTokenMeta> = {}, host: Partial<QueryHost> = {}) {
  const full: QueryHost = { root: '/vault', revision: 0, actions: actions(), ...host };
  const view = render(
    <I18nProvider language="en">
      <QueryBlock meta={{ syntax: 'doku', text: 'from: notes', line: 3, column: 0, ...meta }} host={full} />
    </I18nProvider>,
  );
  return { ...view, host: full };
}

beforeEach(() => {
  query = vi.fn();
  Object.defineProperty(window, 'doku', { value: { index: { query } }, configurable: true, writable: true });
});

afterEach(cleanup);

describe('query blocks in the preview', () => {
  function preview(content: string) {
    const render_ = vi.fn((meta: QueryTokenMeta) => <div data-testid="query">{`${meta.syntax}@${meta.line}:${meta.column} ${meta.text}`}</div>);
    const view = render(
      <I18nProvider language="en">
        <MarkdownPreview content={content} emptyLabel="" queries={{ render: render_ }} />
      </I18nProvider>,
    );
    return { ...view, render: render_ };
  }

  it('finds the fence, the macro and the macro at the end of a paragraph, with their lines', () => {
    const { container } = preview(
      '# Reading\n\n```doku-query\nfrom: notes\nview: table\n```\n\n{{query (task TODO)}}\n\nDue soon:\n  {{query (between -7d today)}}\n',
    );
    const found = screen.getAllByTestId('query').map((node) => node.textContent);
    expect(found).toEqual([
      'doku@3:0 from: notes\nview: table\n',
      'simple@7:8 (task TODO)',
      'simple@10:10 (between -7d today)',
    ]);
    expect(container.textContent).toContain('Due soon:');
  });

  it('leaves the text alone without the feature, and shows advanced queries as code', () => {
    render(
      <I18nProvider language="en">
        <MarkdownPreview content={'{{query (task TODO)}}'} emptyLabel="" />
      </I18nProvider>,
    );
    expect(screen.getByText('{{query (task TODO)}}')).toBeInTheDocument();
    cleanup();
    block({ syntax: 'advanced', text: '{:query [:find ?b]}' });
    expect(screen.getByText(en.queries.advanced)).toBeInTheDocument();
    expect(screen.getByText('{:query [:find ?b]}')).toBeInTheDocument();
    expect(query).not.toHaveBeenCalled();
  });
});

describe('query block', () => {
  it('names the error in English with the line and column of the note', async () => {
    answer({ ok: false, error: { code: 'unknown-key', detail: 'colour', line: 2, column: 1 } });
    block({ text: 'from: notes\ncolour: red\n', line: 3 });
    expect(await screen.findByText(en.queries.errorTitle)).toBeInTheDocument();
    expect(screen.getByText(/Unknown key: colour\./)).toBeInTheDocument();
    expect(screen.getByText('Line 5, column 1')).toBeInTheDocument();
  });

  it('counts the results and says when the limit cut them', async () => {
    answer({ ok: true, query: shape(), rows: [row({})], total: 40 });
    block();
    expect(await screen.findByText('1 of 40 results')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Books' })).toBeInTheDocument();
  });

  it('offers "Open as note" only where the host can save one', async () => {
    answer({ ok: true, query: shape(), rows: [row({})], total: 1 });
    const saveAsNote = vi.fn();
    const { host } = block({}, { saveAsNote });
    fireEvent.click(await screen.findByRole('button', { name: en.queries.openAsNote }));
    expect(saveAsNote).toHaveBeenCalledWith(expect.objectContaining({ text: 'from: notes' }), 'Books');
    expect(host.saveAsNote).toBe(saveAsNote);
  });
});

describe('table view', () => {
  const rows = [
    row({ path: 'B.md', title: 'Beta', values: { rating: 2, status: 'open' } }),
    row({ path: 'A.md', title: 'Alpha', values: { rating: 5, status: 'done' } }),
  ];

  it('sorts by a column, and says so to assistive technology', async () => {
    answer({ ok: true, query: shape({ columns: ['title', 'rating'] }), rows, total: 2 });
    block();
    const grid = await screen.findByRole('grid');
    const titles = () => within(grid).getAllByRole('gridcell').filter((_, index) => index % 2 === 0).map((cell) => cell.textContent);
    expect(titles()).toEqual(['Beta', 'Alpha']);
    fireEvent.click(screen.getByRole('button', { name: 'rating' }));
    expect(screen.getByRole('columnheader', { name: /rating/ })).toHaveAttribute('aria-sort', 'ascending');
    expect(titles()).toEqual(['Beta', 'Alpha']);
    fireEvent.click(screen.getByRole('button', { name: 'rating' }));
    expect(screen.getByRole('columnheader', { name: /rating/ })).toHaveAttribute('aria-sort', 'descending');
    expect(titles()).toEqual(['Alpha', 'Beta']);
  });

  it('edits a property cell from the keyboard and writes it to its note', async () => {
    answer({ ok: true, query: shape({ columns: ['title', 'status'] }), rows, total: 2 });
    const { host } = block();
    const cell = (await screen.findAllByRole('gridcell'))[1]!;
    fireEvent.focus(cell);
    fireEvent.keyDown(cell, { key: 'Enter' });
    const input = screen.getByRole('textbox', { name: 'status of Beta' });
    fireEvent.change(input, { target: { value: 'reading' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(host.actions.setProperty).toHaveBeenCalledWith(rows[0], 'status', 'reading', 'text');
    expect(cell.textContent).toBe('reading');
  });

  it('refuses a number that is not one, and Escape leaves the cell as it was', async () => {
    answer({ ok: true, query: shape({ columns: ['title', 'rating'] }), rows, total: 2 });
    const { host } = block();
    const cell = (await screen.findAllByRole('gridcell'))[1]!;
    fireEvent.doubleClick(cell);
    const input = screen.getByRole('textbox', { name: 'rating of Beta' });
    fireEvent.change(input, { target: { value: 'many' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(host.actions.setProperty).not.toHaveBeenCalled();
    expect(cell.textContent).toBe('2');
  });

  it('keeps computed fields read-only and moves between cells with the arrows', async () => {
    answer({ ok: true, query: shape({ columns: ['title', 'modified'] }), rows, total: 2 });
    const { host } = block();
    const cells = await screen.findAllByRole('gridcell');
    expect(cells[1]).toHaveAttribute('aria-readonly', 'true');
    fireEvent.focus(cells[0]!);
    fireEvent.keyDown(cells[0]!, { key: 'ArrowDown' });
    await waitFor(() => expect(document.activeElement).toBe(screen.getAllByRole('gridcell')[2]));
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(host.actions.open).toHaveBeenCalledWith(rows[1]);
  });

  it('resizes a column with the arrow keys', async () => {
    answer({ ok: true, query: shape({ columns: ['title', 'rating'] }), rows, total: 2 });
    block();
    const handle = await screen.findByRole('separator', { name: 'Width of the rating column' });
    const before = Number(handle.getAttribute('aria-valuenow'));
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(Number(handle.getAttribute('aria-valuenow'))).toBe(before + 16);
  });

  it('draws only the rows near the viewport of a long result', async () => {
    const many = Array.from({ length: 2000 }, (_, index) => row({ path: `N${index}.md`, title: `Note ${index}` }));
    answer({ ok: true, query: shape(), rows: many, total: 2000 });
    block();
    const grid = await screen.findByRole('grid');
    expect(grid).toHaveAttribute('aria-rowcount', '2001');
    expect(within(grid).getAllByRole('row').length).toBeLessThan(80);
  });
});

describe('kanban view', () => {
  it('moves a card to the next column with Alt+→ and writes the new value', async () => {
    const rows = [
      row({ path: 'A.md', title: 'Alpha', values: { status: 'todo' } }),
      row({ path: 'B.md', title: 'Beta', values: { status: 'doing' } }),
    ];
    answer({ ok: true, query: shape({ view: 'kanban', group: 'status', columns: ['title', 'status'] }), rows, total: 2 });
    const { host } = block();
    const alpha = await screen.findByRole('button', { name: 'Alpha' });
    const columns = () => screen.getAllByRole('region').slice(1).map((region) => region.getAttribute('aria-label'));
    expect(columns()).toEqual(['status: doing', 'status: todo']);
    act(() => {
      fireEvent.keyDown(alpha, { key: 'ArrowLeft', altKey: true });
    });
    expect(host.actions.setProperty).toHaveBeenCalledWith(rows[0], 'status', 'doing', 'text');
    const doing = screen.getByRole('region', { name: 'status: doing' });
    expect(within(doing).getByRole('button', { name: 'Alpha' })).toBeInTheDocument();
    // The emptied column stays, so the card can go back.
    expect(screen.getByRole('region', { name: 'status: todo' })).toBeInTheDocument();
    expect(screen.getByRole('status').textContent).toBe('Moved to doing.');
  });

  it('keeps cards grouped by a computed field where they are', async () => {
    const rows = [row({ kind: 'block', line: 2, lineText: '- TODO A', text: 'TODO A', values: { task: 'TODO' } })];
    answer({ ok: true, query: shape({ from: 'tasks', view: 'kanban', group: 'task', columns: ['text'] }), rows, total: 1 });
    const { host } = block();
    const card = await screen.findByRole('button', { name: 'A' });
    fireEvent.keyDown(card, { key: 'ArrowRight', altKey: true });
    expect(host.actions.setProperty).not.toHaveBeenCalled();
    expect(screen.queryByText(en.queries.moveHint)).toBeNull();
  });
});

describe('calendar view', () => {
  it('opens on the month of the first item and moves an item by a day with Alt+→', async () => {
    const rows = [row({ title: 'Launch', date: '2027-03-10', values: { due: '2027-03-10' } })];
    answer({ ok: true, query: shape({ view: 'calendar', dateField: 'due' }), rows, total: 1 });
    const { host } = block();
    expect(await screen.findByRole('heading', { name: 'March 2027' })).toBeInTheDocument();
    const item = screen.getByRole('button', { name: 'Launch' });
    fireEvent.keyDown(item, { key: 'ArrowRight', altKey: true });
    expect(host.actions.moveToDay).toHaveBeenCalledWith(rows[0], '2027-03-11', 'due');
    fireEvent.click(screen.getByRole('button', { name: /Open the note of Thursday 11 March 2027|Open the note of Thursday, March 11, 2027/ }));
    expect(host.actions.openDay).toHaveBeenCalledWith('2027-03-11');
  });
});

describe('gallery and list views', () => {
  it('resolves the first image from the note folder', async () => {
    const rows = [row({ path: 'Trips/Rome.md', title: 'Rome', image: 'img/forum.jpg' })];
    answer({ ok: true, query: shape({ view: 'gallery' }), rows, total: 1 });
    const { container } = block();
    await screen.findByText('Rome');
    expect(container.querySelector('img')?.getAttribute('src')).toBe('file:///vault/Trips/img/forum.jpg');
  });

  it('lists blocks under their note and completes a task', async () => {
    const task = row({
      kind: 'block',
      path: 'Work.md',
      title: 'Work',
      line: 4,
      lineText: '- TODO Send the report',
      text: 'TODO Send the report',
      breadcrumb: ['Q1'],
      values: { task: 'TODO' },
    });
    answer({ ok: true, query: shape({ from: 'tasks', view: 'list', columns: ['text'] }), rows: [task], total: 1 });
    const { host } = block();
    expect(await screen.findByRole('heading', { name: /Work/ })).toBeInTheDocument();
    expect(screen.getByText('Q1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Mark as done: Send the report' }));
    expect(host.actions.setDone).toHaveBeenCalledWith(task, true);
  });
});

describe('query values', () => {
  it('edits by the type of the values, never the computed fields', () => {
    expect(editKindOf('rating', 3)).toBe('number');
    expect(editKindOf('due', '2027-01-02')).toBe('date');
    expect(editKindOf('authors', ['a'])).toBe('list');
    expect(editKindOf('read', null, [null, true])).toBe('boolean');
    expect(editKindOf('modified', '2027-01-02')).toBeNull();
    expect(writeOf('number', '3,5')).toEqual({ value: 3.5, type: 'number' });
    expect(writeOf('date', '2027-02-30')).toBeNull();
    expect(writeOf('list', 'a, b,')).toEqual({ value: ['a', 'b'], type: 'list' });
    expect(formatValue(['[[Rome]]', true], en.queries, 'en')).toBe('Rome, Yes');
  });
});

describe('queries in a PDF', () => {
  it('prints each query as its result, a list item keeping its marker and indentation', async () => {
    const run = vi.fn(async (_syntax: string, text: string): Promise<QueryResponse> =>
      text === 'bad'
        ? { ok: false, error: { code: 'empty', detail: null, line: 1, column: 1 } }
        : { ok: true, query: shape({ title: null, view: 'list' }), rows: [row({})], total: 1 },
    );
    const out = await printableQueries('# Plan\nIntro\n{{query (todo now)}}\n- {{query bad}}\n', en.queries, run);
    expect(out).toBe('# Plan\nIntro\n\n**Query** · 1 result\n\n- Dune\n\n- > **This query has an error**: The query is empty.\n');
  });
});

describe('writes that do not happen', () => {
  it('puts a table cell, a kanban card and a calendar item back when nothing was written', async () => {
    const notes = [
      row({ path: 'A.md', title: 'Alpha', date: '2027-03-10', values: { status: 'todo', due: '2027-03-10' } }),
      row({ path: 'B.md', title: 'Beta', values: { status: 'doing' } }),
    ];
    const refused = { ...actions(), setProperty: vi.fn(() => Promise.resolve(false)), moveToDay: vi.fn(() => Promise.resolve(false)) };

    answer({ ok: true, query: shape({ columns: ['title', 'status'] }), rows: notes, total: 2 });
    block({}, { actions: refused });
    const cell = (await screen.findAllByRole('gridcell'))[1]!;
    fireEvent.doubleClick(cell);
    const input = screen.getByRole('textbox', { name: 'status of Alpha' });
    fireEvent.change(input, { target: { value: 'done' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(screen.getAllByRole('gridcell')[1]!.textContent).toBe('todo'));
    cleanup();

    answer({ ok: true, query: shape({ view: 'kanban', group: 'status', columns: ['title'] }), rows: notes, total: 2 });
    block({}, { actions: refused });
    fireEvent.keyDown(await screen.findByRole('button', { name: 'Alpha' }), { key: 'ArrowLeft', altKey: true });
    await waitFor(() =>
      expect(within(screen.getByRole('region', { name: 'status: todo' })).getByRole('button', { name: 'Alpha' })).toBeInTheDocument(),
    );
    cleanup();

    answer({ ok: true, query: shape({ view: 'calendar', dateField: 'due' }), rows: [notes[0]!], total: 1 });
    const { container } = block({}, { actions: refused });
    fireEvent.keyDown(await screen.findByRole('button', { name: 'Alpha' }), { key: 'ArrowRight', altKey: true });
    await waitFor(() => expect(container.querySelector('[data-item="A.md#"]')?.closest('[role="cell"]')?.textContent).toMatch(/^10/));
  });
});

describe('error positions', () => {
  it('counts the column of a macro from the query text, and of a fence in a list from its indentation', () => {
    const seen: QueryTokenMeta[] = [];
    render(
      <I18nProvider language="en">
        <MarkdownPreview
          content={'{{query e}}\n\n- item\n  ```doku-query\n  from: notes\n  ```\n'}
          emptyLabel=""
          queries={{ render: (meta) => (seen.push(meta), null) }}
        />
      </I18nProvider>,
    );
    expect(seen.map(({ syntax, line, column }) => ({ syntax, line, column }))).toEqual([
      { syntax: 'simple', line: 0, column: 8 },
      { syntax: 'doku', line: 4, column: 2 },
    ]);
  });
});
