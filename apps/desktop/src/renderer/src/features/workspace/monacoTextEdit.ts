import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';

/**
 * Replaces the editor text with `next` as one undoable edit that touches
 * only the changed range, so caret, scroll and folds elsewhere stay put.
 * `caret` (0-based) moves the caret afterwards.
 */
export function applyMinimalEdit(
  editor: monaco.editor.ICodeEditor,
  next: string,
  source: string,
  caret?: { line: number; column: number },
): boolean {
  const model = editor.getModel();
  if (!model) return false;
  const current = model.getValue();
  if (current !== next) {
    const shortest = Math.min(current.length, next.length);
    let start = 0;
    while (start < shortest && current.charCodeAt(start) === next.charCodeAt(start)) start += 1;
    let tail = 0;
    while (
      tail < shortest - start &&
      current.charCodeAt(current.length - 1 - tail) === next.charCodeAt(next.length - 1 - tail)
    ) {
      tail += 1;
    }
    const range = monaco.Range.fromPositions(model.getPositionAt(start), model.getPositionAt(current.length - tail));
    editor.pushUndoStop();
    editor.executeEdits(source, [{ range, text: next.slice(start, next.length - tail) }]);
    editor.pushUndoStop();
  }
  if (caret) {
    const position = { lineNumber: caret.line + 1, column: caret.column + 1 };
    editor.setPosition(position);
    editor.revealPositionInCenterIfOutsideViewport(position);
  }
  return true;
}
