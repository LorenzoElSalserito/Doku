/** A parsed note as queries see it (PRD V2.10). */
import { normalizeTag } from '../markdown/inline';
import { normalizePropertyKey } from '../markdown/properties';
import type { Link, Note, Property, PropertyValue } from '../vault/types';
import type { QueryBlockData, QueryNoteData } from './types';

const IMAGE_EXT_RE = /\.(?:png|jpe?g|gif|webp|svg|avif|bmp)$/i;
/** How far an image target may run: a longer one is not an image link. */
const MAX_TARGET = 2048;

/**
 * The first image of a note as written: `![alt](target)` or `![[file.png]]`.
 * A linear scan, so a long unterminated `![](` (a pasted data URI) costs
 * one pass, not a backtracking regex.
 */
export function firstImage(source: string): string | null {
  // Next `needle` at or after `from`; a search that ended at `at` answers every
  // later one that starts no further than `at`, so each needle is scanned once.
  const seen = new Map<string, { from: number; at: number }>();
  const find = (needle: string, from: number) => {
    const last = seen.get(needle);
    if (last && from >= last.from && (last.at < 0 || from <= last.at)) return last.at;
    const at = source.indexOf(needle, from);
    seen.set(needle, { from, at });
    return at;
  };
  for (let at = source.indexOf('!['); at >= 0; at = source.indexOf('![', at + 2)) {
    if (source[at + 2] === '[') {
      const close = find(']]', at + 3);
      if (close < 0 || close - at > MAX_TARGET) continue;
      const target = source.slice(at + 3, close).split(/[|#]/, 1)[0]!.trim();
      if (IMAGE_EXT_RE.test(target)) return target;
      continue;
    }
    const altEnd = find(']', at + 2);
    if (altEnd < 0 || source[altEnd + 1] !== '(') continue;
    const close = find(')', altEnd + 2);
    if (close < 0 || close - altEnd > MAX_TARGET) continue;
    const raw = source.slice(altEnd + 2, close).trim();
    const target = raw.startsWith('<') ? raw.slice(1, raw.indexOf('>') < 0 ? undefined : raw.indexOf('>')) : raw.split(/\s/, 1)[0]!;
    if (target) return target;
  }
  return null;
}

/** Lower-cased names a link reaches: the target, its file name, without `.md`. */
export function linkNames(target: string): string[] {
  const name = target.trim().replace(/\.md$/i, '').toLowerCase();
  if (name === '') return [];
  const base = name.slice(name.lastIndexOf('/') + 1);
  return base === name ? [name] : [name, base];
}

function propertyMap(properties: readonly Property[]): Record<string, PropertyValue> {
  const out: Record<string, PropertyValue> = {};
  for (const property of properties) out[normalizePropertyKey(property.key)] = property.value;
  return out;
}

function tagsOf(value: PropertyValue | undefined): string[] {
  if (value === undefined || value === null) return [];
  const list = Array.isArray(value) ? value : String(value).split(',');
  return list.map((item) => normalizeTag(String(item))).filter(Boolean);
}

const isLinkToNote = (link: Link) => link.kind === 'wiki' || link.kind === 'embed' || link.kind === 'markdown';

/**
 * The query view of `note`. Logseq page properties (`key:: value` lines
 * before the first block) count as the note's properties, like the front
 * matter; that first block is not itself a result.
 */
export function buildQueryNote(
  note: Note,
  source: string,
  meta: { modified: string; created: string | null; journalDate: string | null },
): QueryNoteData {
  const first = note.blocks[0];
  const preBlock = first && first.text === '' && first.properties.length > 0 && first.level === 0 ? first : null;
  const pageProperties = [...note.frontmatter, ...(preBlock?.properties ?? [])];
  const properties = propertyMap(pageProperties);
  const pageTags = [...new Set(tagsOf(properties.tags))];

  const byLine = new Map<number, number>();
  note.blocks.forEach((block, index) => {
    for (let line = block.startLine; line <= block.endLine; line += 1) if (!byLine.has(line)) byLine.set(line, index);
  });
  const blockRefs = note.blocks.map(() => [] as string[]);
  const noteRefs = new Set<string>();
  for (const link of note.links) {
    if (!isLinkToNote(link)) continue;
    const names = linkNames(link.target);
    for (const name of names) noteRefs.add(name);
    const index = byLine.get(link.line);
    if (index !== undefined) blockRefs[index]!.push(...names);
  }

  const blocks: QueryBlockData[] = [];
  const kept = new Map<number, number>();
  note.blocks.forEach((block, index) => {
    if (block === preBlock) return;
    kept.set(index, blocks.length);
    blocks.push({
      line: block.startLine,
      endLine: block.endLine,
      parent: block.parent !== null ? (kept.get(block.parent) ?? null) : null,
      text: block.text,
      tags: block.tags,
      refs: [...new Set(blockRefs[index])],
      properties: propertyMap(block.properties),
      task: block.task
        ? {
            marker: block.task.marker,
            done: block.task.done,
            priority: block.task.priority,
            scheduled: block.task.scheduled,
            deadline: block.task.deadline,
          }
        : null,
      card: block.card !== null,
    });
  });

  return {
    path: note.path,
    title: note.title,
    aliases: note.aliases,
    tags: note.tags,
    pageTags,
    properties,
    refs: [...noteRefs],
    modified: meta.modified,
    created: meta.created,
    journalDate: meta.journalDate,
    image: firstImage(source),
    blocks,
  };
}
