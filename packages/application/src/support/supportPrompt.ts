/**
 * Monthly support appeal (PLAN, interludio Donazioni): shown at the first
 * launch of each new calendar month, never twice in the same month.
 */

/** Calendar month of a date in local time, as `YYYY-MM`. */
export function monthKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}`;
}

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * True when the appeal is due: it was never shown, the saved month is not a
 * valid `YYYY-MM`, or `now` falls in a later month. A clock set back to an
 * earlier month does not show it again.
 */
export function isSupportPromptDue(lastShownMonth: string | null | undefined, now: Date): boolean {
  if (!lastShownMonth || !MONTH_KEY.test(lastShownMonth)) return true;
  return monthKey(now) > lastShownMonth;
}
