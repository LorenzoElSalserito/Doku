/**
 * Date words of queries (PRD V2.10.1, V2.10.2): `today`, `tomorrow`,
 * `yesterday`, `+7d`, `-1w`, `+2m`, `+1y`, `start-of-week`, `end-of-month`,
 * ISO dates and `[[2026-10-01]]`. Calendar dates only, no hours.
 */
import { addDays, isoDate, parseIsoDate, weekdayOf, type IsoDate } from '../tasks/dates';

// Up to 999 units: a year past 9999 would no longer sort as an ISO date.
const OFFSET_RE = /^([+-])(\d{1,3})([dwmy])$/;
const LINK_RE = /^\[\[(.+)\]\]$/;

function addMonths(iso: IsoDate, months: number): IsoDate {
  const date = parseIsoDate(iso)!;
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, last));
  return isoDate(date);
}

function monthEdge(iso: IsoDate, end: boolean): IsoDate {
  const date = parseIsoDate(iso)!;
  const edge = end ? new Date(date.getFullYear(), date.getMonth() + 1, 0, 12) : new Date(date.getFullYear(), date.getMonth(), 1, 12);
  return isoDate(edge);
}

/** The ISO date `expr` stands for on `today`, or null when it is not a date word. */
export function resolveDateExpr(expr: string, today: IsoDate, weekStart = 1): IsoDate | null {
  let text = expr.trim();
  const link = LINK_RE.exec(text);
  if (link) text = link[1]!.trim();
  const word = text.toLowerCase();
  switch (word) {
    case 'today':
    case 'now':
      return today;
    case 'tomorrow':
      return addDays(today, 1);
    case 'yesterday':
      return addDays(today, -1);
    case 'start-of-week':
      return addDays(today, -((weekdayOf(today) - weekStart + 7) % 7));
    case 'end-of-week':
      return addDays(today, 6 - ((weekdayOf(today) - weekStart + 7) % 7));
    case 'start-of-month':
      return monthEdge(today, false);
    case 'end-of-month':
      return monthEdge(today, true);
    case 'start-of-year':
      return `${today.slice(0, 4)}-01-01`;
    case 'end-of-year':
      return `${today.slice(0, 4)}-12-31`;
  }
  const offset = OFFSET_RE.exec(word);
  if (offset) {
    const n = Number(offset[2]) * (offset[1] === '-' ? -1 : 1);
    switch (offset[3]) {
      case 'd':
        return addDays(today, n);
      case 'w':
        return addDays(today, n * 7);
      case 'm':
        return addMonths(today, n);
      default:
        return addMonths(today, n * 12);
    }
  }
  // A date-time value keeps its day.
  const iso = /^\d{4}-\d{2}-\d{2}/.exec(text)?.[0];
  return iso && parseIsoDate(iso) ? iso : null;
}

/** True when `expr` is a relative date word (not a plain date). */
export function isRelativeDateWord(expr: string): boolean {
  const word = expr.trim().toLowerCase();
  return OFFSET_RE.test(word) || /^(today|now|tomorrow|yesterday|(start|end)-of-(week|month|year))$/.test(word);
}
