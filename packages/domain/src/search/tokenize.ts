/**
 * Full-text tokenization for the vault index (PRD V2.4.1, V2.9).
 *
 * Normalization: NFKD, combining marks removed (accents: `città` → `citta`),
 * NFC again (so Hangul syllables recompose), lower case. Tokens are maximal
 * runs of Unicode letters and digits (`\p{L}\p{N}`), length ≥ 1.
 *
 * CJK rule: scripts written without spaces are indexed one character per
 * token: every Han, Hiragana and Katakana character is its own token, so a
 * query for `東京` matches as the two-token phrase `東` `京`. Hangul is
 * space-delimited and is tokenized as words.
 */

const TOKEN_RE =
  /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]|(?:(?![\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}])[\p{L}\p{N}])+/gu;
const MARKS_RE = /\p{M}+/gu;

/** Case- and accent-insensitive form of `text` used both for indexing and for queries. */
export function normalizeForSearch(text: string): string {
  return text.normalize('NFKD').replace(MARKS_RE, '').normalize('NFC').toLowerCase();
}

/** Splits `text` into normalized search tokens, in order, duplicates kept. */
export function tokenize(text: string): string[] {
  return normalizeForSearch(text).match(TOKEN_RE) ?? [];
}
