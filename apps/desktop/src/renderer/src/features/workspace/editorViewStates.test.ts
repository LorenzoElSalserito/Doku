import { describe, expect, it, vi } from 'vitest';
import type * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { moveViewState, rememberViewState, restoreViewState } from './editorViewStates.js';

const editorAt = (line: number) => {
  const view = { line };
  const restoreViewState = vi.fn();
  return { view, restoreViewState, editor: { saveViewState: () => view, restoreViewState } as unknown as monaco.editor.ICodeEditor };
};

describe('the view of a note the editor left', () => {
  it('brings caret and scroll back also when its folds were not settled, and says so', () => {
    const left = editorAt(9);
    rememberViewState('quick.md', left.editor, false);
    expect(restoreViewState('quick.md', left.editor)).toBe(false);
    expect(left.restoreViewState).toHaveBeenCalledWith(left.view);

    rememberViewState('quick.md', left.editor, true);
    expect(restoreViewState('quick.md', left.editor)).toBe(true);
  });

  it('follows a renamed note, and knows nothing of one never shown', () => {
    const left = editorAt(3);
    rememberViewState('before.md', left.editor, true);
    moveViewState('before.md', 'after.md');
    expect(restoreViewState('after.md', left.editor)).toBe(true);
    left.restoreViewState.mockClear();
    expect(restoreViewState('before.md', left.editor)).toBe(false);
    expect(left.restoreViewState).not.toHaveBeenCalled();
  });
});
