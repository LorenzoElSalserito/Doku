import { describe, expect, it } from 'vitest';
import { normalizeForSearch, tokenize } from './tokenize';

describe('tokenize', () => {
  it('lower-cases and removes accents', () => {
    expect(tokenize('Perché sì: Città, naïve, ÀCCÉNTED')).toEqual([
      'perche',
      'si',
      'citta',
      'naive',
      'accented',
    ]);
  });

  it('splits on punctuation and keeps digits and single letters', () => {
    expect(tokenize("l'idea v2.0 — a/b_c #tag [[Link]]")).toEqual([
      'l',
      'idea',
      'v2',
      '0',
      'a',
      'b',
      'c',
      'tag',
      'link',
    ]);
  });

  it('tokenizes every Han, Hiragana and Katakana character on its own', () => {
    expect(tokenize('東京タワーへ行く')).toEqual(['東', '京', 'タ', 'ワ', 'ー', 'へ', '行', 'く']);
    expect(tokenize('知识库abc')).toEqual(['知', '识', '库', 'abc']);
  });

  it('keeps Hangul words together and recomposes them', () => {
    expect(tokenize('한국어 문서')).toEqual(['한국어', '문서']);
  });

  it('ignores emoji and symbols and normalizes compatibility forms', () => {
    expect(tokenize('🚀 launch ✓ ﬁle ｆｕｌｌ ²')).toEqual(['launch', 'file', 'full', '2']);
  });

  it('returns an empty list for text without words', () => {
    expect(tokenize('  -- !! ')).toEqual([]);
    expect(tokenize('')).toEqual([]);
  });

  it('normalizes queries the same way as documents', () => {
    expect(normalizeForSearch('Straße CAFÉ')).toBe('straße cafe');
    expect(normalizeForSearch('e\u0301')).toBe('e');
    expect(tokenize(normalizeForSearch('Àccénted'))).toEqual(tokenize('accented'));
  });
});
