// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type Settings } from '@doku/schemas';
import { shortcutOfEvent } from '../../commands/registry.js';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { SnippetsField } from '../settings/SnippetsField.js';
import { TemplatePicker, type TemplateEntry, type TemplatePickerProps } from './TemplatePicker.js';

const TEMPLATES: TemplateEntry[] = [
  { path: 'templates/Meeting.md', title: 'Meeting' },
  { path: 'templates/Weekly review.md', title: 'Weekly review' },
  { path: 'templates/Book.md', title: 'Book' },
];

function picker(over: Partial<TemplatePickerProps> = {}) {
  const props: TemplatePickerProps = {
    mode: 'insert',
    templates: TEMPLATES,
    folder: 'Work',
    preview: vi.fn((path: string, title: string) => Promise.resolve(`# ${title}\n\nFrom ${path}`)),
    onChoose: vi.fn(() => Promise.resolve()),
    onClose: vi.fn(),
    ...over,
  };
  render(
    <I18nProvider language="en">
      <TemplatePicker {...props} />
    </I18nProvider>,
  );
  return props;
}

const key = (init: Partial<KeyboardEventInit> & { key: string; code?: string }) => new KeyboardEvent('keydown', init);

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.open = false;
  });
  Object.defineProperty(window, 'doku', { configurable: true, value: { system: { logEvent: vi.fn() } } });
});

afterEach(() => cleanup());

