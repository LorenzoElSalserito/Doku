/**
 * Tasks in the editor (PRD V2.8.3): Ctrl/Cmd+Enter cycles the marker of the
 * block under each caret (`TODO → DOING → DONE → none`), and markers,
 * priorities and date lines get a quiet colour. The text never changes
 * shape: decorations are inline classes only.
 */
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import {
  blockAtLine,
  cycleTaskLine,
  isTaskClosed,
  joinTextLines,
  parseOutline,
  readTaskLine,
  taskStatus,
  type Outline,
  type TaskWorkflow,
} from '@doku/domain';
import { applyMinimalEdit } from '../workspace/monacoTextEdit.js';

export interface EditorTaskSource {
  workflow: TaskWorkflow;
}

export interface TaskHandle {
  refresh: () => void;
  /** Cycles the task under the caret(s); false when nothing changed. */
  cycle: () => boolean;
  dispose: () => void;
}

const PRIORITY_RE = /\[#([ABC])\]/g;
const PLANNING_RE = /(?:SCHEDULED|DEADLINE):[ \t]*<[^>\n]*>/g;

/** The line that holds the task marker for a caret on `line`: the block's first line. */
function headLine(outline: Outline, line: number): number {
  const item = blockAtLine(outline, line);
  if (item) return item.startLine;
  return outline.looseBlocks.find((block) => block.startLine <= line && line <= block.endLine)?.startLine ?? line;
}

function inCode(outline: Outline, line: number): boolean {
  return line < outline.bodyStart || (outline.code[line] ?? 0) !== 0;
}

export function attachTasks(
  editor: monaco.editor.IStandaloneCodeEditor,
  getSource: () => EditorTaskSource | null,
): TaskHandle {
  const active = editor.createContextKey<boolean>('dokuTasks', false);
  const decorations = editor.createDecorationsCollection();
  const disposables: monaco.IDisposable[] = [];
  let timer: number | undefined;

  const decorate = () => {
    const model = editor.getModel();
    if (!model || !getSource()) {
      decorations.clear();
      return;
    }
    const outline = parseOutline(model.getValue());
    const next: monaco.editor.IModelDeltaDecoration[] = [];
    const add = (line: number, from: number, to: number, className: string) =>
      next.push({ range: new monaco.Range(line + 1, from + 1, line + 1, to + 1), options: { inlineClassName: className } });
    outline.lines.forEach(({ text }, line) => {
      if (inCode(outline, line)) return;
      const task = readTaskLine(text);
      if (task.marker && !task.checkbox) {
        const end = task.textStart + task.marker.length;
        add(line, task.textStart, end, `doku-task-marker doku-task-marker--${taskStatus(task.marker)}`);
        if (isTaskClosed(task.marker) && task.markerEnd < text.length) {
          add(line, task.markerEnd, text.length, 'doku-task-closed');
        }
      }
      for (const match of text.matchAll(PRIORITY_RE)) {
        const at = match.index ?? 0;
        add(line, at, at + match[0].length, `doku-task-priority doku-task-priority--${match[1]!.toLowerCase()}`);
      }
      for (const match of text.matchAll(PLANNING_RE)) {
        const at = match.index ?? 0;
        add(line, at, at + match[0].length, 'doku-task-planning');
      }
    });
    decorations.set(next);
  };

  const schedule = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(decorate, 120);
  };

  const cycle = (): boolean => {
    const source = getSource();
    const model = editor.getModel();
    const selections = editor.getSelections();
    if (!source || !model || !selections) return false;
    const text = model.getValue();
    const outline = parseOutline(text);
    const lines = outline.lines.map((line) => ({ ...line }));
    const heads = new Set<number>();
    for (const selection of selections) {
      for (let line = selection.startLineNumber - 1; line <= selection.endLineNumber - 1; line += 1) {
        if (!inCode(outline, line)) heads.add(headLine(outline, line));
      }
    }
    let changed = false;
    let caretShift = 0;
    const caret = editor.getPosition();
    for (const line of heads) {
      const before = lines[line]!.text;
      const after = cycleTaskLine(before, source.workflow);
      if (after === null || after === before) continue;
      lines[line]!.text = after;
      changed = true;
      if (caret && caret.lineNumber - 1 === line) caretShift = after.length - before.length;
    }
    if (!changed) return false;
    const next = joinTextLines(lines);
    const caretAt = caret
      ? { line: caret.lineNumber - 1, column: Math.max(0, caret.column - 1 + caretShift) }
      : undefined;
    return applyMinimalEdit(editor, next, 'doku-tasks', selections.length === 1 ? caretAt : undefined);
  };

  disposables.push(
    editor.addAction({
      id: 'doku.tasks.cycle',
      label: 'Cycle task',
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
      precondition: 'dokuTasks && editorTextFocus && !suggestWidgetVisible && !editorReadonly',
      run: () => {
        cycle();
      },
    }),
    editor.onDidChangeModelContent(schedule),
    editor.onDidChangeModel(() => decorate()),
  );

  const refresh = () => {
    active.set(Boolean(getSource()));
    decorate();
  };
  refresh();

  return {
    refresh,
    cycle,
    dispose: () => {
      window.clearTimeout(timer);
      active.reset();
      decorations.clear();
      for (const disposable of disposables) disposable.dispose();
    },
  };
}
