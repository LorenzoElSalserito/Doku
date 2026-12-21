/**
 * The cards of a vault (PRD V2.12): every block tagged `#card` (or
 * `#[[card]]`, or `tags:: card`) with its front, its back (the child
 * blocks), the tags it files under, and its review state from
 * `.doku/cards.json`. A card is known by its block id; a card that never
 * had a review may have none yet. Only list items are cards, as in Logseq:
 * they are the blocks that can take an id and have blocks under them.
 */
import type { Note } from '../vault/types';
import { daysBetween, type IsoDate } from '../tasks/dates';
import { isCardDue, type CardSchedule } from './sm2';

/** A card found in a note. */
export interface NoteCard {
  /** Block id (`^id` or `id::`), null until the first review gives it one. */
  id: string | null;
  /** 0-based first line of the block, and its text (to check it did not move). */
  line: number;
  lineText: string;
  /** Markdown of the front: the block text without the card tag. */
  front: string;
  /** Markdown of the back: the child blocks, dedented; empty when there are none. */
  back: string;
  /** Tags of the block and of the blocks above it, `card` aside. */
  tags: string[];
}

/** What `.doku/cards.json` holds. */
export interface CardsState {
  version: 1;
  /** Review state of each card, by block id. */
  cards: Record<string, CardSchedule>;
  /** Cards whose block left the vault, kept in case it comes back. */
  archived: Record<string, CardSchedule & { archivedOn: IsoDate }>;
}

export const EMPTY_CARDS_STATE: CardsState = { version: 1, cards: {}, archived: {} };

const INDENT_RE = /^[ \t]*/;

function dedent(lines: string[]): string {
  const widths = lines.filter((line) => line.trim() !== '').map((line) => INDENT_RE.exec(line)![0].replace(/\t/g, '  ').length);
  const cut = widths.length > 0 ? Math.min(...widths) : 0;
  return lines
    .map((line) => {
      let width = 0;
      let index = 0;
      while (index < line.length && width < cut && (line[index] === ' ' || line[index] === '\t')) {
        width += line[index] === '\t' ? 2 : 1;
        index += 1;
      }
      return line.slice(index);
    })
    .join('\n')
    .trim();
}

const LIST_ITEM_RE = /^\s*(?:[-*+]|\d+[.)])\s/;

/**
 * The line where a card's block is now: `line` when it still reads `text`,
 * else the nearest line that does (lines above it may have grown or shrunk
 * since the deck was read); -1 when no line does.
 */
export function locateLine(lines: readonly string[], line: number, text: string): number {
  if (lines[line] === text) return line;
  let best = -1;
  lines.forEach((candidate, index) => {
    if (candidate === text && (best < 0 || Math.abs(index - line) < Math.abs(best - line))) best = index;
  });
  return best;
}

/** Every card of `note`, in reading order. `source` is the text `note` was parsed from. */
export function cardsOfNote(note: Note, source: string): NoteCard[] {
  const lines = source.replace(/^\uFEFF/, '').split(/\r?\n|\r/);
  const cards: NoteCard[] = [];
  note.blocks.forEach((block, index) => {
    if (!block.card || !LIST_ITEM_RE.test(lines[block.startLine] ?? '')) return;
    const tags = new Set<string>();
    for (let at: number | null = index; at !== null; at = note.blocks[at]!.parent) {
      for (const tag of note.blocks[at]!.tags) if (tag !== 'card') tags.add(tag);
    }
    let last = index;
    while (last + 1 < note.blocks.length && isInside(note, last + 1, index)) last += 1;
    const back = last > index ? dedent(lines.slice(note.blocks[index + 1]!.startLine, note.blocks[last]!.endLine + 1)) : '';
    cards.push({
      id: block.id,
      line: block.startLine,
      lineText: lines[block.startLine] ?? '',
      front: block.card.front,
      back,
      tags: [...tags].sort(),
    });
  });
  return cards;
}

function isInside(note: Note, child: number, ancestor: number): boolean {
  for (let at = note.blocks[child]!.parent; at !== null; at = note.blocks[at]!.parent) {
    if (at === ancestor) return true;
  }
  return false;
}

/**
 * The state with the cards of `liveIds` active: those missing from the
 * vault move to `archived` (dated `today`), archived ones that came back
 * are restored. Returns the same object when nothing moved.
 */
export function reconcileCards(state: CardsState, liveIds: ReadonlySet<string>, today: IsoDate): CardsState {
  const gone = Object.keys(state.cards).filter((id) => !liveIds.has(id));
  const back = Object.keys(state.archived).filter((id) => liveIds.has(id));
  if (gone.length === 0 && back.length === 0) return state;
  const cards = { ...state.cards };
  const archived = { ...state.archived };
  for (const id of gone) {
    archived[id] = { ...cards[id]!, archivedOn: today };
    delete cards[id];
  }
  for (const id of back) {
    const { archivedOn: _archivedOn, ...schedule } = archived[id]!;
    cards[id] = schedule;
    delete archived[id];
  }
  return { version: 1, cards, archived };
}

/** Counts for a set of cards: due today (new ones included), new, all. */
export interface CardCounts {
  due: number;
  new: number;
  total: number;
}

/** A card's state for counting: its schedule, null when it was never reviewed. */
export type ScheduledCard = { tags: readonly string[]; schedule: CardSchedule | null };

/** Counts for all the cards and for each tag, tags sorted by name. */
export function cardCounts(
  cards: readonly ScheduledCard[],
  today: IsoDate,
): { all: CardCounts; tags: Array<CardCounts & { tag: string }> } {
  const all: CardCounts = { due: 0, new: 0, total: 0 };
  const byTag = new Map<string, CardCounts>();
  for (const card of cards) {
    const due = isCardDue(card.schedule, today) ? 1 : 0;
    const fresh = card.schedule ? 0 : 1;
    for (const counts of [all, ...card.tags.map((tag) => byTag.get(tag) ?? byTag.set(tag, { due: 0, new: 0, total: 0 }).get(tag)!)]) {
      counts.due += due;
      counts.new += fresh;
      counts.total += 1;
    }
  }
  return { all, tags: [...byTag].map(([tag, counts]) => ({ tag, ...counts })).sort((a, b) => (a.tag < b.tag ? -1 : 1)) };
}

/** Review order: overdue first (oldest due day first), then new cards in reading order. */
export function reviewOrder<T extends { schedule: CardSchedule | null }>(cards: readonly T[], today: IsoDate): T[] {
  const due = cards.filter((card) => card.schedule && isCardDue(card.schedule, today));
  const fresh = cards.filter((card) => !card.schedule);
  due.sort((a, b) => daysBetween(b.schedule!.due, a.schedule!.due));
  return [...due, ...fresh];
}
