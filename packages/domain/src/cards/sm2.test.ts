import { describe, expect, it } from 'vitest';
import { INITIAL_EASE, MAX_EASE, MAX_INTERVAL, MIN_EASE, isCardDue, previewIntervals, reviewCard, type CardSchedule } from './sm2';

const DAY = '2026-12-18';

describe('SM-2 review', () => {
  it('a new card answered good comes back tomorrow, then in 6 days, then interval × ease', () => {
    const first = reviewCard(null, 'good', DAY);
    expect(first).toEqual({ repetitions: 1, interval: 1, ease: INITIAL_EASE, due: '2026-12-19', lastReviewed: DAY, lapses: 0 });
    const second = reviewCard(first, 'good', first.due);
    expect(second).toMatchObject({ repetitions: 2, interval: 6, due: '2026-12-25' });
    const third = reviewCard(second, 'good', second.due);
    expect(third).toMatchObject({ repetitions: 3, interval: 15, due: '2027-01-09' });
  });

  it('easy raises the ease and hard lowers it; the ease never goes under 1.3', () => {
    expect(reviewCard(null, 'easy', DAY).ease).toBe(2.6);
    expect(reviewCard(null, 'hard', DAY).ease).toBe(2.36);
    let state: CardSchedule | null = null;
    for (let i = 0; i < 20; i += 1) state = reviewCard(state, 'hard', DAY);
    expect(state!.ease).toBe(MIN_EASE);
  });

  it('a forgotten card starts over tomorrow and counts a lapse only once learnt', () => {
    const fresh = reviewCard(null, 'again', DAY);
    expect(fresh).toMatchObject({ repetitions: 0, interval: 1, due: '2026-12-19', lapses: 0, ease: 1.96 });
    const learnt = reviewCard(reviewCard(null, 'good', DAY), 'good', '2026-12-19');
    const forgotten = reviewCard(learnt, 'again', '2026-12-25');
    expect(forgotten).toMatchObject({ repetitions: 0, interval: 1, due: '2026-12-26', lapses: 1 });
    expect(reviewCard(forgotten, 'good', '2026-12-26')).toMatchObject({ repetitions: 1, interval: 1, lapses: 1 });
  });

  it('a known sequence: good, good, hard, easy, again, good', () => {
    let state: CardSchedule | null = null;
    let day = DAY;
    const intervals: number[] = [];
    for (const grade of ['good', 'good', 'hard', 'easy', 'again', 'good'] as const) {
      state = reviewCard(state, grade, day);
      intervals.push(state.interval);
      day = state.due;
    }
    expect(intervals).toEqual([1, 6, 14, 34, 1, 1]);
    expect(state!.ease).toBe(1.92);
  });

  it('due when never reviewed or when its day has come, across months and years', () => {
    expect(isCardDue(null, DAY)).toBe(true);
    const state = reviewCard(null, 'good', '2026-12-31');
    expect(state.due).toBe('2027-01-01');
    expect(isCardDue(state, '2026-12-31')).toBe(false);
    expect(isCardDue(state, '2027-01-01')).toBe(true);
    expect(isCardDue(state, '2027-02-01')).toBe(true);
  });

  it('previews the interval of each answer', () => {
    const learnt = reviewCard(reviewCard(null, 'good', DAY), 'good', '2026-12-19');
    expect(previewIntervals(learnt, '2026-12-25')).toEqual({ again: 1, hard: 14, good: 15, easy: 16 });
  });

  it('keeps the ease and the interval within bounds after a long run of Easy answers', () => {
    let state: CardSchedule | null = null;
    for (let i = 0; i < 120; i += 1) state = reviewCard(state, 'easy', DAY);
    expect(state!.ease).toBe(MAX_EASE);
    expect(state!.interval).toBe(MAX_INTERVAL);
    expect(state!.due).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
