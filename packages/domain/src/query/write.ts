/** Writes of query views (PRD V2.10.3): page properties, where the note keeps them. */
import { parseFrontmatter } from '../markdown/frontmatter';
import { setBlockProperty, setFrontmatterProperty, type PropertyWrite } from '../markdown/frontmatterEdit';
import { matchBlockProperty, normalizePropertyKey } from '../markdown/properties';

/**
 * Sets page property `key` of a note where queries read it: the Logseq
 * `key:: value` lines at the top of the page (after any front matter) when
 * they already have the key, or when the note has them and no front matter;
 * otherwise the front matter, created when missing. The rest of the text is
 * untouched.
 */
export function setPageProperty(source: string, key: string, write: PropertyWrite): string {
  const front = parseFrontmatter(source);
  const lines = source.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  let start = front.present ? front.bodyStart : 0;
  while (start < lines.length && lines[start]!.trim() === '') start += 1;
  let end = start;
  while (end < lines.length && isPageProperty(lines[end]!)) end += 1;
  const wanted = normalizePropertyKey(key);
  const hasKey = lines.slice(start, end).some((line) => normalizePropertyKey(matchBlockProperty(line)!.key) === wanted);
  if (end > start && (hasKey || !front.present)) {
    return setBlockProperty(source, { startLine: start, endLine: end - 1 }, key, write);
  }
  return setFrontmatterProperty(source, key, write);
}

/** A top-level `key:: value` line (no indentation, no list marker). */
function isPageProperty(line: string): boolean {
  return !/^\s/.test(line) && matchBlockProperty(line) !== null;
}
