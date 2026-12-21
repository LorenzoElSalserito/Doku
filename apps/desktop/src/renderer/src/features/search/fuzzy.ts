/**
 * Fuzzy matching for the palette and the quick switcher (PRD V2.9).
 *
 * The query's characters must appear in order (case- and accent-insensitive);
 * the score rewards matches at word starts and runs of consecutive characters,
 * so "nd" finds "New document" before "Undo". Returns null when they do not.
 */
import { normalizeForSearch } from '@doku/domain';

export interface FuzzyMatch {
  score: number;
  /** Indices of the matched characters in the original text. */
  indices: number[];
}

const WORD_START_BONUS = 8;
const CONSECUTIVE_BONUS = 5;
const FIRST_CHAR_BONUS = 6;

function isWordStart(text: string, index: number): boolean {
  if (index === 0) return true;
  const previous = text[index - 1]!;
  const current = text[index]!;
  return (
    /[\s\-_/.()[\]“"«»]/u.test(previous) ||
    (previous === previous.toLowerCase() && current !== current.toLowerCase())
  );
}

export function fuzzyMatch(query: string, text: string): FuzzyMatch | null {
  const needle = normalizeForSearch(query).replace(/\s+/g, '');
  if (!needle) return { score: 0, indices: [] };
  // Per-character normalization keeps indices aligned with `text`.
  const haystack = [...text].map((char) => normalizeForSearch(char)[0] ?? char);
  const indices: number[] = [];
  let score = 0;
  let from = 0;
  for (const char of needle) {
    let found = -1;
    // Prefer the next word start or a run continuation; fall back to the next match.
    for (let i = from; i < haystack.length; i += 1) {
      if (haystack[i] === char && isWordStart(text, i)) {
        found = i;
        break;
      }
      if (haystack[i] === char && indices[indices.length - 1] === i - 1) {
        found = i;
        break;
      }
    }
    if (found < 0) found = haystack.indexOf(char, from);
    if (found < 0) return null;
    score += 1;
    if (isWordStart(text, found)) score += WORD_START_BONUS;
    if (indices.length > 0 && indices[indices.length - 1] === found - 1) score += CONSECUTIVE_BONUS;
    if (found === 0) score += FIRST_CHAR_BONUS;
    indices.push(found);
    from = found + 1;
  }
  // Shorter texts win among equal matches.
  return { score: score - text.length * 0.01, indices };
}
