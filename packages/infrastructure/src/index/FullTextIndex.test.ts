import { describe, expect, it } from 'vitest';
import { FullTextIndex, countTerms } from './FullTextIndex.js';

describe('FullTextIndex', () => {
  const build = () => {
    const index = new FullTextIndex();
    index.set('a.md', countTerms(['zettelkasten', 'note', 'note', 'link']));
    index.set('b.md', countTerms(['note', 'garden']));
    index.set('c.md', countTerms(['zettel', 'paper']));
    return index;
  };

  it('counts terms into sorted pairs', () => {
    expect(countTerms(['b', 'a', 'b'])).toEqual([
      ['a', 1],
      ['b', 2],
    ]);
  });

  it('ranks the document with more occurrences first', () => {
    const hits = build().search(['note']);
    expect(hits.map((hit) => hit.key)).toEqual(['a.md', 'b.md']);
    expect(hits[0].score).toBeGreaterThan(hits[1].score);
  });

  it('requires every token (AND) and matches the last one as a prefix', () => {
    const index = build();
    expect(index.search(['note', 'gard']).map((hit) => hit.key)).toEqual(['b.md']);
    expect(index.search(['zettel']).map((hit) => hit.key).sort()).toEqual(['a.md', 'c.md']);
    expect(index.search(['missing', 'note'])).toEqual([]);
  });

  it('does not prefix-match a single character', () => {
    expect(build().search(['n'])).toEqual([]);
  });

  it('replaces and removes documents without leaving stale postings', () => {
    const index = build();
    index.set('a.md', countTerms(['other']));
    expect(index.search(['link'])).toEqual([]);
    index.remove('b.md');
    expect(index.search(['garden'])).toEqual([]);
    expect(index.size).toBe(2);
    index.clear();
    expect(index.size).toBe(0);
    expect(index.search(['other'])).toEqual([]);
  });

  it('honours the limit', () => {
    const index = new FullTextIndex();
    for (let i = 0; i < 20; i += 1) index.set(`${i}.md`, countTerms(['word']));
    expect(index.search(['word'], 5)).toHaveLength(5);
  });
});
