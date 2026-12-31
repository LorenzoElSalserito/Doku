// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { ThemeProvider } from '@doku/ui';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { moveViewState } from './editorViewStates.js';
import { MonacoEditor } from './MonacoEditor.js';

/** A Monaco whose view state is the caret line, so a test can see where it is. */
const monacoMock = vi.hoisted(() => {
  const domNode = document.createElement('div');
  const state = { text: '', caretLine: 1, historyDropped: false };
  const editorInstance = {
    onDidChangeModelContent: vi.fn(() => ({ dispose: vi.fn() })),
    onDidScrollChange: vi.fn(() => ({ dispose: vi.fn() })),
    getScrollTop: vi.fn(() => 0),
    getScrollHeight: vi.fn(() => 100),
    getDomNode: vi.fn(() => domNode),
    getValue: vi.fn(() => state.text),
    // Like Monaco: a new text puts the caret back on the first line and drops the undo history.
    setValue: vi.fn((text: string) => {
      state.text = text;
      state.caretLine = 1;
      state.historyDropped = true;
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
    editor: {
      create: vi.fn((_host: unknown, options: { value: string }) => {
        state.text = options.value;
        state.caretLine = 1;
        return editorInstance;
      }),
      defineTheme: vi.fn(),
      setTheme: vi.fn(),
    },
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
const TEXT = '# Trip\n\nSee [[Trip]]';

describe('MonacoEditor when a note is renamed', () => {
  beforeEach(() => {
    Object.defineProperty(document, 'fonts', { configurable: true, value: undefined });
  });
  afterEach(cleanup);

  it('keeps the caret of a note whose links to itself are rewritten', () => {
    const { rerender } = render(view(TEXT, 'trip.md'));
    monacoMock.state.caretLine = 3;
    moveViewState('trip.md', 'journey.md');
    rerender(view('# Trip\n\nSee [[Journey]]', 'journey.md'));
    expect(monacoMock.state.caretLine).toBe(3);
  });

  it('keeps the place of a note renamed while another one is shown', () => {
    const { rerender } = render(view(TEXT, 'one.md'));
    monacoMock.state.caretLine = 3;
    rerender(view('Other', 'other.md'));
    moveViewState('one.md', 'uno.md');
    rerender(view('# Trip\n\nSee [[Uno]]', 'uno.md'));
    expect(monacoMock.state.caretLine).toBe(3);
  });

  it('starts another note at its top, also one that takes the name a note had', () => {
    const { rerender } = render(view(TEXT, 'a.md'));
    monacoMock.state.caretLine = 3;
    moveViewState('a.md', 'b.md');
    rerender(view(`${TEXT}!`, 'b.md'));
    rerender(view('A new note', 'a.md'));
    expect(monacoMock.state.caretLine).toBe(1);
    monacoMock.state.caretLine = 1;
    rerender(view(`${TEXT}!`, 'b.md'));
    expect(monacoMock.state.caretLine).toBe(3);
  });

  it('leaves the undo history behind, also for another note with the same text', () => {
    const { rerender } = render(view(TEXT, 'a.md'));
    monacoMock.state.historyDropped = false;
    rerender(view(TEXT, 'b.md'));
    expect(monacoMock.state.historyDropped).toBe(true);
    // The same note, saved with another name: undo still works.
    monacoMock.state.historyDropped = false;
    moveViewState('b.md', 'c.md');
    rerender(view(TEXT, 'c.md'));
    expect(monacoMock.state.historyDropped).toBe(false);
  });
});
