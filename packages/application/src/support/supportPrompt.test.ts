import { describe, expect, it } from 'vitest';
import { isSupportPromptDue, monthKey } from './supportPrompt.js';

describe('monthly support prompt', () => {
  it('names the local calendar month', () => {
    expect(monthKey(new Date(2026, 0, 31, 23, 59))).toBe('2026-01');
    expect(monthKey(new Date(2026, 11, 1, 0, 0))).toBe('2026-12');
  });

  it('is due when the month changes, once', () => {
    expect(isSupportPromptDue('2026-11', new Date(2026, 11, 1))).toBe(true);
    expect(isSupportPromptDue('2026-12', new Date(2026, 11, 31))).toBe(false);
  });

  it('is due across a year boundary and after months away', () => {
    expect(isSupportPromptDue('2026-12', new Date(2027, 0, 1))).toBe(true);
    expect(isSupportPromptDue('2025-03', new Date(2026, 11, 7))).toBe(true);
  });

  it('is due when it was never shown or the saved month is unreadable', () => {
    expect(isSupportPromptDue(null, new Date(2026, 11, 7))).toBe(true);
    expect(isSupportPromptDue(undefined, new Date(2026, 11, 7))).toBe(true);
    expect(isSupportPromptDue('2026-13', new Date(2026, 11, 7))).toBe(true);
    expect(isSupportPromptDue('dicembre', new Date(2026, 11, 7))).toBe(true);
  });

  it('is not due again when the clock goes back to an earlier month', () => {
    expect(isSupportPromptDue('2027-02', new Date(2026, 11, 7))).toBe(false);
  });
});
