import { describe, expect, it } from 'vitest';
import { parseNote } from '../markdown/parse';
import { EMPTY_CARDS_STATE, cardCounts, cardsOfNote, locateLine, reconcileCards, reviewOrder } from './deck';
import { reviewCard } from './sm2';

const SOURCE = [
  '- Biology #anatomy',
  '  - What pumps blood? #card ^heart1',
  '    - The heart',
  '      - four chambers',
  '    - Not the lungs',
  '  - The heart has {{cloze four}} chambers #[[card]]',
  '- Plain block',
  '- Capital of France? #card #geo',
].join('\n');

describe('cards of a note', () => {
  it('reads front, back (children, dedented), id, line and inherited tags', () => {
    const cards = cardsOfNote(parseNote('Bio.md', SOURCE), SOURCE);
    expect(cards).toEqual([
      {
        id: 'heart1',
        line: 1,
        lineText: '  - What pumps blood? #card ^heart1',
        front: 'What pumps blood?',
        back: '- The heart\n  - four chambers\n- Not the lungs',
        tags: ['anatomy'],
      },
      {
        id: null,
        line: 5,
        lineText: '  - The heart has {{cloze four}} chambers #[[card]]',
        front: 'The heart has {{cloze four}} chambers',
        back: '',
        tags: ['anatomy'],
      },
      { id: null, line: 7, lineText: '- Capital of France? #card #geo', front: 'Capital of France? #geo', back: '', tags: ['geo'] },
    ]);
  });

  it('keeps CRLF notes and a BOM in line with the parser', () => {
    const source = '﻿- Q #card\r\n  - A\r\n';
    expect(cardsOfNote(parseNote('Q.md', source), source)).toMatchObject([{ line: 0, lineText: '- Q #card', back: '- A' }]);
  });
});

describe('cards state', () => {
  const day = '2026-12-18';
  const a = reviewCard(null, 'good', day);

  it('archives cards that left the vault and restores them when they come back', () => {
    const state = { ...EMPTY_CARDS_STATE, cards: { one: a, two: a } };
    const archived = reconcileCards(state, new Set(['one']), day);
    expect(archived.cards).toEqual({ one: a });
    expect(archived.archived).toEqual({ two: { ...a, archivedOn: day } });
    const restored = reconcileCards(archived, new Set(['one', 'two']), '2026-12-20');
    expect(restored.cards).toEqual({ one: a, two: a });
    expect(restored.archived).toEqual({});
    expect(reconcileCards(restored, new Set(['one', 'two']), day)).toBe(restored);
  });

  it('counts due, new and total, overall and per tag', () => {
    const later = reviewCard(reviewCard(null, 'good', day), 'good', '2026-12-19');
    const counts = cardCounts(
      [
        { tags: ['anatomy'], schedule: null },
        { tags: ['anatomy', 'geo'], schedule: a },
        { tags: ['geo'], schedule: later },
      ],
      '2026-12-19',
    );
    expect(counts.all).toEqual({ due: 2, new: 1, total: 3 });
    expect(counts.tags).toEqual([
      { tag: 'anatomy', due: 2, new: 1, total: 2 },
      { tag: 'geo', due: 1, new: 0, total: 2 },
    ]);
  });

  it('reviews overdue cards first, oldest first, then new ones in order', () => {
    const old = { name: 'old', schedule: { ...a, due: '2026-12-01' } };
    const recent = { name: 'recent', schedule: { ...a, due: '2026-12-17' } };
    const future = { name: 'future', schedule: { ...a, due: '2027-01-01' } };
    const fresh1 = { name: 'fresh1', schedule: null };
    const fresh2 = { name: 'fresh2', schedule: null };
    expect(reviewOrder([fresh1, recent, future, old, fresh2], day).map((c) => c.name)).toEqual(['old', 'recent', 'fresh1', 'fresh2']);
  });

  it('takes only list items as cards, as Logseq does', () => {
    const source = 'What is H2O? #card\n\n## Photosynthesis #card\n\n1. Numbered? #card\n   - Yes\n';
    expect(cardsOfNote(parseNote('Loose.md', source), source).map((card) => card.front)).toEqual(['Numbered?']);
  });

  it('finds a line where it is, or the nearest line with the same text', () => {
    const lines = ['- a', '- q #card', '  id:: x', '- b', '- q #card'];
    expect(locateLine(lines, 1, '- q #card')).toBe(1);
    expect(locateLine(lines, 3, '- q #card')).toBe(4);
    expect(locateLine(lines, 0, '- missing')).toBe(-1);
  });
});
