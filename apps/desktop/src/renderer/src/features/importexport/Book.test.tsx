// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NoteSummary } from '@doku/application';
import { DEFAULT_FEATURE_FLAGS } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import type { ExportDraft } from '../workspace/workspaceTypes.js';
import { useBookTools } from './useBookTools.js';

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider preference="light">
      <I18nProvider language="en">
        <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, vault: true, import: true }}>{children}</FeatureFlagsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

const note = (path: string, tags: string[] = []): NoteSummary => ({
  path,
  title: path.split('/').pop()!.replace(/\.md$/, ''),
  aliases: [],
  tags,
  openTasks: 0,
  mtimeMs: 0,
  size: 1,
});

const NOTES = [note('Atlas/Plan.md', ['work']), note('Atlas/Ideas/Notes.md', ['work']), note('Home.md'), note('Index.md')];
const FILES: Record<string, string> = {
  'Atlas/Plan.md': '# Plan\n\nSee [[Notes]] and [[Home]].\n',
  'Atlas/Ideas/Notes.md': 'Ideas.\n',
  'Home.md': 'Home.\n',
  'Index.md': '- [[Notes]]\n- [[Plan]]\n- [[Nowhere]]\n',
};

function install() {
  const doku = {
    index: {
      listNotes: vi.fn(async () => NOTES),
      query: vi.fn(async ({ text }: { text: string }) =>
        text.includes('bad')
          ? { ok: false, error: { code: 'unknown-filter', detail: 'colour', line: 1, column: 1 } }
          : { ok: true, query: {}, total: 2, rows: [{ path: 'Home.md' }, { path: 'Atlas/Plan.md' }, { path: 'Home.md' }] },
      ),
    },
    vault: { read: vi.fn(async (path: string) => ({ path, title: path, content: FILES[path] ?? '' })) },
  };
  Object.defineProperty(window, 'doku', { configurable: true, value: doku });
  return doku;
}

function Harness({ onOpenExport }: { onOpenExport: (draft: ExportDraft) => void }) {
  const tools = useBookTools({
    root: '/home/ada/Vault',
    vaultName: 'Vault',
    printable: async (content) => content,
    onOpenExport,
  });
  return (
    <>
      <button type="button" onClick={() => tools.handlers['file.exportBook']?.()}>
        book
      </button>
      {tools.overlay}
    </>
  );
}

async function openBook(onOpenExport = vi.fn()) {
  render(<Harness onOpenExport={onOpenExport} />, { wrapper: Wrapper });
  fireEvent.click(screen.getByRole('button', { name: 'book' }));
  const dialog = await screen.findByRole('dialog', { name: 'Export a book' });
  await within(dialog).findByRole('button', { name: 'Add Plan' });
  return { dialog, onOpenExport };
}

const chapters = (dialog: HTMLElement) =>
  within(within(dialog).getByRole('list', { name: /^Chapters/ }))
    .getAllByRole('listitem')
    .map((item) => item.querySelector('.book-dialog__note-title')!.textContent);

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.open = false;
  });
});

afterEach(() => {
  cleanup();
  Object.defineProperty(window, 'doku', { configurable: true, value: undefined });
});

describe('book export', () => {
  it('collects notes by hand, by folder, by query and from a contents note, each once', async () => {
    install();
    const { dialog } = await openBook();
    expect(within(dialog).getByText('No chapters yet. Add notes from the list on the left.')).toBeTruthy();

    fireEvent.change(within(dialog).getByRole('searchbox', { name: 'Search notes' }), { target: { value: 'home' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add Home' }));
    expect(chapters(dialog)).toEqual(['Home']);
    expect((within(dialog).getByRole('button', { name: 'Add Home' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(within(dialog).getByRole('radio', { name: 'Folder' }));
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Folder' }), { target: { value: 'Atlas' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add the notes (2)' }));
    expect(chapters(dialog)).toEqual(['Home', 'Notes', 'Plan']);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove all' }));
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Query' }));
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Query/ }), { target: { value: 'where: tags contains work' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add the results' }));
    await waitFor(() => expect(chapters(dialog)).toEqual(['Home', 'Plan']));

    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove all' }));
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Contents note' }));
    fireEvent.change(within(dialog).getByRole('searchbox', { name: 'Note with the contents' }), { target: { value: 'index' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add the notes Index links to' }));
    await waitFor(() => expect(chapters(dialog)).toEqual(['Notes', 'Plan']));
  });

  it('says why a query found nothing', async () => {
    install();
    const { dialog } = await openBook();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Query' }));
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Query/ }), { target: { value: 'bad' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add the results' }));
    expect((await within(dialog).findByRole('status')).textContent).toBe('Unknown filter: colour.');
  });

  it('reorders with the buttons and with Alt and the arrows, and removes a chapter', async () => {
    install();
    const { dialog } = await openBook();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Folder' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add the notes (4)' }));
    expect(chapters(dialog)).toEqual(['Notes', 'Plan', 'Home', 'Index']);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Move Home up' }));
    expect(chapters(dialog)).toEqual(['Notes', 'Home', 'Plan', 'Index']);
    expect(within(dialog).getByText('Home is now chapter 2.')).toBeTruthy();
    const rows = within(within(dialog).getByRole('list', { name: /^Chapters/ })).getAllByRole('listitem');
    fireEvent.keyDown(rows[0]!, { key: 'ArrowDown', altKey: true });
    expect(chapters(dialog)).toEqual(['Home', 'Notes', 'Plan', 'Index']);
    expect((within(dialog).getByRole('button', { name: 'Move Home up' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove Plan' }));
    expect(chapters(dialog)).toEqual(['Home', 'Notes', 'Index']);
  });

  it('hands the export one document: chapters with anchors, links between them, the title page', async () => {
    install();
    const { dialog, onOpenExport } = await openBook();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Folder' }));
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Folder' }), { target: { value: 'Atlas' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add the notes (2)' }));
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Atlas book' } });
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Author/ }), { target: { value: 'Ada' } });
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Continue to the PDF…' }));
    });
    expect(onOpenExport).toHaveBeenCalledTimes(1);
    const draft = onOpenExport.mock.calls[0]![0] as ExportDraft;
    expect(draft.title).toBe('Atlas book');
    expect(draft.noteLinks).toBe(true);
    expect(draft.book).toEqual({ author: 'Ada', contents: 'Contents' });
    expect(draft.content).toBe(
      '# Notes {#doku-note-1}\n\nIdeas.\n\n# Plan {#doku-note-2}\n\nSee [Notes](#doku-note-1) and [[Home]].\n\n' +
        '# Tag index {#doku-tag-index .doku-book-index}\n\n- **#work**: [Notes](#doku-note-1); [Plan](#doku-note-2)\n',
    );
    expect(screen.queryByRole('dialog', { name: 'Export a book' })).toBeNull();
  });

  it('keeps the dialog open and names the note it could not read', async () => {
    const doku = install();
    doku.vault.read.mockRejectedValueOnce(new Error('gone'));
    const { dialog, onOpenExport } = await openBook();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add Plan' }));
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Continue to the PDF…' }));
    });
    expect((await within(dialog).findByRole('alert')).textContent).toContain('Doku could not read “Plan”.');
    expect(onOpenExport).not.toHaveBeenCalled();
  });
});
