// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_FEATURE_FLAGS } from '@doku/application';
import { DEFAULT_SETTINGS, type Settings } from '@doku/schemas';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { SnippetsField } from '../settings/SnippetsField.js';
import type { MonacoEditorHandle } from '../workspace/MonacoEditor.js';
import { useTemplateLocale } from './useTemplateLocale.js';
import { useTemplateTools, type TemplateTools } from './useTemplateTools.js';

function wrapperFor(templates: boolean, language: 'en' | 'it' = 'en') {
  return function Providers({ children }: { children: ReactNode }) {
    return (
      <I18nProvider language={language}>
        <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, templates }}>{children}</FeatureFlagsProvider>
      </I18nProvider>
    );
  };
}

/** An editor holding `text` with `start`–`end` selected, recording its edits. */
function fakeEditor(text: string, start: number, end: number, eol = '\n') {
  const state = { text, caret: -1, edits: 0 };
  const editor = {
    editText: vi.fn((build: Parameters<MonacoEditorHandle['editText']>[0]) => {
      const result = build(state.text, { start, end }, eol);
      if (!result) return false;
      state.edits += 1;
      state.text = result.text;
      state.caret = result.caret;
      return true;
    }),
    selectedText: () => text.slice(start, end),
    focus: vi.fn(),
  } as unknown as MonacoEditorHandle;
  return { editor, state };
}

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
  vi.restoreAllMocks();
});

describe('templates and snippets edit the note once', () => {
  it('puts the body and the missing properties in one edit, from the text the editor holds', async () => {
    const { editor, state } = fakeEditor('old\nkeep', 0, 3);
    Object.defineProperty(window, 'doku', {
      configurable: true,
      value: {
        system: { logEvent: vi.fn() },
        index: { listNotes: vi.fn(async () => [{ path: 'templates/Quote.md', title: 'Quote' }]) },
        vault: { read: vi.fn(async () => ({ content: '---\ntype: quote\n---\n> {{selection}}{{cursor}}' })) },
      },
    });
    const tools: { current: TemplateTools | null } = { current: null };
    function Harness() {
      tools.current = useTemplateTools({
        root: '/vault',
        notePath: 'Note.md',
        noteTitle: 'Note',
        content: 'stale render',
        editorRef: { current: editor },
        editorVisible: true,
        openAt: vi.fn(),
        notify: vi.fn(),
        snippets: [],
      });
      return <>{tools.current.dialog}</>;
    }
    render(<Harness />, { wrapper: wrapperFor(true) });
    await act(async () => {
      tools.current!.handlers['insert.template']!();
    });
    await act(async () => {
      fireEvent.click(await screen.findByRole('option', { name: /Quote/ }));
    });

    expect(state.edits).toBe(1);
    expect(state.text).toBe('---\ntype: quote\n---\n> old\nkeep');
    expect(state.text.slice(state.caret)).toBe('\nkeep');
  });

  it('takes into {{selection}} only the body part of a selection that starts in the front matter', async () => {
    const { editor, state } = fakeEditor('---\na: 1\n---\nBody text', 4, 18);
    Object.defineProperty(window, 'doku', {
      configurable: true,
      value: {
        system: { logEvent: vi.fn() },
        index: { listNotes: vi.fn(async () => [{ path: 'templates/Quote.md', title: 'Quote' }]) },
        vault: { read: vi.fn(async () => ({ content: '> {{selection}}' })) },
      },
    });
    const tools: { current: TemplateTools | null } = { current: null };
    function Harness() {
      tools.current = useTemplateTools({
        root: '/vault',
        notePath: 'Note.md',
        noteTitle: 'Note',
        content: '',
        editorRef: { current: editor },
        editorVisible: true,
        openAt: vi.fn(),
        notify: vi.fn(),
        snippets: [],
      });
      return <>{tools.current.dialog}</>;
    }
    render(<Harness />, { wrapper: wrapperFor(true) });
    await act(async () => {
      tools.current!.handlers['insert.template']!();
    });
    await act(async () => {
      fireEvent.click(await screen.findByRole('option', { name: /Quote/ }));
    });

    expect(state.text).toBe('---\na: 1\n---\n> Body text');
  });

  it('runs a snippet as one edit with the note’s line endings', () => {
    const { editor, state } = fakeEditor('a\r\nb', 1, 1, '\r\n');
    Object.defineProperty(window, 'doku', { configurable: true, value: { system: { logEvent: vi.fn() } } });
    const { result } = renderHook(
      () =>
        useTemplateTools({
          root: '/vault',
          notePath: 'Note.md',
          noteTitle: 'Note',
          content: '',
          editorRef: { current: editor },
          editorVisible: true,
          openAt: vi.fn(),
          notify: vi.fn(),
          snippets: [{ id: 's', name: 'Sign', shortcut: 'Mod+C', body: 'Thanks,\n{{cursor}}— {{vault}}' }],
        }),
      { wrapper: wrapperFor(true) },
    );
    const [command] = result.current.snippetCommands;
    // A key the editor keeps is not taken, even when the settings say so.
    expect(command!.shortcut).toBeUndefined();
    act(() => command!.run());
    expect(state.edits).toBe(1);
    expect(state.text).toBe('aThanks,\r\n— vault\r\nb');
    expect(state.text.slice(state.caret)).toBe('— vault\r\nb');
  });
});

