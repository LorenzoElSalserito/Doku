// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NoteSearchResult, NoteSummary } from '@doku/application';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { en } from '../../i18n/dictionaries/en.js';
import { availableCommands, type RunnableCommand } from '../../commands/registry.js';
import { CommandPalette, type CommandPaletteProps, type PaletteMode } from './CommandPalette.js';

const note = (path: string, title: string, aliases: string[] = [], mtimeMs = 1): NoteSummary => ({
  path,
  title,
  aliases,
  tags: [],
  openTasks: 0,
  mtimeMs,
  size: 10,
});

const NOTES = [
  note('Progetto.md', 'Progetto', ['Alfa'], 3),
  note('Diario.md', 'Diario', [], 5),
  note('Archivio/Vecchio.md', 'Vecchio', [], 1),
];
const RESULTS: NoteSearchResult[] = [
  {
    path: 'Diario.md',
    title: 'Diario',
    score: 3,
    matchCount: 7,
    matches: [{ line: 2, text: 'Oggi il budget.', ranges: [[8, 14]] }],
  },
];

function setup(overrides: Partial<CommandPaletteProps> = {}, mode: PaletteMode = 'commands') {
  const run = { save: vi.fn(), guide: vi.fn(), bold: vi.fn() };
  const commands: RunnableCommand[] = availableCommands(
    en,
    { 'file.save': run.save, 'app.guide': run.guide, 'insert.bold': run.bold },
    { document: true, editor: true, vault: true, note: true },
  );
  const props: CommandPaletteProps = {
    mode,
    replace: false,
    commands,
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
    ...overrides,
  };
  const view = render(
    <I18nProvider language="en">
      <ThemeProvider preference="light">
        <CommandPalette {...props} />
      </ThemeProvider>
    </I18nProvider>,
  );
  return { props, run, view, input: screen.getByRole('combobox') };
}

const options = () => screen.getAllByRole('option').map((option) => option.textContent);

