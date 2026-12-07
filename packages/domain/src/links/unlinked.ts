/**
 * Unlinked references (PRD V2.5.2; PLAN K2.1): places where a note mentions
 * another by title or alias without linking it.
 *
 * Whole words only, case-insensitive (Unicode), never inside front matter,
 * fenced code, inline code, links, URLs or HTML tags.
 */
import { resolveLink, type LinkCatalog } from './resolve';
import type { TextEdit } from './rename';

export interface Mention {
  line: number;
  start: number;
  end: number;
  /** The text as written in the note. */
  text: string;
}

const MASKS = [
  /`+[^`]*`+/g, // inline code
  /!?\[\[[^\]]*\]\]/g, // wikilinks and embeds
  /\(\([^)]*\)\)/g, // block references
  /!?\[[^\]]*\]\([^)]*\)/g, // Markdown links and images
  /\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, // URLs
  /<[^>\n]+>/g, // HTML tags and autolinks
];

const FENCE = /^\s{0,3}(`{3,}|~{3,})/;

/** Mentions of any of `names` in `source`. Names shorter than 2 characters are ignored. */
export function findUnlinkedMentions(source: string, names: readonly string[]): Mention[] {
  const usable = [...new Set(names.map((name) => name.trim()).filter((name) => name.length >= 2))].sort(
    (a, b) => b.length - a.length,
  );
  if (usable.length === 0) return [];
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}_])(?:${usable.map(escapeRegExp).join('|')})(?![\\p{L}\\p{N}_])`,
    'giu',
  );

  const lines = source.split('\n');
  const mentions: Mention[] = [];
  let fence: string | null = null;
  let start = 0;
  if (lines[0]?.trim() === '---') {
    const close = lines.findIndex((line, index) => index > 0 && /^(---|\.\.\.)\s*$/.test(line));
    if (close > 0) start = close + 1;
  }
  for (let index = start; index < lines.length; index += 1) {
    const line = lines[index]!;
    const marker = FENCE.exec(line)?.[1];
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      continue;
    }
    if (marker) {
      fence = marker;
      continue;
    }
    const masked = mask(line);
    for (const match of masked.matchAll(pattern)) {
      const at = match.index ?? 0;
      mentions.push({ line: index, start: at, end: at + match[0].length, text: line.slice(at, at + match[0].length) });
    }
  }
  return mentions;
}

/**
 * Edit that turns `mention` into a link to `target`: `[[text]]` when the
 * text resolves to it from `sourcePath`, else `[[path|text]]`, so the
 * visible text never changes.
 */
export function linkMentionEdit(
  mention: Mention,
  sourcePath: string,
  target: string,
  catalog: LinkCatalog,
): TextEdit {
  const resolved = resolveLink({ kind: 'wiki', target: mention.text }, sourcePath, catalog);
  const text =
    resolved.status === 'resolved' && resolved.path === target
      ? `[[${mention.text}]]`
      : `[[${target.replace(/\.(md|markdown|mdown)$/i, '')}|${mention.text}]]`;
  return { line: mention.line, start: mention.start, end: mention.end, text };
}

function mask(line: string): string {
  let out = line;
  for (const re of MASKS) out = out.replace(re, (m) => ' '.repeat(m.length));
  return out;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
