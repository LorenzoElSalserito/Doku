/**
 * Dates as the user reads them, from the app language through `Intl`: no
 * date words in the dictionaries. ISO dates are local calendar days.
 */
import { daysBetween, parseIsoDate, type IsoDate } from '@doku/domain';

/** "Thursday 17 December 2026" in the app language. */
export function longDate(iso: IsoDate, language: string): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

/** "17 Dec" (the year only when it is not the current one). */
export function shortDate(iso: IsoDate, language: string, today: IsoDate): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  const sameYear = iso.slice(0, 4) === today.slice(0, 4);
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) }).format(date);
}

/** "today", "tomorrow", "in 3 days", "2 days ago" in the app language. */
export function relativeDay(iso: IsoDate, today: IsoDate, language: string): string {
  const days = daysBetween(today, iso);
  return new Intl.RelativeTimeFormat(language, { numeric: 'auto' }).format(days, 'day');
}

/** "December 2026". */
export function monthTitle(year: number, month: number, language: string): string {
  return new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }).format(new Date(year, month, 1, 12));
}

/** Narrow weekday names starting from `weekStart` (0 Sunday, 1 Monday), with their long names. */
export function weekdayNames(language: string, weekStart: 0 | 1): { short: string; long: string }[] {
  const short = new Intl.DateTimeFormat(language, { weekday: 'narrow' });
  const long = new Intl.DateTimeFormat(language, { weekday: 'long' });
  // 2026-11-01 is a Sunday.
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2026, 10, 1 + ((index + weekStart) % 7), 12);
    return { short: short.format(date), long: long.format(date) };
  });
}

interface WeekInfoLocale {
  weekInfo?: { firstDay?: number };
  getWeekInfo?: () => { firstDay?: number };
}

/** First day of the week for the language: Sunday where the locale says so, else Monday. */
export function weekStartOf(language: string): 0 | 1 {
  try {
    const locale = new Intl.Locale(language) as Intl.Locale & WeekInfoLocale;
    const info = locale.getWeekInfo?.() ?? locale.weekInfo;
    return info?.firstDay === 7 ? 0 : 1;
  } catch {
    return 1;
  }
}
