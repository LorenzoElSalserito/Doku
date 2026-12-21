/**
 * Word diff for the note history (PRD V2.16): two versions of a note side by side, line by line,
 * with the changed words marked. Lines are matched first (Myers), then the words of each changed
 * line pair; past a budget of edits a block is shown as replaced whole, so a huge or totally
 * different note never stalls the view.
 */

export type DiffOp = 'equal' | 'delete' | 'insert';

/** A piece of a line; `changed` marks the words that differ from the other side. */
export interface DiffSegment {
  text: string;
  changed: boolean;
}

/** One row of the two columns; a side is null when the line exists only on the other one. */
export interface DiffRow {
  kind: 'same' | 'changed' | 'removed' | 'added';
  left: DiffSegment[] | null;
  right: DiffSegment[] | null;
  /** 1-based line numbers on each side. */
  leftLine: number | null;
  rightLine: number | null;
}

export interface TextDiff {
  rows: DiffRow[];
  /** Lines only in the old version / only in the new one (a changed line counts in both). */
  removed: number;
  added: number;
}

// Myers keeps a trace that grows with the square of the edits: past this many, the note was
// rewritten rather than edited, and is shown as such.
const LINE_BUDGET = 1500;
const WORD_BUDGET = 400;
// Each edit step walks the whole changed stretch: past this much work (a long note with many
// edits), it is shown as rewritten too, so the view stays responsive.
const LINE_WORK = 20_000_000;

/**
 * The edits that turn `a` into `b` (Myers), or null when they would pass `budget` edits, or
 * `work` steps (edits times the length of the stretch between the common start and end).
 */
export function diffSequences<T>(
  a: readonly T[],
  b: readonly T[],
  budget = Number.POSITIVE_INFINITY,
  work = Number.POSITIVE_INFINITY,
): DiffOp[] | null {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }
  const head: DiffOp[] = Array.from({ length: start }, () => 'equal');
  const tail: DiffOp[] = Array.from({ length: a.length - endA }, () => 'equal');
  const stretch = endA - start + (endB - start);
  const middle = myers(a.slice(start, endA), b.slice(start, endB), Math.min(budget, Math.floor(work / Math.max(1, stretch))));
  return middle ? [...head, ...middle, ...tail] : null;
}

function myers<T>(a: readonly T[], b: readonly T[], budget: number): DiffOp[] | null {
  const n = a.length;
  const m = b.length;
  if (n === 0) return Array.from({ length: m }, () => 'insert');
  if (m === 0) return Array.from({ length: n }, () => 'delete');
  const max = n + m;
  const offset = max;
  const v = new Int32Array(2 * max + 2);
  const trace: Int32Array[] = [];
  for (let d = 0; d <= max; d += 1) {
    if (d > budget) return null;
    trace.push(v.slice(offset - d, offset + d + 1));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[offset + k - 1]! < v[offset + k + 1]!) ? v[offset + k + 1]! : v[offset + k - 1]! + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x += 1;
        y += 1;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) return backtrack(trace, n, m, d);
    }
  }
  return null;
}

function backtrack(trace: Int32Array[], n: number, m: number, last: number): DiffOp[] {
  const ops: DiffOp[] = [];
  let x = n;
  let y = m;
  for (let d = last; d > 0; d -= 1) {
    const v = trace[d]!; // values of step d-1 were saved at the start of step d: indices -d..d
    const at = (k: number) => v[k + d]!;
    const k = x - y;
    const prevK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const prevX = at(prevK);
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      ops.push('equal');
      x -= 1;
      y -= 1;
    }
    ops.push(x === prevX ? 'insert' : 'delete');
    x = prevX;
    y = prevY;
  }
  while (x > 0 && y > 0) {
    ops.push('equal');
    x -= 1;
    y -= 1;
  }
  return ops.reverse();
}

/** A word (letters, digits, accents), a run of spaces, an emoji sequence or one other sign. */
const TOKEN = /[\p{L}\p{N}\p{M}_]+|\s+|\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?)*|[^]/gu;

/** Words, spaces and signs of a line (any script; accents and emoji sequences stay whole). */
export function wordTokens(line: string): string[] {
  return line.match(TOKEN) ?? [];
}

function splitLines(text: string): string[] {
  return text.replace(/\r\n?/g, '\n').split('\n');
}

/** Words of `left` and `right` that differ, as segments of each side. */
function wordDiff(left: string, right: string): { left: DiffSegment[]; right: DiffSegment[] } {
  const a = wordTokens(left);
  const b = wordTokens(right);
  const ops = diffSequences(a, b, WORD_BUDGET);
  if (!ops) return { left: [{ text: left, changed: true }], right: [{ text: right, changed: true }] };
  const out = { left: [] as DiffSegment[], right: [] as DiffSegment[] };
  const push = (side: DiffSegment[], text: string, changed: boolean) => {
    const last = side.at(-1);
    if (last && last.changed === changed) last.text += text;
    else side.push({ text, changed });
  };
  let i = 0;
  let j = 0;
  for (const op of ops) {
    if (op === 'equal') {
      push(out.left, a[i++]!, false);
      push(out.right, b[j++]!, false);
    } else if (op === 'delete') push(out.left, a[i++]!, true);
    else push(out.right, b[j++]!, true);
  }
  return out;
}

/** The two-column diff of an old and a new version of a text. */
export function diffTexts(before: string, after: string): TextDiff {
  const a = splitLines(before);
  const b = splitLines(after);
  const lineOps = diffSequences(a, b, LINE_BUDGET, LINE_WORK);
  const rewritten = lineOps === null;
  const ops = lineOps ?? [...a.map((): DiffOp => 'delete'), ...b.map((): DiffOp => 'insert')];
  const rows: DiffRow[] = [];
  let removed = 0;
  let added = 0;
  let i = 0;
  let j = 0;
  let index = 0;
  while (index < ops.length) {
    if (ops[index] === 'equal') {
      rows.push({ kind: 'same', left: [{ text: a[i]!, changed: false }], right: [{ text: b[j]!, changed: false }], leftLine: i + 1, rightLine: j + 1 });
      i += 1;
      j += 1;
      index += 1;
      continue;
    }
    // A run of edits: deleted lines face inserted ones, the rest stand alone.
    const gone: number[] = [];
    const come: number[] = [];
    while (index < ops.length && ops[index] !== 'equal') {
      if (ops[index] === 'delete') gone.push(i++);
      else come.push(j++);
      index += 1;
    }
    removed += gone.length;
    added += come.length;
    for (let pair = 0; pair < Math.max(gone.length, come.length); pair += 1) {
      const from = gone[pair];
      const to = come[pair];
      if (from !== undefined && to !== undefined) {
        // A rewritten note is not compared word by word: every line changed.
        const words = rewritten ? { left: [{ text: a[from]!, changed: true }], right: [{ text: b[to]!, changed: true }] } : wordDiff(a[from]!, b[to]!);
        rows.push({ kind: 'changed', left: words.left, right: words.right, leftLine: from + 1, rightLine: to + 1 });
      } else if (from !== undefined) {
        rows.push({ kind: 'removed', left: [{ text: a[from]!, changed: true }], right: null, leftLine: from + 1, rightLine: null });
      } else {
        rows.push({ kind: 'added', left: null, right: [{ text: b[to!]!, changed: true }], leftLine: null, rightLine: to! + 1 });
      }
    }
  }
  return { rows, removed, added };
}
