import { describe, expect, it } from 'vitest';
import { cardParts, clozeTexts, revealClozes } from './cloze';

describe('cloze deletions', () => {
  it('finds cloze deletions and splits the text around them', () => {
    const text = 'The heart has {{cloze four}} chambers and {{cloze  two atria }}.';
    expect(clozeTexts(text)).toEqual(['four', 'two atria']);
    expect(cardParts(text)).toEqual([
      { kind: 'text', text: 'The heart has ' },
      { kind: 'cloze', text: 'four' },
      { kind: 'text', text: ' chambers and ' },
      { kind: 'cloze', text: 'two atria' },
      { kind: 'text', text: '.' },
    ]);
    expect(revealClozes(text)).toBe('The heart has four chambers and two atria.');
    expect(cardParts('No cloze here')).toEqual([{ kind: 'text', text: 'No cloze here' }]);
  });
});
