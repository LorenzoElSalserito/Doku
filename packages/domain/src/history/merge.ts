/**
 * Joins two edits of the same text, line by line (a three-way merge): what the person typed and
 * what something else wrote to the file meanwhile (an assistant, a script, another program). Only
 * edits that touch the same lines cannot be joined; the caller decides what to do then.
 */
import { diffSequences } from './diff.js';

// Past this many edits, or this much work, a side was rewritten rather than edited.
const LINE_BUDGET = 1500;
const LINE_WORK = 20_000_000;

/** Lines `from`..`to` of the base (none, for an insertion) become `lines`. */
export interface LineEdit {
  from: number;
  to: number;
  lines: string[];
}

/** The edits that turn `base` into `next`, in order; null when it was rewritten. */
export function lineEdits(base: readonly string[], next: readonly string[]): LineEdit[] | null {
  const ops = diffSequences(base, next, LINE_BUDGET, LINE_WORK);
  if (!ops) return null;
  const edits: LineEdit[] = [];
  let at = 0;
  let taken = 0;
  let open: LineEdit | null = null;
  for (const op of ops) {
    if (op === 'equal') {
      open = null;
      at += 1;
      taken += 1;
      continue;
    }
    if (!open) {
      open = { from: at, to: at, lines: [] };
      edits.push(open);
    }
    if (op === 'delete') {
      at += 1;
      open.to = at;
    } else {
      open.lines.push(next[taken]!);
      taken += 1;
    }
  }
  return edits;
}

const sameEdit = (left: LineEdit, right: LineEdit) =>
  left.from === right.from && left.to === right.to && left.lines.length === right.lines.length && left.lines.every((line, index) => line === right.lines[index]);

/** Both change the same lines, or one writes inside what the other replaces. */
const overlap = (left: LineEdit, right: LineEdit) => left.from < right.to && right.from < left.to;

/** Both insert in the same place. */
const sameSpot = (left: LineEdit, right: LineEdit) => left.from === right.from && left.to === left.from && right.to === right.from;

/**
 * `base` with the edits of both `mine` and `theirs`, or null when they changed the same place in
 * different ways. Lines both added at the end stay both, mine first.
 */
export function mergeTexts(base: string, mine: string, theirs: string): string | null {
  if (mine === theirs || theirs === base) return mine;
  if (mine === base) return theirs;
  const lines = base.split('\n');
  const ours = lineEdits(lines, mine.split('\n'));
  const others = lineEdits(lines, theirs.split('\n'));
  if (!ours || !others) return null;
  const added = others.filter((edit) => !ours.some((own) => sameEdit(own, edit)));
  const last = lines.length - 1;
  if (added.some((edit) => ours.some((own) => overlap(own, edit) || (edit.from < last && sameSpot(own, edit))))) return null;

  // Sorting is stable: at the same place an insertion comes before a replacement, mine before theirs.
  const edits = [...ours, ...added].sort((left, right) => left.from - right.from || left.to - right.to);
  const out: string[] = [];
  let at = 0;
  for (const edit of edits) {
    out.push(...lines.slice(at, edit.from), ...edit.lines);
    at = edit.to;
  }
  return [...out, ...lines.slice(at)].join('\n');
}
