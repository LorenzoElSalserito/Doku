// @vitest-environment jsdom

import { render } from '@testing-library/react';
import { ThemeProvider } from '@doku/ui';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { moveViewState } from './editorViewStates.js';
import { MonacoEditor } from './MonacoEditor.js';

/** A Monaco whose view state is the caret line, so a test can see where it is. */
const monacoMock = vi.hoisted(() => {
  const domNode = document.createElement('div');
  const state = { text: '', caretLine: 1, listener: null as null | (() => void) };
  const editorInstance = {
    onDidChangeModelContent: vi.fn((listener: () => void) => {
      state.listener = listener;
      return { dispose: vi.fn() };
    }),
    onDidScrollChange: vi.fn(() => ({ dispose: vi.fn() })),
    getScrollTop: vi.fn(() => 0),
    getScrollHeight: vi.fn(() => 100),
    getDomNode: vi.fn(() => domNode),
    getValue: vi.fn(() => state.text),
    // Like Monaco: a new text puts the caret back on the first line.
    setValue: vi.fn((text: string) => {
      state.text = text;
      state.caretLine = 1;
    }),
    saveViewState: vi.fn(() => ({ caretLine: state.caretLine })),
    restoreViewState: vi.fn((view: { caretLine: number }) => {
      state.caretLine = view.caretLine;
    }),
    setScrollLeft: vi.fn(),
    updateOptions: vi.fn(),
    layout: vi.fn(),
    dispose: vi.fn(),
  };
  return {
    state,
    editorInstance,
    editor: { create: vi.fn(() => editorInstance), defineTheme: vi.fn(), setTheme: vi.fn() },
    Selection: vi.fn(),
  };
});

vi.mock('monaco-editor/esm/vs/editor/editor.api', () => monacoMock);
vi.mock('monaco-editor/esm/vs/basic-languages/markdown/markdown.contribution', () => ({}));

const view = (value: string, documentKey: string) => (
  <ThemeProvider preference="light">
    <MonacoEditor value={value} documentKey={documentKey} onChange={vi.fn()} />
  </ThemeProvider>
);

describe('MonacoEditor while writing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    monacoMock.state.caretLine = 1;
    Object.defineProperty(document, 'fonts', { configurable: true, value: undefined });
  });

  it('keeps the caret where it was when the same note gets a new text', () => {
    monacoMock.state.text = '# Notes\n\nline three';
    const { rerender } = render(view('# Notes\n\nline three', 'notes.md'));
    monacoMock.state.caretLine = 3;

    rerender(view('# Notes\n\nline three, edited elsewhere', 'notes.md'));
    expect(monacoMock.editorInstance.setValue).toHaveBeenCalledWith('# Notes\n\nline three, edited elsewhere');
    expect(monacoMock.state.caretLine).toBe(3);
  });

  it('brings the caret back to where it was in a tab shown again', () => {
    monacoMock.state.text = 'a\nb\nc\nd';
    const { rerender } = render(view('a\nb\nc\nd', 'first.md'));
    monacoMock.state.caretLine = 4;

    rerender(view('# Second', 'second.md'));
    expect(monacoMock.state.caretLine).toBe(1);
    monacoMock.state.caretLine = 1;

    rerender(view('a\nb\nc\nd', 'first.md'));
    expect(monacoMock.state.caretLine).toBe(4);
  });

  it('finds the caret again when the editor is drawn anew for the same note', () => {
    monacoMock.state.text = 'one\ntwo\nthree';
    const first = render(view('one\ntwo\nthree', 'drawn.md'));
    monacoMock.state.caretLine = 2;
    first.unmount();

    monacoMock.state.caretLine = 1;
    render(view('one\ntwo\nthree', 'drawn.md'));
    expect(monacoMock.state.caretLine).toBe(2);
  });

  it('keeps the caret when the note is renamed, even back to a name it had', () => {
    monacoMock.state.text = 'a\nb\nc';
    const { rerender } = render(view('a\nb\nc', 'old.md'));
    monacoMock.state.caretLine = 2;
    moveViewState('old.md', 'new.md');
    rerender(view('a\nb\nc', 'new.md'));
    expect(monacoMock.state.caretLine).toBe(2);

    monacoMock.state.caretLine = 3;
    moveViewState('new.md', 'old.md');
    rerender(view('a\nb\nc', 'old.md'));
    expect(monacoMock.state.caretLine).toBe(3);
    expect(monacoMock.editorInstance.setValue).not.toHaveBeenCalled();
  });

  it('offers no list of the note’s own words, so Enter always starts a new line', () => {
    render(view('Una città', 'words.md'));
    expect(monacoMock.editor.create).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ wordBasedSuggestions: 'off' }),
    );
  });
});
