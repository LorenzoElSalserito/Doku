import { lineEdits } from '@doku/domain';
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

/**
 * Replaces the editor text with `next`, written elsewhere, line by line: the caret stays in its
 * line, the view does not move and undo still works. False when it cannot (the text was rewritten,
 * or has other line ends): the caller sets the whole text.
 */
export function applyLineEdits(editor: monaco.editor.ICodeEditor, next: string, source: string): boolean {
  const model = editor.getModel?.();
  if (!model) return false;
  const eol = model.getEOL();
  const lines = model.getValue().split(eol);
  const edits = lineEdits(lines, next.split(eol));
  if (!edits) return false;

  const endOf = (line: number) => [line, model.getLineMaxColumn(line)] as const;
  const top = editor.getVisibleRanges()[0]?.startLineNumber ?? 1;
  const offset = editor.getScrollTop() - editor.getTopForLineNumber(top);
  editor.pushUndoStop();
  editor.executeEdits(
    source,
    edits.map(({ from, to, lines: added }) => {
      const text = added.join(eol);
      // Whole lines, with the line end before them only when none follows.
      if (to < lines.length) return { range: new monaco.Range(from + 1, 1, to + 1, 1), text: added.length > 0 ? text + eol : '', forceMoveMarkers: true };
      if (from === 0) return { range: new monaco.Range(1, 1, ...endOf(lines.length)), text };
      return { range: new monaco.Range(...endOf(from), ...endOf(lines.length)), text: added.length > 0 ? eol + text : '' };
    }),
  );
  editor.pushUndoStop();
  if (model.getValue() !== next) return false;
  const shift = edits.reduce((sum, { from, to, lines: added }) => (to < top ? sum + added.length - (to - from) : sum), 0);
  if (shift !== 0) editor.setScrollTop(editor.getTopForLineNumber(top + shift) + offset);
  return true;
}
