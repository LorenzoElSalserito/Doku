/**
 * `parseNote`: from source text to the indexable `Note` model (PLAN K1.1,
 * PRD V2.3–V2.5, V2.8, V2.12). Pure and linear: one pass for the block
 * structure (`scanBlocks`) and one per block line for inline content
 * (`scanInline`). Nothing inside fenced, indented or inline code produces
 * links, tags, tasks or properties.
 */
import type {
  Block,
  CardInfo,
  Heading,
  Link,
  Note,
  Property,
  TaskInfo,
  TaskMarker,
} from '../vault/types';
import { normalizeVaultPath, noteTitleFromPath } from '../vault/paths';
import { scanBlocks, type RawBlock } from './blocks';
import { isValidDate, parseFrontmatterLines } from './frontmatter';
import { normalizeTag, scanInline, type InlineSink } from './inline';
import { matchBlockProperty, normalizePropertyKey, parseBlockPropertyValue } from './properties';
import { splitLines } from './serialize';

const TASK_MARKERS: ReadonlySet<string> = new Set<TaskMarker>([
  'TODO',
  'DOING',
  'DONE',
  'LATER',
  'NOW',
  'WAITING',
  'IN-PROGRESS',
  'CANCELED',
  'CANCELLED',
]);
const DONE_MARKERS: ReadonlySet<string> = new Set(['DONE', 'CANCELED', 'CANCELLED']);
const MARKER_RE = /^([A-Z]+(?:-[A-Z]+)?)(?=[ \t]|$)/;
const CHECKBOX_RE = /^\[([ xX])\](?=[ \t]|$)/;
const PRIORITY_RE = /\[#([ABC])\]/;
const PLANNING_RE = /\b(SCHEDULED|DEADLINE):[ \t]*<(\d{4})-(\d{2})-(\d{2})[^>\n]*>/g;
const BLOCK_ID_TAIL_RE = /(?:^|[ \t])\^([A-Za-z0-9-]+)[ \t]*$/;
const NEEDS_COLLAPSE_RE = /\s\s|[^\S ]/;
const CARD_TAG_RE = /(^|[ \t])#(?:card(?![\p{L}\p{N}\p{M}_\-/])|\[\[card\]\])/giu;

/**
 * GitHub-style slug: lower case, characters other than letters, marks,
 * numbers, connector punctuation, `-` and space removed, spaces to `-`.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}

/** Returns a slug unique within `seen` (`x`, `x-1`, `x-2`, ...) and records it. */
export function uniqueSlug(text: string, seen: Map<string, number>): string {
  const base = slugify(text);
  let slug = base;
  let count = seen.get(base) ?? 0;
  while (seen.has(slug)) {
    count++;
    slug = `${base}-${count}`;
  }
  seen.set(base, count);
  seen.set(slug, 0);
  return slug;
}

/** Heading text of an ATX line content: closing `#` sequence removed, trimmed. */
function atxText(content: string): string {
  let t = content.trim();
  let k = t.length;
  while (k > 0 && t[k - 1] === '#') k--;
  if (k === 0) return '';
  if (k < t.length && (t[k - 1] === ' ' || t[k - 1] === '\t')) t = t.slice(0, k);
  return t.trim();
}

/** Collapses whitespace runs to one space and trims (fast path when nothing to collapse). */
function collapse(text: string): string {
  return NEEDS_COLLAPSE_RE.test(text) ? text.replace(/\s+/g, ' ').trim() : text.trim();
}

/**
 * Front of a card: the block's lines without the card tag, joined with a
 * space as in any paragraph; a line that ends with a hard break (`\`) keeps
 * it, so a question can list its possible answers one under the other.
 */
function cardFront(lines: readonly string[]): string {
  return lines
    .map((line) => collapse(line.replace(CARD_TAG_RE, '$1')))
    .filter((line) => line !== '' && line !== '\\')
    .reduce((front, line) => (front === '' ? line : `${front}${front.endsWith('\\') ? '\n' : ' '}${line}`), '')
    .replace(/\\$/, '')
    .trim();
}

interface Planning {
  scheduled: string | null;
  deadline: string | null;
}

/** Removes `SCHEDULED: <...>` / `DEADLINE: <...>` from `text`, recording valid dates. */
function extractPlanning(text: string, planning: Planning): string {
  if (!text.includes('SCHEDULED:') && !text.includes('DEADLINE:')) return text;
  return text.replace(PLANNING_RE, (all, kind: string, y: string, m: string, d: string) => {
    if (!isValidDate(+y, +m, +d)) return all;
    const iso = `${y}-${m}-${d}`;
    if (kind === 'SCHEDULED') planning.scheduled ??= iso;
    else planning.deadline ??= iso;
    return '';
  });
}

/** Content of a non-code block line, without list marker, quote markers or heading hashes. */
function lineContent(raw: RawBlock, line: string, isFirst: boolean): string {
  if (isFirst && raw.kind === 'item') return line.slice(raw.contentStart);
  const atx = raw.kind === 'heading' && raw.startLine === raw.endLine;
  if (isFirst && atx) return atxText(line.slice(raw.contentStart));
  const t = line.trim();
  if (raw.kind === 'paragraph' && t.startsWith('>')) return t.replace(/^(?:>[ \t]?)+/, '');
  return t;
}

/** Reads the task marker, checkbox and priority at the start of a block's text. */
function readTask(raw: RawBlock, text: string): { task: TaskInfo | null; rest: string } {
  let t = text.trimStart();
  let marker: TaskMarker | null = null;
  if (raw.kind === 'item') {
    const cb = CHECKBOX_RE.exec(t);
    if (cb) {
      marker = cb[1] === ' ' ? 'TODO' : 'DONE';
      t = t.slice(cb[0].length).trimStart();
    }
  }
  if (!marker) {
    const m = MARKER_RE.exec(t);
    if (m && TASK_MARKERS.has(m[1]!)) {
      marker = m[1] as TaskMarker;
      t = t.slice(m[0].length).trimStart();
    }
  }
  if (!marker) return { task: null, rest: text };
  let priority: TaskInfo['priority'] = null;
  const p = PRIORITY_RE.exec(t);
  if (p) {
    priority = p[1] as 'A' | 'B' | 'C';
    t = t.slice(0, p.index) + t.slice(p.index + p[0].length);
  }
  return {
    task: { marker, done: DONE_MARKERS.has(marker), priority, scheduled: null, deadline: null },
    rest: t,
  };
}

interface BuildContext {
  lines: readonly string[];
  code: Uint8Array;
  links: Link[];
  headings: Heading[];
  slugs: Map<string, number>;
}

/** Builds the public `Block` (and its heading, links) from a raw block. */
function buildBlock(raw: RawBlock, ctx: BuildContext): Block {
  const sink: InlineSink = { links: ctx.links, tags: [] };
  const properties: Property[] = [];
  const planning: Planning = { scheduled: null, deadline: null };
  const parts: string[] = [];
  let firstText: string | null = null;
  for (let ln = raw.startLine; ln <= raw.endLine; ln++) {
    const line = ctx.lines[ln]!;
    const flag = ctx.code[ln]!;
    if (flag === 2) continue;
    if (flag === 1) {
      const t = line.trim();
      if (t !== '') parts.push(t);
      continue;
    }
    const isFirst = ln === raw.startLine;
    if (raw.kind === 'heading' && ln === raw.endLine && raw.startLine !== raw.endLine) continue; // setext underline
    scanInline(line, ln, sink);
    let content = lineContent(raw, line, isFirst);
    const prop = raw.kind === 'heading' ? null : matchBlockProperty(content);
    if (prop) {
      const { value, type } = parseBlockPropertyValue(prop.key, prop.raw);
      properties.push({ key: prop.key, value, type, source: 'block', line: ln });
      if (isFirst) firstText = '';
      continue;
    }
    content = extractPlanning(content, planning);
    if (isFirst) firstText = content;
    else parts.push(content.trim());
  }
  let text = firstText ?? '';
  let task: TaskInfo | null = null;
  if (raw.kind === 'item' || raw.kind === 'paragraph') {
    const r = readTask(raw, text);
    task = r.task;
    text = r.rest;
  }
  const all = [text, ...parts].filter((p) => p !== '');
  // Block id: trailing `^id` on the last text line, else `id::`.
  let id: string | null = null;
  if (all.length > 0) {
    const last = all[all.length - 1]!;
    const m = BLOCK_ID_TAIL_RE.exec(last);
    if (m && raw.kind !== 'code') {
      id = m[1]!;
      all[all.length - 1] = last.slice(0, m.index);
    }
  }
  for (const p of properties) {
    const key = normalizePropertyKey(p.key);
    if (key === 'id' && id === null && (typeof p.value === 'string' || typeof p.value === 'number'))
      id = String(p.value);
    if ((key === 'tags' || key === 'tag') && Array.isArray(p.value)) {
      for (const v of p.value) if (typeof v === 'string') sink.tags.push(normalizeTag(v));
    }
    if (
      task &&
      (key === 'scheduled' || key === 'deadline') &&
      p.type === 'date' &&
      typeof p.value === 'string'
    ) {
      if (key === 'scheduled') planning.scheduled ??= p.value;
      else planning.deadline ??= p.value;
    }
  }
  if (task) {
    task.scheduled = planning.scheduled;
    task.deadline = planning.deadline;
  }
  let blockText = collapse(all.join(' '));
  if (raw.headingLevel > 0) {
    const headingText =
      raw.kind === 'item' ? atxText(blockText.replace(/^#{1,6}(?=\s|$)/, '')) : blockText;
    blockText = headingText;
    ctx.headings.push({
      level: raw.headingLevel as Heading['level'],
      text: headingText,
      slug: uniqueSlug(headingText, ctx.slugs),
      line: raw.startLine,
    });
  }
  const tags = [...new Set(sink.tags.filter((t) => t !== ''))];
  let card: CardInfo | null = null;
  if (tags.includes('card')) card = { front: cardFront(all) };
  return {
    id,
    level: raw.level,
    parent: raw.parent,
    startLine: raw.startLine,
    endLine: raw.endLine,
    text: blockText,
    properties,
    task,
    card,
    tags,
  };
}

/** Strings of a front matter value (`a`, `[a, b]` or `"a, b"`), split on commas for plain strings. */
function stringsOf(value: unknown, splitSpaces: boolean): string[] {
  if (Array.isArray(value)) return value.flatMap((v) => stringsOf(v, false));
  if (typeof value === 'string')
    return value
      .split(splitSpaces ? /[,\s]+/ : /,/)
      .map((s) => s.trim())
      .filter((s) => s !== '');
  if (typeof value === 'number') return [String(value)];
  return [];
}

/** Normalized tags written in front matter `tags:` or `tag:` (list, or words split on commas and spaces). */
export function frontmatterTags(properties: readonly Property[]): string[] {
  return properties
    .filter((p) => {
      const key = normalizePropertyKey(p.key);
      return key === 'tags' || key === 'tag';
    })
    .flatMap((p) => stringsOf(p.value, true).map(normalizeTag))
    .filter((t) => t !== '');
}

/**
 * Parses a note. `path` is vault-relative (`\` is accepted and turned into
 * `/`); the title is the file name without extension. Never throws.
 */
export function parseNote(path: string, source: string): Note {
  const lines = splitLines(source);
  const fm = parseFrontmatterLines(lines);
  const ctx: BuildContext = {
    lines,
    code: new Uint8Array(0),
    links: [],
    headings: [],
    slugs: new Map(),
  };
  const tags = frontmatterTags(fm.properties);
  const aliases: string[] = [];
  for (let k = 0; k < fm.properties.length; k++) {
    const p = fm.properties[k]!;
    const key = normalizePropertyKey(p.key);
    if (key === 'aliases' || key === 'alias')
      for (const a of stringsOf(p.value, false)) aliases.push(a);
    if (p.type === 'link' || p.type === 'linkList' || p.type === 'list') {
      const sink: InlineSink = { links: ctx.links, tags: [] };
      for (let ln = p.line; ln <= fm.propertyEndLines[k]!; ln++) {
        const line = lines[ln]!;
        const colon = ln === p.line ? line.indexOf(':') + 1 : 0;
        scanInline(line, ln, sink, colon);
      }
    }
  }
  const structure = scanBlocks(lines, fm.bodyStart);
  ctx.code = structure.code;
  const blocks = structure.blocks.map((raw) => buildBlock(raw, ctx));
  const first = blocks[0];
  if (first) {
    for (const p of first.properties) {
      const key = normalizePropertyKey(p.key);
      if (key === 'alias' || key === 'aliases')
        for (const a of stringsOf(p.value, false)) aliases.push(a);
    }
  }
  for (const b of blocks) tags.push(...b.tags);
  const cleanAliases = [
    ...new Set(
      aliases.map((a) => a.replace(/^\[\[(.*)\]\]$/, '$1').trim()).filter((a) => a !== ''),
    ),
  ];
  return {
    path: normalizeVaultPath(path) ?? path.replace(/\\/g, '/'),
    title: noteTitleFromPath(path),
    aliases: cleanAliases,
    frontmatter: fm.properties,
    headings: ctx.headings,
    blocks,
    links: ctx.links,
    tags: [...new Set(tags.filter((t) => t !== ''))].sort(),
    warnings: fm.warnings,
  };
}
