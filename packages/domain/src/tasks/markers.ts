/**
 * Task markers on a line (PRD V2.8.3): Logseq words (`TODO`, `DOING`, …) and
 * GFM checkboxes (`- [ ]`, `- [x]`) are one model. These functions read and
 * rewrite only the head of the block's first line, so the rest of the text,
 * its priority and its dates stay as written.
 */
import type { TaskMarker } from '../vault/types';

/** What a marker means, whatever family it comes from. */
export type TaskStatus = 'open' | 'active' | 'waiting' | 'done' | 'canceled';

/**
 * Preferred workflow (Logseq `:preferred-workflow`): the marker a plain block
 * gets with Ctrl/Cmd+Enter. Both cycles are always recognised.
 */
export type TaskWorkflow = 'todo' | 'now';

const STATUS: Record<TaskMarker, TaskStatus> = {
  TODO: 'open',
  LATER: 'open',
  DOING: 'active',
  NOW: 'active',
  'IN-PROGRESS': 'active',
  WAITING: 'waiting',
  DONE: 'done',
  CANCELED: 'canceled',
  CANCELLED: 'canceled',
};

export function taskStatus(marker: TaskMarker): TaskStatus {
  return STATUS[marker];
}

/** Whether a task with this marker counts as finished (done or canceled). */
export function isTaskClosed(marker: TaskMarker): boolean {
  const status = taskStatus(marker);
  return status === 'done' || status === 'canceled';
}

/** Next marker with Ctrl/Cmd+Enter; null removes the marker. */
const NEXT: Record<TaskMarker, TaskMarker | null> = {
  TODO: 'DOING',
  DOING: 'DONE',
  LATER: 'NOW',
  NOW: 'DONE',
  'IN-PROGRESS': 'DONE',
  WAITING: 'DOING',
  DONE: null,
  CANCELED: null,
  CANCELLED: null,
};

const START: Record<TaskWorkflow, TaskMarker> = { todo: 'TODO', now: 'LATER' };

const LIST_HEAD_RE = /^([ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+)/;
const QUOTE_HEAD_RE = /^((?:[ \t]*>[ \t]?)+)/;
const CHECKBOX_RE = /^\[([ xX])\](?=[ \t]|$)/;
const MARKER_RE = /^(TODO|DOING|DONE|LATER|NOW|WAITING|IN-PROGRESS|CANCELED|CANCELLED)(?=[ \t]|$)/;
const BLANKS_RE = /^[ \t]*/;

export interface TaskLine {
  /** Column where the block text starts (after indentation and list marker). */
  textStart: number;
  /** True when the line is a list item. */
  listItem: boolean;
  marker: TaskMarker | null;
  /** `' '` or `'x'` for a GFM checkbox, else null. */
  checkbox: ' ' | 'x' | null;
  /** End column of the marker or checkbox and the spaces after it. */
  markerEnd: number;
}

/** Length of the spaces and tabs at `from`. */
function blanksAt(line: string, from: number): number {
  return BLANKS_RE.exec(line.slice(from))![0].length;
}

/** Reads the task head of a line; `marker` and `checkbox` are null on a plain line. */
export function readTaskLine(line: string): TaskLine {
  const quote = QUOTE_HEAD_RE.exec(line)?.[0].length ?? 0;
  const head = LIST_HEAD_RE.exec(line.slice(quote));
  const listItem = head !== null;
  const textStart = quote + (head ? head[1]!.length : blanksAt(line, quote));
  const rest = line.slice(textStart);
  const box = listItem ? CHECKBOX_RE.exec(rest) : null;
  if (box) {
    const end = textStart + box[0].length;
    return {
      textStart,
      listItem,
      marker: box[1] === ' ' ? 'TODO' : 'DONE',
      checkbox: box[1] === ' ' ? ' ' : 'x',
      markerEnd: end + blanksAt(line, end),
    };
  }
  const word = MARKER_RE.exec(rest);
  if (!word) return { textStart, listItem, marker: null, checkbox: null, markerEnd: textStart };
  const end = textStart + word[0].length;
  return { textStart, listItem, marker: word[1] as TaskMarker, checkbox: null, markerEnd: end + blanksAt(line, end) };
}

/** The line with its marker or checkbox replaced by `head`. */
function withHead(line: string, task: TaskLine, head: string): string {
  const rest = line.slice(task.markerEnd);
  return line.slice(0, task.textStart) + (rest === '' ? head : `${head} ${rest}`);
}

/**
 * Ctrl/Cmd+Enter (PRD V2.8.3): `TODO → DOING → DONE → none`, `LATER → NOW →
 * DONE → none`; a checkbox toggles; a plain block gets the workflow's first
 * marker. Returns null for a blank line.
 */
export function cycleTaskLine(line: string, workflow: TaskWorkflow = 'todo'): string | null {
  const task = readTaskLine(line);
  if (task.checkbox) return withHead(line, task, task.checkbox === ' ' ? '[x]' : '[ ]');
  if (!task.marker) {
    const text = line.slice(task.textStart);
    // A blank line or an ATX heading outside a list is not a block that can hold a task.
    if (!task.listItem && (text.trim() === '' || /^#{1,6}(?:[ \t]|$)/.test(text))) return null;
    return withHead(line, task, START[workflow]);
  }
  const next = NEXT[task.marker];
  if (next) return withHead(line, task, next);
  return line.slice(0, task.textStart) + line.slice(task.markerEnd);
}

/**
 * Marks a task done or open again (checkbox in the preview, Agenda): a
 * checkbox becomes `[x]`/`[ ]`, a marker `DONE`, or the workflow's first
 * marker when reopened. Returns null when the line is not a task.
 */
export function setTaskLineDone(line: string, done: boolean, workflow: TaskWorkflow = 'todo'): string | null {
  const task = readTaskLine(line);
  if (!task.marker) return null;
  if (task.checkbox) return withHead(line, task, done ? '[x]' : '[ ]');
  if (isTaskClosed(task.marker) === done) return line;
  return withHead(line, task, done ? 'DONE' : START[workflow]);
}
