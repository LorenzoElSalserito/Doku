import { describe, expect, it } from 'vitest';
import { snapshotsToPrune } from './policy';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 11, 19, 12, 0, 0);
const at = (ago: number, id = `s${ago}`) => ({ id, time: NOW - ago });

describe('history policy', () => {
  it('keeps one a minute for ten minutes and one every ten minutes for the hour, the oldest of each', () => {
    const opened = at(5 * MIN + 50_000, 'opened');
    const list = [at(10_000, 'newest'), at(5 * MIN + 20_000, 'typing'), opened, at(9 * MIN), at(25 * MIN), at(28 * MIN), at(59 * MIN)];
    const pruned = snapshotsToPrune(list, NOW);
    // The note as it was opened outlives the autosaves of the same minute.
    expect(pruned).toContain('typing');
    expect(pruned).not.toContain('opened');
    expect(pruned).not.toContain('newest');
    expect(pruned).toContain(`s${25 * MIN}`);
    expect(pruned).toHaveLength(2);
  });

  it('keeps one an hour for the last day and one a day after', () => {
    const list = [at(MIN), at(2 * HOUR + 10 * MIN), at(2 * HOUR + 20 * MIN), at(3 * DAY + HOUR), at(3 * DAY + 2 * HOUR), at(5 * DAY)];
    const pruned = snapshotsToPrune(list, NOW);
    expect(pruned).toContain(`s${2 * HOUR + 10 * MIN}`);
    expect(pruned).not.toContain(`s${2 * HOUR + 20 * MIN}`);
    expect(pruned).toHaveLength(2);
  });

  it('keeps an afternoon of autosaves under the limit without losing last week', () => {
    const autosaves = Array.from({ length: 4 * 60 * 20 }, (_, i) => at(i * 3_000, `a${i}`));
    const older = Array.from({ length: 7 }, (_, i) => at((i + 1) * DAY + 3 * HOUR, `d${i}`));
    const pruned = new Set(snapshotsToPrune([...autosaves, ...older], NOW));
    expect(autosaves.length + older.length - pruned.size).toBeLessThanOrEqual(100);
    for (const day of older) expect(pruned.has(day.id)).toBe(false);
  });

  it('drops what is past the age limit or the count, but never the newest', () => {
    expect(snapshotsToPrune([at(40 * DAY), at(31 * DAY), at(2 * DAY)], NOW)).toEqual([`s${31 * DAY}`, `s${40 * DAY}`]);
    const many = Array.from({ length: 10 }, (_, i) => at(i * MIN));
    expect(snapshotsToPrune(many, NOW, { maxPerNote: 3, maxAgeDays: 30 })).toEqual(many.slice(3).map((item) => item.id));
    expect(snapshotsToPrune(many, NOW, { maxPerNote: 0, maxAgeDays: 0 })).toHaveLength(9);
    expect(snapshotsToPrune([], NOW)).toEqual([]);
  });
});

describe('history settings', () => {
  it('reads the limits and the automatic commit from the vault config, with defaults', async () => {
    const { parseHistorySettings } = await import('./policy');
    expect(parseHistorySettings(null)).toEqual({ limits: { maxPerNote: 100, maxAgeDays: 30 }, autoCommitMinutes: 0 });
    expect(parseHistorySettings('{"history":{"keep":10,"days":7},"git":{"autoCommitMinutes":15}}')).toEqual({
      limits: { maxPerNote: 10, maxAgeDays: 7 },
      autoCommitMinutes: 15,
    });
    expect(parseHistorySettings('{"history":{"keep":0,"days":"x"},"git":{"autoCommitMinutes":2}}')).toEqual({
      limits: { maxPerNote: 100, maxAgeDays: 30 },
      autoCommitMinutes: 5,
    });
    expect(parseHistorySettings('not json').autoCommitMinutes).toBe(0);
  });
});
