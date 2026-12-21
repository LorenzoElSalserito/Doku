import { describe, expect, it } from 'vitest';
import { fuzzyMatch } from './fuzzy.js';

const rank = (query: string, texts: string[]) =>
  texts
    .map((text) => ({ text, match: fuzzyMatch(query, text) }))
    .filter((item) => item.match)
    .sort((a, b) => b.match!.score - a.match!.score)
    .map((item) => item.text);

describe('fuzzyMatch', () => {
  it('needs the characters in order', () => {
    expect(fuzzyMatch('nd', 'New document')).not.toBeNull();
    expect(fuzzyMatch('tw', 'New document')).toBeNull();
  });

  it('is case- and accent-insensitive and ignores spaces in the query', () => {
    expect(fuzzyMatch('citta', 'La Città')?.indices).toEqual([3, 4, 5, 6, 7]);
    expect(fuzzyMatch('new doc', 'New document')).not.toBeNull();
  });

  it('prefers word starts and runs of letters', () => {
    expect(rank('nd', ['Undo', 'New document', 'Index'])[0]).toBe('New document');
    expect(rank('save', ['Save as…', 'Save', 'Preview view'])).toEqual(['Save', 'Save as…']);
  });

  it('marks the word starts it used', () => {
    expect(fuzzyMatch('gn', 'Go to note…')?.indices).toEqual([0, 6]);
  });

  it('matches everything for an empty query', () => {
    expect(fuzzyMatch('  ', 'Anything')).toEqual({ score: 0, indices: [] });
  });
});
