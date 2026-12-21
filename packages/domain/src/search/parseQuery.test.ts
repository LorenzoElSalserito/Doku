import { describe, expect, it } from 'vitest';
import {
  containsPhrase,
  findSearchMatches,
  isEmptySearchQuery,
  parseSearchQuery,
  searchQueryTokens,
} from './parseQuery';

const marked = (text: string, query: string) =>
  findSearchMatches(text, parseSearchQuery(query)).map(([start, end]) => text.slice(start, end));

describe('parseSearchQuery', () => {
  it('1. reads plain words as terms, normalized', () => {
    expect(parseSearchQuery('Città  Doku').terms).toEqual(['citta', 'doku']);
  });

  it('2. is empty for blank input', () => {
    expect(isEmptySearchQuery(parseSearchQuery('   '))).toBe(true);
  });

  it('3. reads a quoted phrase', () => {
    expect(parseSearchQuery('"piano di lavoro"').phrases).toEqual([['piano', 'di', 'lavoro']]);
  });

  it('4. runs an unclosed quote to the end', () => {
    expect(parseSearchQuery('"piano di').phrases).toEqual([['piano', 'di']]);
  });

  it('5. a quoted single word is a term', () => {
    expect(parseSearchQuery('"doku"')).toMatchObject({ terms: ['doku'], phrases: [] });
  });

  it('6. keeps the parts of a hyphenated word side by side', () => {
    expect(parseSearchQuery('e-mail').phrases).toEqual([['e', 'mail']]);
  });

  it('7. keeps CJK characters side by side', () => {
    expect(parseSearchQuery('東京').phrases).toEqual([['東', '京']]);
  });

  it('8. excludes a word', () => {
    expect(parseSearchQuery('doku -bozza')).toMatchObject({
      terms: ['doku'],
      excludedTerms: ['bozza'],
    });
  });

  it('9. excludes a phrase', () => {
    expect(parseSearchQuery('-"da fare"').excludedPhrases).toEqual([['da', 'fare']]);
  });

  it('10. a lone dash is not an exclusion', () => {
    expect(parseSearchQuery('a - b')).toMatchObject({ terms: ['a', 'b'], excludedTerms: [] });
  });

  it('11. reads tag: without # and lower-cased', () => {
    expect(parseSearchQuery('tag:#Progetto').filters).toEqual([
      { kind: 'tag', value: 'progetto', negated: false },
    ]);
  });

  it('12. reads a nested tag and drops the trailing slash', () => {
    expect(parseSearchQuery('tag:lavoro/clienti/').filters[0]).toMatchObject({
      value: 'lavoro/clienti',
    });
  });

  it('13. reads a quoted tag', () => {
    expect(parseSearchQuery('tag:"da leggere"').filters[0]).toMatchObject({
      kind: 'tag',
      value: 'da leggere',
    });
  });

  it('14. negates a filter', () => {
    expect(parseSearchQuery('-tag:archivio').filters[0]).toMatchObject({
      kind: 'tag',
      negated: true,
    });
  });

  it('15. reads path:', () => {
    expect(parseSearchQuery('path:Progetti/2026').filters[0]).toEqual({
      kind: 'path',
      value: 'progetti/2026',
      negated: false,
    });
  });

  it('16. reads prop:key=value', () => {
    expect(parseSearchQuery('prop:Stato=Aperto').filters[0]).toEqual({
      kind: 'prop',
      key: 'stato',
      value: 'aperto',
      negated: false,
    });
  });

  it('17. reads prop:key as "has the property"', () => {
    expect(parseSearchQuery('prop:scadenza').filters[0]).toMatchObject({
      key: 'scadenza',
      value: null,
    });
  });

  it('18. reads a quoted property value', () => {
    expect(parseSearchQuery('prop:stato="in corso"').filters[0]).toMatchObject({
      key: 'stato',
      value: 'in corso',
    });
  });

  it('19. reads task:todo, task:open and task:done', () => {
    expect(parseSearchQuery('task:todo task:open task:done').filters.map((f) => f.value)).toEqual([
      'todo',
      'todo',
      'done',
    ]);
  });

  it('20. reads has: kinds', () => {
    expect(parseSearchQuery('has:canvas has:link').filters).toEqual([
      { kind: 'has', value: 'canvas', negated: false },
      { kind: 'has', value: 'link', negated: false },
    ]);
  });

  it('21. keeps unknown key:value as words (times, URLs)', () => {
    expect(parseSearchQuery('ore 10:30 https://doku.app').terms).toEqual(['ore']);
    expect(parseSearchQuery('10:30').phrases).toEqual([['10', '30']]);
  });

  it('22. an unknown has: or task: value is ignored as a filter', () => {
    expect(parseSearchQuery('has:unicorn task:maybe').filters).toEqual([]);
  });

  it('23. operator keys are case-insensitive', () => {
    expect(parseSearchQuery('TAG:x Path:y').filters.map((f) => f.kind)).toEqual(['tag', 'path']);
  });

  it('24. a filter alone is not an empty query', () => {
    expect(isEmptySearchQuery(parseSearchQuery('tag:x'))).toBe(false);
  });

  it('25. lists the tokens to look up in the index', () => {
    expect(searchQueryTokens(parseSearchQuery('alfa "beta gamma" -delta'))).toEqual([
      'beta',
      'gamma',
      'alfa',
    ]);
  });

  it('26. mixes everything in one query', () => {
    const query = parseSearchQuery(
      'riunione "ordine del giorno" -annullata tag:lavoro path:2026 task:todo',
    );
    expect(query.terms).toEqual(['riunione']);
    expect(query.phrases).toEqual([['ordine', 'del', 'giorno']]);
    expect(query.excludedTerms).toEqual(['annullata']);
    expect(query.filters.map((f) => f.kind)).toEqual(['tag', 'path', 'task']);
  });
});

describe('findSearchMatches', () => {
  it('27. marks words as prefixes, accent- and case-insensitive', () => {
    expect(marked('La Città di Doku e i Documenti', 'citta doc')).toEqual(['Città', 'Doc']);
  });

  it('28. marks a phrase across punctuation, exact on the last word', () => {
    expect(marked('Ordine, del giorno: fatto', '"ordine del giorno"')).toEqual([
      'Ordine, del giorno',
    ]);
    expect(marked('ordine del giornale', '"ordine del giorno"')).toEqual([]);
  });

  it('29. never matches inside a word', () => {
    expect(marked('cartolina', 'lina')).toEqual([]);
  });

  it('30. maps ranges back to the original text with ligatures and CJK', () => {
    expect(marked('ﬁle 東京駅', 'file 東京')).toEqual(['ﬁle', '東京']);
  });

  it('checks a phrase in a whole text', () => {
    expect(containsPhrase('Il piano\ndi lavoro', ['piano', 'di', 'lavoro'])).toBe(true);
    expect(containsPhrase('il piano, poi il lavoro', ['piano', 'lavoro'])).toBe(false);
  });
});
