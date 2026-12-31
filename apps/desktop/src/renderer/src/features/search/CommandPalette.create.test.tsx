// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NoteSummary } from '@doku/application';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { CommandPalette, type CommandPaletteProps } from './CommandPalette.js';

const NOTE: NoteSummary = { path: 'Progetto.md', title: 'Progetto', aliases: [], tags: [], openTasks: 0, mtimeMs: 1, size: 10 };

const palette = (props: CommandPaletteProps) => (
  <I18nProvider language="en">
    <ThemeProvider preference="light">
      <CommandPalette {...props} />
    </ThemeProvider>
  </I18nProvider>
);

describe('CommandPalette, a note typed before the list of notes is there', () => {
  let arrive: (notes: NoteSummary[]) => void;
  let fail: (error: Error) => void;
  let props: CommandPaletteProps;

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
      this.open = false;
    });
    Object.defineProperty(window, 'doku', {
      configurable: true,
      value: { index: { listNotes: vi.fn(() => new Promise((resolve, reject) => ((arrive = resolve), (fail = reject)))) } },
    });
    props = {
      mode: 'notes',
      replace: false,
      commands: [],
      vaultOpen: true,
      indexing: false,
      onModeChange: vi.fn(),
      onReplaceChange: vi.fn(),
      onClose: vi.fn(),
      onOpenVault: vi.fn(),
      onOpenNote: vi.fn(),
      onCreateNote: vi.fn(),
      confirm: vi.fn(async () => true),
      describeError: () => 'error',
    };
  });

  afterEach(cleanup);

  const type = (text: string) => fireEvent.change(screen.getByRole('combobox'), { target: { value: text } });
  const enter = () => fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });

  it('says nothing about a note that may exist, and an Enter opens it once the list is there', async () => {
    render(palette(props));
    type('Progetto');
    expect(screen.queryAllByRole('option')).toEqual([]);
    expect(screen.queryByText('Nothing matches.')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('');
    enter();
    expect(props.onClose).not.toHaveBeenCalled();

    await act(async () => arrive([NOTE]));
    expect(props.onOpenNote).toHaveBeenCalledWith('Progetto.md');
    expect(props.onCreateNote).not.toHaveBeenCalled();
  });

  it('never creates a note from an Enter that came before the list, or before other words', async () => {
    render(palette(props));
    type('Nuova');
    enter();
    await act(async () => arrive([NOTE]));
    expect(screen.getByRole('option').textContent).toContain('Create note “Nuova”');
    expect(props.onCreateNote).not.toHaveBeenCalled();
    cleanup();

    render(palette(props));
    type('Prog');
    enter();
    type('Progetto');
    await act(async () => arrive([NOTE]));
    expect(props.onOpenNote).not.toHaveBeenCalled();
  });

  it('opens from an incomplete list only the note with that name', async () => {
    const view = render(palette({ ...props, indexing: true }));
    type('Progetto');
    enter();
    await act(async () => arrive([{ ...NOTE, path: 'Vecchio.md', title: 'Progetto vecchio 2019' }]));
    expect(props.onOpenNote).not.toHaveBeenCalled();
    view.unmount();

    render(palette({ ...props, indexing: true }));
    type('progetto');
    enter();
    await act(async () => arrive([NOTE]));
    expect(props.onOpenNote).toHaveBeenCalledWith('Progetto.md');
  });

  it('offers to create a note only from the list of a complete index', async () => {
    const view = render(palette({ ...props, indexing: true }));
    type('Progetto');
    await act(async () => arrive([]));
    expect(screen.queryAllByRole('option')).toEqual([]);
    expect(screen.getByText(/is indexing the vault/)).toBeTruthy();

    // The index is complete, its list still on the way: the one in hand is the partial one.
    view.rerender(palette(props));
    expect(screen.queryAllByRole('option')).toEqual([]);
    await act(async () => arrive([]));
    expect(screen.getByRole('option').textContent).toContain('Create note “Progetto”');
  });

  it('forgets a failed reading when the next one succeeds', async () => {
    const view = render(palette(props));
    await act(async () => fail(new Error('gone')));
    expect(screen.getByText('error')).toBeTruthy();
    view.rerender(palette({ ...props, indexing: true }));
    await act(async () => arrive([NOTE]));
    expect(screen.queryByText('error')).toBeNull();
  });

  it('says that a replace waits for the index', async () => {
    window.doku.vault = { planReplace: () => new Promise(() => undefined) } as unknown as typeof window.doku.vault;
    window.doku.index.search = async () => [];
    render(palette({ ...props, mode: 'search', replace: true, indexing: true }));
    expect(screen.queryByText(/is indexing the vault/)).toBeNull();
    type('old');
    expect(screen.getByText(/is indexing the vault/)).toBeTruthy();
  });
});
