/**
 * Owns: caret, selection, scroll and folds of the documents the editor showed,
 *   by document key: coming back to a tab, or the editor drawn again, finds
 *   them where they were instead of at the top of the text.
 * Exposes: remember, restore and move them; `showViewOf`, which also tells a
 *   renamed note from another one.
 * Does not: load Monaco (whoever renames a note may run before the editor).
 */
import type * as monaco from 'monaco-editor/esm/vs/editor/editor.api';

const viewStates = new Map<string, { view: monaco.editor.ICodeEditorViewState; settled: boolean }>();
/** The oldest are forgotten first. */
const MAX_VIEW_STATES = 64;

/** The document in the editor, and the key it takes when its note is renamed. */
let shown: { key: string; renamedTo?: string } | null = null;

// `?.`: Monaco always has these; the editor's test doubles may not.
/** `settled`: its folds are the ones the note was left with. */
export function rememberViewState(key: string | null, editor: monaco.editor.ICodeEditor, settled: boolean): void {
  const view = key === null ? null : editor.saveViewState?.();
  if (!key || !view) return;
  viewStates.delete(key);
  viewStates.set(key, { view, settled });
  if (viewStates.size > MAX_VIEW_STATES) viewStates.delete(viewStates.keys().next().value!);
}

/** False when the folds of `key` were never settled: caret and scroll come back all the same. */
export function restoreViewState(key: string | null, editor: monaco.editor.ICodeEditor): boolean {
  const state = key === null ? undefined : viewStates.get(key);
  if (state) editor.restoreViewState?.(state.view);
  return state?.settled ?? false;
}

/** The note of `from` is now `to`: its view goes with it. */
export function moveViewState(from: string, to: string): void {
  const state = viewStates.get(from);
  if (state) {
    viewStates.delete(from);
    viewStates.set(to, state);
  }
  if (shown?.key === from) shown.renamedTo = to;
}

/** The editor now shows `key` (null: no editor). True when it is the document it already showed, renamed. */
export function showViewOf(key: string | null): boolean {
  const renamed = key !== null && shown?.renamedTo === key;
  shown = key === null ? null : { key };
  return renamed;
}