describe('template picker', () => {
  it('lists the templates, filters as you type and previews the active one', async () => {
    const props = picker();
    const dialog = screen.getByRole('dialog', { name: 'Insert template' });
    expect(within(dialog).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Meetingtemplates/Meeting.md',
      'Weekly reviewtemplates/Weekly review.md',
      'Booktemplates/Book.md',
    ]);
    await waitFor(() => expect(within(dialog).getByRole('heading', { name: 'Untitled' })).toBeInTheDocument());
    expect(within(dialog).getByText('From templates/Meeting.md')).toBeInTheDocument();
    expect(props.preview).toHaveBeenCalledWith('templates/Meeting.md', 'Untitled');

    const search = screen.getByRole('combobox', { name: 'Find a template' });
    fireEvent.change(search, { target: { value: 'wkr' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toBe('1 template');
    fireEvent.keyDown(search, { key: 'Enter' });
    await waitFor(() => expect(props.onChoose).toHaveBeenCalledWith(TEMPLATES[1], ''));
  });

  it('moves with the arrows and wraps around', async () => {
    const props = picker();
    const search = screen.getByRole('combobox', { name: 'Find a template' });
    fireEvent.keyDown(search, { key: 'ArrowUp' });
    expect(screen.getAllByRole('option')[2]).toHaveAttribute('aria-selected', 'true');
    expect(search.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[2]!.id);
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    fireEvent.click(screen.getByRole('button', { name: 'Insert' }));
    await waitFor(() => expect(props.onChoose).toHaveBeenCalledWith(TEMPLATES[1], ''));
  });

  it('asks a name for a new note, then creates it in the folder', async () => {
    const props = picker({ mode: 'new', folder: '' });
    expect(screen.getByRole('dialog', { name: 'New note from template' })).toBeInTheDocument();
    const name = screen.getByRole('textbox', { name: 'Name of the note' });
    expect(name).toHaveFocus();
    expect(screen.getByText('In the vault root')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Create note' }));
    expect(screen.getByRole('status').textContent).toBe('Give the new note a name.');
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(props.onChoose).not.toHaveBeenCalled();

    fireEvent.change(name, { target: { value: 'Kickoff' } });
    await waitFor(() => expect(props.preview).toHaveBeenLastCalledWith('templates/Meeting.md', 'Kickoff'));
    fireEvent.keyDown(name, { key: 'Enter' });
    await waitFor(() => expect(props.onChoose).toHaveBeenCalledWith(TEMPLATES[0], 'Kickoff'));
  });

  it('shows why a note could not be created and lets you try again', async () => {
    const onChoose = vi.fn().mockRejectedValueOnce(new Error('A note with this name already exists here.')).mockResolvedValue(undefined);
    picker({ mode: 'new', onChoose });
    fireEvent.change(screen.getByRole('textbox', { name: 'Name of the note' }), { target: { value: 'Taken' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create note' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('A note with this name already exists here.'));
    fireEvent.click(screen.getByRole('button', { name: 'Create note' }));
    await waitFor(() => expect(onChoose).toHaveBeenCalledTimes(2));
  });

  it('explains an empty templates folder and a search without matches', () => {
    picker({ templates: [] });
    expect(screen.getByText('No templates yet. Notes in the templates folder of the vault are templates.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Insert' })).toBeDisabled();
    cleanup();
    picker();
    fireEvent.change(screen.getByRole('combobox', { name: 'Find a template' }), { target: { value: 'zzz' } });
    expect(screen.getByText('No template matches.')).toBeInTheDocument();
    cleanup();
    picker({ templates: null });
    expect(screen.getAllByText('Loading…').length).toBeGreaterThan(0);
  });

  it('closes with the close button', () => {
    const props = picker();
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]!);
    expect(props.onClose).toHaveBeenCalled();
  });
});

describe('shortcut of a key press', () => {
  it('writes the keys the registry way, by their place on the keyboard', () => {
    expect(shortcutOfEvent(key({ key: '¡', code: 'Digit1', altKey: true, metaKey: true }), true)).toBe('Mod+Alt+1');
    expect(shortcutOfEvent(key({ key: 'J', code: 'KeyJ', ctrlKey: true, shiftKey: true }), false)).toBe('Mod+Shift+J');
    expect(shortcutOfEvent(key({ key: 'F6', code: 'F6' }), false)).toBe('F6');
    expect(shortcutOfEvent(key({ key: 'j', code: 'KeyJ', ctrlKey: true }), true)).toBe('Ctrl+J');
  });

  it('is nothing for a modifier alone or plain typing', () => {
    expect(shortcutOfEvent(key({ key: 'Control', code: 'ControlLeft', ctrlKey: true }), false)).toBeNull();
    expect(shortcutOfEvent(key({ key: 'a', code: 'KeyA' }), false)).toBeNull();
    expect(shortcutOfEvent(key({ key: 'A', code: 'KeyA', shiftKey: true }), false)).toBeNull();
  });
});

describe('snippets in Preferences', () => {
  const field = (snippets: Settings['snippets']) => {
    const onUpdate = vi.fn(() => Promise.resolve());
    const settings = { ...DEFAULT_SETTINGS, snippets };
    render(
      <I18nProvider language="en">
        <SnippetsField settings={settings} onUpdate={onUpdate} />
      </I18nProvider>,
    );
    return onUpdate;
  };
  const SIG = { id: 's1', name: 'Signature', shortcut: null, body: '-- {{vault}}' };

  it('adds a snippet and saves the name and the text when you leave them', () => {
    let onUpdate = field([]);
    expect(screen.getByText('No snippets yet.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add snippet' }));
    expect(onUpdate).toHaveBeenCalledWith({ snippets: [expect.objectContaining({ name: 'New snippet', shortcut: null, body: '' })] });
    cleanup();

    onUpdate = field([SIG]);
    const name = screen.getByRole('textbox', { name: 'Name' });
    fireEvent.change(name, { target: { value: 'Sign-off' } });
    fireEvent.blur(name);
    expect(onUpdate).toHaveBeenLastCalledWith({ snippets: [{ ...SIG, name: 'Sign-off' }] });
    const body = screen.getByRole('textbox', { name: 'Text' });
    fireEvent.change(body, { target: { value: 'Thanks,\n{{cursor}}' } });
    fireEvent.blur(body);
    // Settings have not come back yet: the text joins the name saved just before.
    expect(onUpdate).toHaveBeenLastCalledWith({ snippets: [{ ...SIG, name: 'Sign-off', body: 'Thanks,\n{{cursor}}' }] });

    fireEvent.change(name, { target: { value: '   ' } });
    fireEvent.blur(name);
    expect(name).toHaveValue('Signature');
  });

  it('records a shortcut, refuses one that is taken, and clears it', () => {
    const onUpdate = field([SIG, { id: 's2', name: 'Date', shortcut: 'Mod+Alt+D', body: '{{date}}' }]);
    const [record] = screen.getAllByRole('button', { name: /Shortcut/ });
    fireEvent.click(record!);
    expect(record).toHaveAttribute('aria-pressed', 'true');
    expect(record!.textContent).toBe('Press the keys…');

    fireEvent.keyDown(record!, { key: 'k', code: 'KeyK', ctrlKey: true });
    expect(screen.getByRole('alert').textContent).toMatch(/is already used by Command palette\.$/);
    expect(onUpdate).not.toHaveBeenCalled();

    fireEvent.click(record!);
    fireEvent.keyDown(record!, { key: 'd', code: 'KeyD', ctrlKey: true, altKey: true });
    expect(screen.getByRole('alert').textContent).toMatch(/is already used by Date\.$/);

    fireEvent.click(record!);
    fireEvent.keyDown(record!, { key: '1', code: 'Digit1', ctrlKey: true, altKey: true });
    expect(onUpdate).toHaveBeenLastCalledWith({ snippets: [{ ...SIG, shortcut: 'Mod+Alt+1' }, expect.anything()] });

    // Settings have not come back yet: the second change builds on the first.
    fireEvent.click(screen.getByRole('button', { name: 'Remove the shortcut' }));
    expect(onUpdate).toHaveBeenLastCalledWith({
      snippets: [
        { ...SIG, shortcut: 'Mod+Alt+1' },
        { id: 's2', name: 'Date', shortcut: null, body: '{{date}}' },
      ],
    });
  });

  it('deletes a snippet', () => {
    const onUpdate = field([SIG]);
    fireEvent.click(screen.getByRole('button', { name: 'Delete Signature' }));
    expect(onUpdate).toHaveBeenCalledWith({ snippets: [] });
  });
});
