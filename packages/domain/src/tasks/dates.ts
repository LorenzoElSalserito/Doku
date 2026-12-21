/**
 * Calendar dates for tasks and journals (PRD V2.7, V2.8.3). Dates are ISO
 * strings (`YYYY-MM-DD`) read in the local time zone: "today" is the user's
 * day, never UTC's. Arithmetic goes through `Date` at local noon, so daylight
 * saving changes never move a date by one.
 */
import { parseOutline, blockAtLine, joinTextLines } from '../blocks/tree';
import type { Outline } from '../blocks/tree';

export type IsoDate = string;
export type PlanningKind = 'SCHEDULED' | 'DEADLINE';

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const DAY_MS = 86_400_000;

function pad(value: number, width = 2): string {
  return String(value).padStart(width, '0');
}

/** The local calendar date of `date`. */
export function isoDate(date: Date): IsoDate {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local noon of an ISO date, or null when the text is not a real date. */
export function parseIsoDate(iso: string): Date | null {
  const match = ISO_RE.exec(iso);
  if (!match) return null;
  const date = new Date(+match[1]!, +match[2]! - 1, +match[3]!, 12);
  return isoDate(date) === iso ? date : null;
}

function noon(iso: IsoDate): Date {
  const date = parseIsoDate(iso);
  if (!date) throw new RangeError(`Not an ISO date: ${iso}`);
  return date;
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  const date = noon(iso);
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((noon(to).getTime() - noon(from).getTime()) / DAY_MS);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(iso: IsoDate): number {
  return noon(iso).getDay();
}

/** The Logseq stamp: `<2026-11-03 Tue>`, with `14:00` when a time is given. */
export function logseqStamp(iso: IsoDate, time?: string | null): string {
  return `<${iso} ${WEEKDAYS[weekdayOf(iso)]}${time ? ` ${time}` : ''}>`;
}

/**
 * A month as weeks of seven days for a calendar grid: `null` pads the days
 * of the neighbouring months. `weekStart` is 0 for Sunday, 1 for Monday.
 */
export function monthGrid(year: number, month: number, weekStart: 0 | 1 = 1): (IsoDate | null)[][] {
  const first = new Date(year, month, 1, 12);
  const days = new Date(year, month + 1, 0, 12).getDate();
  const lead = (first.getDay() - weekStart + 7) % 7;
  const cells: (IsoDate | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= days; day += 1) cells.push(isoDate(new Date(year, month, day, 12)));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (IsoDate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

const PLANNING_LINE_RE = /^([ \t>]*)(?:(SCHEDULED|DEADLINE):[ \t]*<[^>\n]*>[ \t]*)+$/;

/**
 * A `SCHEDULED:`/`DEADLINE:` stamp: kind, ISO date, and the time or repeater
 * after the weekday. Global: reset `lastIndex` before an `exec` loop.
 */
export const PLANNING_STAMP_RE = /(SCHEDULED|DEADLINE):[ \t]*<(\d{4}-\d{2}-\d{2})(?:[ \t]+[A-Za-z]{2,3})?([^>\n]*)>/g;

/** The `SCHEDULED:`/`DEADLINE:` stamps of a planning line, in order. */
function readStamps(line: string): { kind: PlanningKind; iso: IsoDate; rest: string }[] {
  return [...line.matchAll(PLANNING_STAMP_RE)].map((m) => ({ kind: m[1] as PlanningKind, iso: m[2]!, rest: m[3] ?? '' }));
}

/** Where a block's planning line goes, and the one it already has. */
function planningTarget(outline: Outline, line: number): { after: number; indent: string; existing: number | null } {
  const block = blockAtLine(outline, line);
  if (block) {
    for (let ln = block.startLine + 1; ln <= block.endLine; ln += 1) {
      if (PLANNING_LINE_RE.test(outline.lines[ln]!.text)) return { after: ln, indent: '', existing: ln };
    }
    return { after: block.startLine, indent: ' '.repeat(block.contentStart), existing: null };
  }
  const next = outline.lines[line + 1]?.text;
  if (next !== undefined && PLANNING_LINE_RE.test(next)) return { after: line + 1, indent: '', existing: line + 1 };
  const indent = /^[ \t>]*/.exec(outline.lines[line]?.text ?? '')?.[0] ?? '';
  return { after: line, indent, existing: null };
}

/**
 * Sets or clears the `SCHEDULED`/`DEADLINE` date of the block at `line`, on
 * the line right after its first line, as Logseq writes it. A time or a
 * repeater after the date is kept. Returns the new text and the planning
 * line (null when the planning line was removed).
 */
export function setPlanning(
  text: string,
  line: number,
  kind: PlanningKind,
  iso: IsoDate | null,
): { text: string; line: number | null } {
  const outline = parseOutline(text);
  if (line < 0 || line >= outline.lines.length) return { text, line: null };
  const target = planningTarget(outline, line);
  const lines = outline.lines.map((item) => ({ ...item }));
  if (target.existing !== null) {
    const current = lines[target.existing]!;
    const indent = PLANNING_LINE_RE.exec(current.text)?.[1] ?? '';
    const written = readStamps(current.text);
    const stamps = written.filter((stamp) => stamp.kind !== kind);
    if (iso) stamps.push({ kind, iso, rest: written.find((stamp) => stamp.kind === kind)?.rest ?? '' });
    stamps.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'SCHEDULED' ? -1 : 1));
    if (stamps.length === 0) {
      // Drop the line: its terminator goes with it.
      const removed = lines.splice(target.existing, 1)[0]!;
      if (target.existing === lines.length) lines[lines.length - 1]!.eol = removed.eol;
      return { text: joinTextLines(lines), line: null };
    }
    current.text = indent + stamps.map((stamp) => `${stamp.kind}: ${logseqStamp(stamp.iso, stamp.rest.trim())}`).join(' ');
    return { text: joinTextLines(lines), line: target.existing };
  }
  if (!iso) return { text, line: null };
  const after = lines[target.after]!;
  const inserted = { text: `${target.indent}${kind}: ${logseqStamp(iso)}`, eol: after.eol || outline.eol };
  if (after.eol === '') after.eol = outline.eol;
  if (inserted.eol === after.eol && target.after === lines.length - 1) inserted.eol = '';
  lines.splice(target.after + 1, 0, inserted);
  return { text: joinTextLines(lines), line: target.after + 1 };
}
