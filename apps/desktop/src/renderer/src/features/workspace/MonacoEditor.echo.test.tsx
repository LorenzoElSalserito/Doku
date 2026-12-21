// @vitest-environment jsdom

import { act, render } from '@testing-library/react';
import { ThemeProvider } from '@doku/ui';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MonacoEditor } from './MonacoEditor.js';

const monacoMock = vi.hoisted(() => {
  const domNode = document.createElement('div');
  const state = { text: '', listener: null as null | (() => void) };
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
    setValue: vi.fn((text: string) => {
      state.text = text;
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

const view = (value: string, onChange: (text: string) => void) => (
  <ThemeProvider preference="light">
    <MonacoEditor value={value} onChange={onChange} />
  </ThemeProvider>
);

/** The user types: the editor holds `text` and tells its parent. */
function type(text: string) {
  monacoMock.state.text = text;
  act(() => monacoMock.state.listener?.());
}

describe('MonacoEditor and a value that lags behind typing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    monacoMock.state.text = '- Spesa';
    Object.defineProperty(document, 'fonts', { configurable: true, value: undefined });
  });

  it('does not bring back a text it sent itself, which would move the caret and undo keys', () => {
    const onChange = vi.fn();
    const { rerender } = render(view('- Spesa', onChange));
    type('- Spesa ');
    type('- Spesa /tod');
    expect(onChange).toHaveBeenLastCalledWith('- Spesa /tod');

    // React commits the first key alone, after the editor moved on.
    rerender(view('- Spesa ', onChange));
    expect(monacoMock.editorInstance.setValue).not.toHaveBeenCalled();
    expect(monacoMock.state.text).toBe('- Spesa /tod');

    rerender(view('- Spesa /tod', onChange));
    expect(monacoMock.editorInstance.setValue).not.toHaveBeenCalled();
  });

  it('still takes a text from outside: another note, a reload, an earlier text once caught up', () => {
    const onChange = vi.fn();
    const { rerender } = render(view('- Spesa', onChange));
    type('- Spesa x');
    rerender(view('- Spesa x', onChange));

    rerender(view('# Other note', onChange));
    expect(monacoMock.editorInstance.setValue).toHaveBeenLastCalledWith('# Other note');

    // Once the parent has caught up, the texts sent before are no longer echoes.
    rerender(view('- Spesa x', onChange));
    expect(monacoMock.editorInstance.setValue).toHaveBeenLastCalledWith('- Spesa x');
  });

  it('forgets old texts when the parent never takes them', () => {
    const onChange = vi.fn();
    const { rerender } = render(view('- Spesa', onChange));
    type('- Spesa 0');
    for (let i = 1; i <= 40; i += 1) type(`- Spesa ${i}`);
    rerender(view('- Spesa 0', onChange));
    expect(monacoMock.editorInstance.setValue).toHaveBeenLastCalledWith('- Spesa 0');
  });

  it('takes a text sent for the note before, once another note is shown', () => {
    const onChange = vi.fn();
    const view2 = (value: string, documentKey: string) => (
      <ThemeProvider preference="light">
        <MonacoEditor value={value} documentKey={documentKey} onChange={onChange} />
      </ThemeProvider>
    );
    const { rerender } = render(view2('- Spesa', 'a'));
    // A key and its undo in one batch: the value never moved, the echo stays.
    type('- Spesa x');
    type('- Spesa');
    // Another note whose text happens to be that echo.
    rerender(view2('- Spesa x', 'b'));
    expect(monacoMock.editorInstance.setValue).toHaveBeenLastCalledWith('- Spesa x');
  });
});

