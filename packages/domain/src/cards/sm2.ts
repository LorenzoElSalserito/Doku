/**
 * Spaced repetition (PRD V2.12): SM-2 with Logseq's starting values — ease
 * 2.5, first intervals 1 and 6 days — and four answers. Pure: the review
 * state lives in `.doku/cards.json`, never in the note.
 */
import { addDays, daysBetween, type IsoDate } from '../tasks/dates';

/** The four answers of a review, worst to best. */
export type CardGrade = 'again' | 'hard' | 'good' | 'easy';

export const CARD_GRADES: readonly CardGrade[] = ['again', 'hard', 'good', 'easy'];

/** SM-2 quality (0–5) of each answer. */
const QUALITY: Record<CardGrade, number> = { again: 1, hard: 3, good: 4, easy: 5 };

export const INITIAL_EASE = 2.5;
export const MIN_EASE = 1.3;
/** Upper bounds that keep a long run of Easy answers a valid date: 10 for the ease, a century for the interval. */
export const MAX_EASE = 10;
export const MAX_INTERVAL = 36_500;

/** Where a card stands after its last review. */
export interface CardSchedule {
  /** Successful reviews in a row (0 after a forgotten card). */
  repetitions: number;
  /** Days until the next review. */
  interval: number;
  ease: number;
  /** Next review day. */
  due: IsoDate;
  lastReviewed: IsoDate;
  /** Times the card was forgotten after having been learnt. */
  lapses: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * The schedule after answering `grade` on `today`; `previous` is null for a
 * new card. Forgotten (and new cards answered "again") come back tomorrow
 * and start over; the others follow SM-2: 1 day, 6 days, then the last
 * interval times the ease. The ease moves with every answer, never below 1.3.
 */
export function reviewCard(
  previous: CardSchedule | null,
  grade: CardGrade,
  today: IsoDate,
): CardSchedule {
  const quality = QUALITY[grade];
  const ease = previous?.ease ?? INITIAL_EASE;
  const nextEase = Math.min(
    MAX_EASE,
    Math.max(MIN_EASE, round2(ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))),
  );
  if (quality < 3) {
    return {
      repetitions: 0,
      interval: 1,
      ease: nextEase,
      due: addDays(today, 1),
      lastReviewed: today,
      lapses: (previous?.lapses ?? 0) + (previous && previous.repetitions > 0 ? 1 : 0),
    };
  }
  const repetitions = (previous?.repetitions ?? 0) + 1;
  const interval =
    repetitions === 1
      ? 1
      : repetitions === 2
        ? 6
        : Math.min(MAX_INTERVAL, Math.max(1, Math.round((previous?.interval ?? 1) * nextEase)));
  return {
    repetitions,
    interval,
    ease: nextEase,
    due: addDays(today, interval),
    lastReviewed: today,
    lapses: previous?.lapses ?? 0,
  };
}

/** A card is due when it was never reviewed or its day has come. */
export function isCardDue(schedule: CardSchedule | null | undefined, today: IsoDate): boolean {
  return !schedule || daysBetween(schedule.due, today) >= 0;
}

/** The interval each answer would give, for the labels under the buttons. */
export function previewIntervals(
  previous: CardSchedule | null,
  today: IsoDate,
): Record<CardGrade, number> {
  const out = {} as Record<CardGrade, number>;
  for (const grade of CARD_GRADES) out[grade] = reviewCard(previous, grade, today).interval;
  return out;
}