describe('CommandPalette', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame'] });
    window.localStorage.clear();
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
      this.open = false;
    });
    Object.defineProperty(window, 'doku', {
      configurable: true,
      value: {
        index: {
          listNotes: vi.fn(async () => NOTES),
          search: vi.fn(async () => RESULTS),
        },
        vault: {
          planReplace: vi.fn(async () => ({
            files: [
              {
                path: 'Diario.md',
                title: 'Diario',
                count: 2,
                changes: [{ line: 2, before: 'il budget', after: 'il bilancio' }],
              },
            ],
          })),
          replace: vi.fn(async () => ({
            updated: ['Diario.md'],
            count: 2,
            snapshot: '.doku/history/x-replace',
          })),
        },
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('lists the commands by category with their shortcuts and runs the chosen one', () => {
    const { input, props, run } = setup();
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Commands/ })).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveFocus();
    // Under its category header a command does not repeat the category.
    expect(options()).toEqual(['SaveCtrl+S', 'Bold', 'GuideF1']);
    expect(input).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[0]!.id);

    fireEvent.change(input, { target: { value: 'gui' } });
    expect(options()).toEqual(['GuideDokuF1']);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(props.onClose).toHaveBeenCalled();
    act(() => vi.runAllTimers());
    expect(run.guide).toHaveBeenCalledOnce();
  });

  it('moves with the arrows, skips headers and keeps recent commands on top', () => {
    const { input, run } = setup();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const active = screen
      .getAllByRole('option')
      .find((option) => option.getAttribute('aria-selected') === 'true');
    expect(active?.textContent).toBe('GuideF1');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'Enter' });
    act(() => vi.runAllTimers());
    expect(run.bold).toHaveBeenCalledOnce();
    cleanup();

    setup();
    expect(screen.getByText('Recent')).toBeInTheDocument();
    expect(options()[0]).toBe('BoldInsert');
  });

  it('ranks label matches before matches through the category name', () => {
    const { input } = setup();
    // "dok" is in no label; it matches "Guide" through its category "Doku".
    fireEvent.change(input, { target: { value: 'dok' } });
    expect(options()).toEqual(['GuideDokuF1']);
    // "sa" is in the label "Save": first, ahead of anything matched via a category.
    fireEvent.change(input, { target: { value: 'sa' } });
    expect(options()[0]).toBe('SaveFileCtrl+S');
  });

  it('switches mode with Tab and Shift+Tab', () => {
    const { input, props } = setup();
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(props.onModeChange).toHaveBeenLastCalledWith('notes');
    fireEvent.keyDown(input, { key: 'Tab', shiftKey: true });
    expect(props.onModeChange).toHaveBeenLastCalledWith('search');
  });

  it('finds notes by title or alias and offers to create a missing one', async () => {
    const { input, props } = setup({}, 'notes');
    await act(async () => undefined);
    // Empty query: most recently changed first.
    expect(options()[0]).toContain('Diario');
    fireEvent.change(input, { target: { value: 'alfa' } });
    expect(options()[0]).toContain('Alfa · Progetto');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(props.onOpenNote).toHaveBeenCalledWith('Progetto.md');

    fireEvent.change(input, { target: { value: 'Idea nuova' } });
    expect(options()).toEqual(['Create note “Idea nuova”']);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(props.onCreateNote).toHaveBeenCalledWith('Idea nuova');
  });

  it('searches the vault and opens a match at its line', async () => {
    const { input, props } = setup({}, 'search');
    expect(screen.getByRole('heading', { name: 'Search operators' })).toBeInTheDocument();
    fireEvent.change(input, { target: { value: 'budget' } });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    expect(window.doku.index.search).toHaveBeenCalledWith({ query: 'budget', limit: 50 });
    expect(screen.getByRole('status')).toHaveTextContent('Notes: 1 · lines: 7');
    const list = screen.getByRole('listbox');
    expect(
      within(list).getByRole('option', { name: 'Line 3: Oggi il budget.' }),
    ).toBeInTheDocument();
    expect(within(list).getByText('budget', { selector: 'mark' })).toBeInTheDocument();
    expect(within(list).getByText('+6 more in this note')).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(props.onOpenNote).toHaveBeenCalledWith('Diario.md', 2);
  });

  it('inserts an operator from the help list', () => {
    const { input } = setup({}, 'search');
    fireEvent.click(screen.getByRole('button', { name: /tag:name/ }));
    expect(input).toHaveValue('tag:name');
  });

  it('asks to open a vault for notes and search when none is open', () => {
    const { props } = setup({ vaultOpen: false }, 'notes');
    expect(
      screen.getByText('Open a vault to find notes and search their text.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open vault…' }));
    expect(props.onClose).toHaveBeenCalled();
    expect(props.onOpenVault).toHaveBeenCalled();
  });

  it('previews a replace per note and applies it to the kept notes after confirmation', async () => {
    const { input, props } = setup({ replace: true }, 'search');
    fireEvent.change(input, { target: { value: 'budget' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Replace with' }), {
      target: { value: 'bilancio' },
    });
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    expect(window.doku.vault.planReplace).toHaveBeenLastCalledWith({
      query: 'budget',
      replacement: 'bilancio',
    });
    expect(screen.getByRole('checkbox', { name: 'Include Diario' })).toBeChecked();
    expect(screen.getByText('il bilancio')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Replace all (2)' }));
    });
    expect(props.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Replace in the vault?' }),
    );
    expect(window.doku.vault.replace).toHaveBeenCalledWith({
      query: 'budget',
      replacement: 'bilancio',
      paths: ['Diario.md'],
    });
    expect(screen.getByRole('status')).toHaveTextContent('Done. Occurrences replaced: 2 · notes updated: 1.');

    fireEvent.click(screen.getByRole('checkbox', { name: 'Include Diario' }));
    expect(screen.getByRole('button', { name: 'Replace all (0)' })).toBeDisabled();
  });

  it('says when the notes cannot be read, instead of finding nothing', async () => {
    window.doku.index.listNotes = vi.fn(async () => Promise.reject(new Error('gone')));
    window.doku.index.search = vi.fn(async () => Promise.reject(new Error('gone')));
    const { view, input } = setup({ describeError: () => 'The vault cannot be read.' }, 'search');
    fireEvent.change(input, { target: { value: 'budget' } });
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByRole('status')).toHaveTextContent('The vault cannot be read.');
    expect(screen.queryByText(en.palette.noResults)).toBeNull();
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getByRole('status')).not.toHaveTextContent('The vault cannot be read.');
    view.unmount();

    setup({ describeError: () => 'The vault cannot be read.' }, 'notes');
    await act(async () => undefined);
    expect(screen.getByRole('status')).toHaveTextContent('The vault cannot be read.');
    expect(screen.queryByText(en.palette.noResults)).toBeNull();
  });
});
