// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { diffTexts } from '@doku/domain';
import type { HistoryListResponse, HistoryVersionRef } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { DiffView } from './DiffView.js';
import { HistoryView, type HistoryApi } from './HistoryView.js';
import { TrashSection } from './TrashSection.js';

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider preference="light">
      <I18nProvider language="en">{children}</I18nProvider>
    </ThemeProvider>
  );
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.open = false;
  });
});

afterEach(cleanup);

const V1 = '20261219T090000000Z-aaaaaaaaaaaa';
const V2 = '20261219T100000000Z-bbbbbbbbbbbb';
const COMMIT = 'c'.repeat(40);
const TEXTS: Record<string, string> = {
  [V2]: '# Plan\n\nShip on Friday.\n',
  [V1]: '# Plan\n\nShip on Monday.\nAsk Anna.\n',
  [COMMIT]: '# Plan\n',
};

function makeApi(overrides: Partial<HistoryApi> = {}): HistoryApi {
  const list: HistoryListResponse = {
    versions: [
      { id: V2, time: Date.UTC(2026, 11, 19, 10), size: 26 },
      { id: V1, time: Date.UTC(2026, 11, 19, 9), size: 36 },
    ],
    commits: [{ hash: COMMIT, author: 'Ada', time: Date.UTC(2026, 11, 1), subject: 'First draft' }],
    git: true,
    autoCommitMinutes: 0,
    autoCommitBlocked: false,
  };
  return {
    list: vi.fn(async () => list),
    read: vi.fn(async (ref: HistoryVersionRef) => TEXTS[ref.id]!),
    current: vi.fn(async () => TEXTS[V2]!),
    restore: vi.fn(async () => undefined),
    openAsNote: vi.fn(async () => 'Plan (version 1).md'),
    ...overrides,
  };
}

function renderHistory(api: HistoryApi, notify = vi.fn(), onClose = vi.fn(), autoCommit = { allowed: false, onChange: vi.fn() }) {
  render(
    <HistoryView
      path="Notes/Plan.md"
      title="Plan"
      api={api}
      revision={0}
      notify={notify}
      onClose={onClose}
      autoCommit={autoCommit.allowed}
      onAutoCommitChange={autoCommit.onChange}
    />,
    { wrapper: Wrapper },
  );
  return { notify, onClose };
}