describe('a new note from a template', () => {
  it('opens the note the vault wrote, at the cursor line, titled without its extension', async () => {
    const createEntry = vi.fn(async () => ({ path: '/vault/Work/Kickoff.md' }));
    Object.defineProperty(window, 'doku', {
      configurable: true,
      value: {
        system: { logEvent: vi.fn() },
        index: { listNotes: vi.fn(async () => [{ path: 'templates/Meeting.md', title: 'Meeting' }]) },
        vault: { read: vi.fn(async () => ({ content: '# {{title}}\n\n- {{cursor}}' })), createEntry },
      },
    });
    const openAt = vi.fn();
    const tools: { current: TemplateTools | null } = { current: null };
    function Harness() {
      tools.current = useTemplateTools({
        root: '/vault',
        notePath: 'Work/Standup.md',
        noteTitle: 'Standup',
        content: '',
        editorRef: { current: null },
        editorVisible: true,
        openAt,
        notify: vi.fn(),
        snippets: [],
      });
      return <>{tools.current.dialog}</>;
    }
    render(<Harness />, { wrapper: wrapperFor(true) });
    await act(async () => {
      tools.current!.handlers['vault.newFromTemplate']!();
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Name of the note' }), { target: { value: 'Kickoff.md' } });
    await act(async () => {
      fireEvent.click(await screen.findByRole('option', { name: /Meeting/ }));
    });

    expect(createEntry).toHaveBeenCalledWith(
      expect.objectContaining({ parent: 'Work', name: 'Kickoff.md', content: '# Kickoff\n\n- ' }),
    );
    expect(openAt).toHaveBeenCalledWith('Work/Kickoff.md', 2);
  });
});

describe('the language templates are filled in', () => {
  it('is the app language while templates are on, and none while they are off', () => {
    expect(renderHook(() => useTemplateLocale(), { wrapper: wrapperFor(true, 'it') }).result.current).toBe('it');
    expect(renderHook(() => useTemplateLocale(), { wrapper: wrapperFor(false, 'it') }).result.current).toBeUndefined();
  });
});

describe('snippet shortcuts in Preferences', () => {
  const settingsWith = (snippets: Settings['snippets']): Settings => ({ ...DEFAULT_SETTINGS, snippets });

  it('refuses a key text editing keeps', () => {
    const onUpdate = vi.fn(async () => {});
    render(<SnippetsField settings={settingsWith([{ id: 's', name: 'Sign', shortcut: null, body: 'x' }])} onUpdate={onUpdate} />, {
      wrapper: wrapperFor(true),
    });
    const record = screen.getByRole('button', { name: /None/ });
    fireEvent.click(record);
    fireEvent.keyDown(record, { key: 'c', code: 'KeyC', ctrlKey: true });
    expect(screen.getByRole('alert').textContent).toMatch(/is kept for editing text/);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('keeps a body left on blur when "Add snippet" follows before the settings come back', () => {
    const onUpdate = vi.fn(() => new Promise<void>(() => {}));
    render(<SnippetsField settings={settingsWith([{ id: 's', name: 'Sign', shortcut: null, body: 'x' }])} onUpdate={onUpdate} />, {
      wrapper: wrapperFor(true),
    });
    const body = screen.getByRole('textbox', { name: 'Text' });
    fireEvent.change(body, { target: { value: 'new body' } });
    fireEvent.blur(body);
    fireEvent.click(screen.getByRole('button', { name: /Add snippet/ }));
    const last = (onUpdate.mock.calls.at(-1) as unknown as [{ snippets: Settings['snippets'] }])[0];
    expect(last.snippets.map((snippet) => snippet.body)).toEqual(['new body', '']);
  });

  it('keeps a body left on blur when its shortcut is removed before the settings come back', () => {
    const onUpdate = vi.fn(() => new Promise<void>(() => {}));
    render(
      <SnippetsField settings={settingsWith([{ id: 's', name: 'Sign', shortcut: 'Mod+Alt+J', body: 'x' }])} onUpdate={onUpdate} />,
      { wrapper: wrapperFor(true) },
    );
    const body = screen.getByRole('textbox', { name: 'Text' });
    fireEvent.change(body, { target: { value: 'new body' } });
    fireEvent.blur(body);
    fireEvent.click(screen.getByRole('button', { name: 'Remove the shortcut' }));
    const last = (onUpdate.mock.calls.at(-1) as unknown as [{ snippets: Settings['snippets'] }])[0];
    expect(last.snippets).toEqual([{ id: 's', name: 'Sign', shortcut: null, body: 'new body' }]);
  });
});