describe('HistoryView', () => {
  it('lists versions and commits and opens on the newest version that differs from the note now', async () => {
    renderHistory(makeApi());
    expect(await screen.findByRole('heading', { name: 'History of Plan' })).toBeTruthy();
    const versions = await screen.findAllByRole('button', { name: /^Version of / });
    expect(versions).toHaveLength(2);
    expect(screen.getByRole('button', { name: /^Commit of .* by Ada: First draft$/ })).toBeTruthy();
    // The newest version equals the note now: the older one is shown.
    await waitFor(() => expect(versions[1]!.getAttribute('aria-pressed')).toBe('true'));
    expect(await screen.findByText('Changed lines: 2 in this version, 1 now')).toBeTruthy();
    const table = screen.getByRole('table');
    expect(within(table).getByText('Monday')).toBeTruthy();
    expect(within(table).getByText('Friday')).toBeTruthy();
  });

  it('restores a version after asking, and says why when the note has unsaved changes', async () => {
    const api = makeApi();
    const { notify } = renderHistory(api);
    const restore = await screen.findByRole('button', { name: 'Restore this version' });
    await waitFor(() => expect((restore as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(restore);
    fireEvent.click(await screen.findByRole('button', { name: 'Restore' }));
    await waitFor(() => expect(api.restore).toHaveBeenCalledWith({ source: 'snapshot', id: V1 }));
    expect(notify.mock.calls[0]![0]).toMatch(/^Restored the version of /);

    cleanup();
    const unsaved = Object.assign(new Error('Save Plan first: the history works on the saved note.'), { name: 'HistoryNoteUnsavedError' });
    const blocked = makeApi({ restore: vi.fn(async () => Promise.reject(unsaved)) });
    const second = renderHistory(blocked);
    const button = await screen.findByRole('button', { name: 'Restore this version' });
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(button);
    fireEvent.click(await screen.findByRole('button', { name: 'Restore' }));
    await waitFor(() => expect(second.notify).toHaveBeenCalledWith('Save Plan first: the history works on the saved note.'));
  });

  it('opens a Git commit and saves a version as a new note', async () => {
    const api = makeApi();
    const { notify } = renderHistory(api);
    fireEvent.click(await screen.findByRole('button', { name: /^Commit of / }));
    await waitFor(() => expect(api.read).toHaveBeenCalledWith({ source: 'git', id: COMMIT }));
    fireEvent.click(screen.getByRole('button', { name: 'Open as a new note' }));
    await waitFor(() => expect(api.openAsNote).toHaveBeenCalledWith({ source: 'git', id: COMMIT }, Date.UTC(2026, 11, 1)));
    expect(notify).toHaveBeenCalledWith('Saved this version as Plan (version 1).md.');
  });

  it('shows the empty and the failed states, and closes with Escape', async () => {
    const { onClose } = renderHistory(makeApi({ list: vi.fn(async () => ({ versions: [], commits: [], git: false, autoCommitMinutes: 0, autoCommitBlocked: false })) }));
    expect(await screen.findByText(/^No earlier versions yet/)).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('heading', { name: 'History of Plan' }), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
    cleanup();
    renderHistory(makeApi({ list: vi.fn(async () => Promise.reject(new Error('x'))) }));
    expect((await screen.findByRole('alert')).textContent).toContain('could not be read');
  });
});

describe('HistoryView: Git and unreadable versions', () => {
  it('asks this computer before the automatic commits the vault config wants', async () => {
    const base = makeApi();
    const list = await base.list();
    const onChange = vi.fn();
    renderHistory(makeApi({ list: vi.fn(async () => ({ ...list, autoCommitMinutes: 15 })) }), vi.fn(), vi.fn(), { allowed: false, onChange });
    expect(await screen.findByText(/^This vault asks for a Git commit every 15 minutes/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Allow on this computer' }));
    expect(onChange).toHaveBeenCalledWith(true);
    cleanup();
    renderHistory(makeApi({ list: vi.fn(async () => ({ ...list, autoCommitMinutes: 15 })) }), vi.fn(), vi.fn(), { allowed: true, onChange });
    expect(await screen.findByText(/every 15 minutes on this computer\.$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Stop the commits' }));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it('says why it makes no automatic commits when the repository names its own filters', async () => {
    const list = await makeApi().list();
    const blocked = { ...list, autoCommitMinutes: 15, autoCommitBlocked: true };
    const onChange = vi.fn();
    renderHistory(makeApi({ list: vi.fn(async () => blocked) }), vi.fn(), vi.fn(), { allowed: false, onChange });
    expect(await screen.findByText(/runs its own filter commands/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Allow on this computer' })).toBeNull();
    cleanup();
    // Allowed before: the yes can still be taken back.
    renderHistory(makeApi({ list: vi.fn(async () => blocked) }), vi.fn(), vi.fn(), { allowed: true, onChange });
    fireEvent.click(await screen.findByRole('button', { name: 'Stop the commits' }));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('keeps the other versions usable when one cannot be read', async () => {
    const api = makeApi({
      read: vi.fn(async (ref: HistoryVersionRef) => (ref.source === 'git' ? Promise.reject(new Error('gone')) : TEXTS[ref.id]!)),
    });
    renderHistory(api);
    fireEvent.click(await screen.findByRole('button', { name: /^Commit of / }));
    expect((await screen.findByRole('alert')).textContent).toContain('This version could not be read.');
    expect((screen.getByRole('button', { name: 'Restore this version' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getAllByRole('button', { name: /^Version of / })[1]!);
    expect(await screen.findByText('Changed lines: 2 in this version, 1 now')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('DiffView', () => {
  it('folds long unchanged stretches and opens them on request', () => {
    const before = Array.from({ length: 30 }, (_, i) => `line ${i}`).join('\n');
    const after = before.replace('line 15', 'line fifteen');
    render(<DiffView diff={diffTexts(before, after)} leftLabel="Old" rightLabel="New" unchangedLabel="Show {{count}} unchanged lines" moreLabel="Show {{count}} more lines" />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('button', { name: 'Show 12 unchanged lines' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Show 11 unchanged lines' })).toBeTruthy();
    expect(screen.getAllByRole('row')).toHaveLength(1 + 1 + 3 + 1 + 3 + 1);
    fireEvent.click(screen.getByRole('button', { name: 'Show 12 unchanged lines' }));
    expect(screen.getAllByText('line 0')).toHaveLength(2);
    expect(document.querySelector('.history-diff__row--changed mark')?.textContent).toBe('15');
  });
});

describe('DiffView on a rewritten long note', () => {
  it('draws the first rows and the rest on request', () => {
    const before = Array.from({ length: 2000 }, (_, i) => `old ${i}`).join('\n');
    const after = Array.from({ length: 2000 }, (_, i) => `new ${i}`).join('\n');
    render(<DiffView diff={diffTexts(before, after)} leftLabel="Old" rightLabel="New" unchangedLabel="Show {{count}} unchanged lines" moreLabel="Show {{count}} more lines" />, {
      wrapper: Wrapper,
    });
    expect(document.querySelectorAll('.history-diff__row--changed')).toHaveLength(1500);
    fireEvent.click(screen.getByRole('button', { name: 'Show 500 more lines' }));
    expect(document.querySelectorAll('.history-diff__row--changed')).toHaveLength(2000);
    expect(screen.queryByRole('button', { name: /more lines$/ })).toBeNull();
    expect(screen.getAllByRole('row')[1]!.querySelectorAll('[role="cell"]')).toHaveLength(2);
  });
});

describe('TrashSection', () => {
  it('lists what was deleted, with restore, delete and empty', () => {
    const onRestore = vi.fn();
    const onDelete = vi.fn();
    const onEmpty = vi.fn();
    const entries = [
      { id: '0000000002000-bbbbbbbb', path: 'Notes/Old.md', kind: 'file' as const, deletedAt: Date.UTC(2026, 11, 19) },
      { id: '0000000001000-aaaaaaaa', path: 'Archive', kind: 'folder' as const, deletedAt: Date.UTC(2026, 11, 18) },
    ];
    render(<TrashSection entries={entries} onRestore={onRestore} onDelete={onDelete} onEmpty={onEmpty} />, { wrapper: Wrapper });
    expect(screen.getByText(/from Notes$/)).toBeTruthy();
    expect(screen.getByText(/from the top of the vault$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Restore Old.md' }));
    expect(onRestore).toHaveBeenCalledWith(entries[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Delete Archive for good' }));
    expect(onDelete).toHaveBeenCalledWith(entries[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Empty the trash' }));
    expect(onEmpty).toHaveBeenCalled();
    cleanup();
    render(<TrashSection entries={[]} onRestore={onRestore} onDelete={onDelete} onEmpty={onEmpty} />, { wrapper: Wrapper });
    expect(screen.getByText(/^The trash is empty/)).toBeTruthy();
  });
});
