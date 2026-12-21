/**
 * Block references and embeds (PRD V2.6.3): what part of a note an embed
 * shows, and how a note is written out for the PDFs, where `((id))` becomes
 * the block's text with a footnote and every embed is expanded in place,
 * with loops stopped.
 */
import { parseWikiInner } from '../markdown/inline';
import { parseNote, slugify } from '../markdown/parse';
import { isPicturePath } from '../vault/paths';
import { blockAtLine, parseOutline, TASK_KEYWORD_RE } from './tree';

/** What a reference or an embed points to. */
export type TransclusionRef =
  | { kind: 'block'; id: string }
  | { kind: 'note'; target: string; heading: string | null; blockId: string | null };

/** Lines of a note shown by an embed, with the note's title. */
export interface TransclusionSource {
  path: string;
  title: string;
  markdown: string;
}

export type TransclusionResolver = (ref: TransclusionRef) => Promise<TransclusionSource | null>;

/**
 * The Markdown an embed of `source` shows: the block with `blockId` and its
 * children, the section under `heading` (up to the next heading of the same
 * or a higher level), or the whole body without front matter. Indentation
 * common to all lines is removed. Null when the block or heading is missing.
 */
export function extractTransclusion(
  source: string,
  target: { blockId?: string | null; heading?: string | null },
): string | null {
  const note = parseNote('embed.md', source);
  const outline = parseOutline(source);
  const lines = outline.lines.map((line) => line.text);
  if (target.blockId) {
    const block = note.blocks.find((b) => b.id === target.blockId);
    if (!block) return null;
    const item = blockAtLine(outline, block.startLine);
    const end = item && item.startLine === block.startLine ? item.subtreeEnd : block.endLine;
    return dedent(
      lines
        .slice(block.startLine, end + 1)
        .filter((line) => !/^\s*(?:id|collapsed)::/i.test(line))
        .map((line, index) => (index === 0 ? line.replace(/[ \t]\^[A-Za-z0-9-]+[ \t]*$/, '') : line)),
    );
  }
  if (target.heading) {
    const wanted = target.heading.trim().toLowerCase();
    const index = note.headings.findIndex(
      (h) => h.text.trim().toLowerCase() === wanted || h.slug === slugify(target.heading!),
    );
    if (index < 0) return null;
    const heading = note.headings[index]!;
    const next = note.headings.slice(index + 1).find((h) => h.level <= heading.level);
    return trimBlank(lines.slice(heading.line, next ? next.line : lines.length)).join('\n');
  }
  return trimBlank(lines.slice(outline.bodyStart)).join('\n');
}

function dedent(lines: string[]): string {
  const widths = lines.filter((l) => l.trim() !== '').map((l) => /^[ \t]*/.exec(l)![0].length);
  const cut = widths.length > 0 ? Math.min(...widths) : 0;
  return trimBlank(lines.map((l) => l.slice(Math.min(cut, /^[ \t]*/.exec(l)![0].length)))).join('\n');
}

function trimBlank(lines: string[]): string[] {
  let start = 0;
  let end = lines.length;
  while (start < end && lines[start]!.trim() === '') start += 1;
  while (end > start && lines[end - 1]!.trim() === '') end -= 1;
  return lines.slice(start, end);
}

/** An embed that fills a whole line (after the list marker), as Logseq and Obsidian write it. */
const EMBED_LINE_RE =
  /^([ \t]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)?)(?:\{\{embed\s+(\(\([A-Za-z0-9_-]+\)\)|\[\[[^\]\n]+\]\])\s*\}\}|!\[\[([^\]\n]+)\]\])[ \t]*$/;

/** Reads an embed line: the prefix before it and what it points to. */
export function matchEmbedLine(line: string): { prefix: string; ref: TransclusionRef } | null {
  const m = EMBED_LINE_RE.exec(line);
  if (!m) return null;
  const inner = m[2] ?? `[[${m[3]!}]]`;
  const ref = refOf(inner);
  return ref ? { prefix: m[1]!, ref } : null;
}

function refOf(written: string): TransclusionRef | null {
  const block = /^\(\(([A-Za-z0-9_-]+)\)\)$/.exec(written);
  if (block) return { kind: 'block', id: block[1]! };
  const wiki = /^\[\[([^\]|]+)(?:\|[^\]]*)?\]\]$/.exec(written);
  if (!wiki) return null;
  const { target, heading, blockId } = parseWikiInner(wiki[1]!);
  return target ? { kind: 'note', target, heading: heading || null, blockId } : null;
}

/** Identity of what an embed shows, `path#part`: the trail of these stops loops. */
export function transclusionKey(path: string, ref: TransclusionRef): string {
  if (ref.kind === 'block') return `${path}#^${ref.id}`;
  return `${path}#${ref.blockId ? `^${ref.blockId}` : (ref.heading ?? '')}`;
}

export interface ExportLabels {
  /** `From {{title}}`. */
  from: string;
  /** Shown instead of an embed that would include itself. */
  loop: string;
  /** Shown instead of an embed whose target cannot be found. */
  missing: string;
}

const MAX_DEPTH = 6;
const FENCE_RE = /^[ \t]*(`{3,}|~{3,})/;
const INLINE_REF_RE = /\(\(([A-Za-z0-9_-]+)\)\)|\[\[([^\]|\n]+#\^[A-Za-z0-9-]+)\]\]/g;

/**
 * The note as the PDFs print it: every embed line becomes a quote headed
 * “From Note” with the embedded Markdown (expanded again, loops stopped),
 * and every `((id))` or `[[Note#^id]]` becomes the block's text with a
 * footnote naming its note. Code blocks and inline code stay as written.
 */
export async function expandTransclusions(
  markdown: string,
  resolve: TransclusionResolver,
  labels: ExportLabels,
  /** Path of the note being printed: an embed of the whole note is a loop. */
  self?: string,
): Promise<string> {
  const footnotes: string[] = [];
  const cache = new Map<string, Promise<TransclusionSource | null>>();
  const lookup = (ref: TransclusionRef) => {
    const key = JSON.stringify(ref);
    let hit = cache.get(key);
    if (!hit) {
      hit = resolve(ref).catch(() => null);
      cache.set(key, hit);
    }
    return hit;
  };

  const expand = async (text: string, trail: string[]): Promise<string> => {
    const out: string[] = [];
    let fence: string | null = null;
    for (const line of text.split('\n')) {
      const fenceMatch = FENCE_RE.exec(line);
      if (fence) {
        if (fenceMatch && fenceMatch[1]![0] === fence[0] && fenceMatch[1]!.length >= fence.length) fence = null;
        out.push(line);
        continue;
      }
      if (fenceMatch) {
        fence = fenceMatch[1]!;
        out.push(line);
        continue;
      }
      const embed = matchEmbedLine(line);
      // `![[map.png]]` shows a picture, not a note: the exports draw it.
      if (embed && !(embed.ref.kind === 'note' && isPicturePath(embed.ref.target))) {
        out.push(...(await embedLines(embed.prefix, embed.ref, trail)));
        continue;
      }
      out.push(await replaceRefs(line));
    }
    return out.join('\n');
  };

  const embedLines = async (prefix: string, ref: TransclusionRef, trail: string[]): Promise<string[]> => {
    const continuation = ' '.repeat(prefix.length);
    const source = await lookup(ref);
    if (!source) return [`${prefix}> *${labels.missing}*`];
    const key = transclusionKey(source.path, ref);
    if (trail.includes(key) || trail.length >= MAX_DEPTH) return [`${prefix}> *${labels.loop}*`];
    const body = await expand(source.markdown, [...trail, key]);
    const header = `${prefix}> **${escapeInline(labels.from.replace('{{title}}', source.title))}**`;
    const quoted = body.split('\n').map((l) => `${continuation}>${l === '' ? '' : ` ${l}`}`);
    return [header, `${continuation}>`, ...quoted];
  };

  const replaceRefs = async (line: string): Promise<string> => {
    if (!line.includes('((') && !line.includes('#^')) return line;
    const parts = splitInlineCode(line);
    let result = '';
    for (const part of parts) {
      if (part.code) {
        result += part.text;
        continue;
      }
      let last = 0;
      for (const m of part.text.matchAll(INLINE_REF_RE)) {
        const at = m.index ?? 0;
        result += part.text.slice(last, at);
        last = at + m[0].length;
        const ref: TransclusionRef = m[1]
          ? { kind: 'block', id: m[1] }
          : (refOf(`[[${m[2]!}]]`) as TransclusionRef);
        const source = await lookup(ref);
        if (!source) {
          result += m[0];
          continue;
        }
        footnotes.push(labels.from.replace('{{title}}', source.title));
        result += `${blockRefText(source.markdown)}[^doku-ref-${footnotes.length}]`;
      }
      result += part.text.slice(last);
    }
    return result;
  };

  const body = await expand(markdown, self === undefined ? [] : [`${self}#`]);
  if (footnotes.length === 0) return body;
  const notes = footnotes.map((text, index) => `[^doku-ref-${index + 1}]: ${escapeInline(text)}`);
  return `${body.replace(/\s+$/, '')}\n\n${notes.join('\n')}\n`;
}

/**
 * What a `((id))` shows in place: the first line of the block without its
 * list marker, task keyword or trailing `^id`.
 */
export function blockRefText(markdown: string): string {
  const firstLine = markdown.split('\n', 1)[0] ?? '';
  return firstLine
    .replace(/^[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+/, '')
    .replace(TASK_KEYWORD_RE, '')
    .replace(/(?:^|[ \t]+)\^[A-Za-z0-9-]+[ \t]*$/, '')
    .trim();
}

function splitInlineCode(line: string): Array<{ text: string; code: boolean }> {
  const parts: Array<{ text: string; code: boolean }> = [];
  const re = /(`+)[^`]*?\1/g;
  let last = 0;
  for (const m of line.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) parts.push({ text: line.slice(last, at), code: false });
    parts.push({ text: m[0], code: true });
    last = at + m[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last), code: false });
  return parts;
}

function escapeInline(text: string): string {
  return text.replace(/([*_`[\]\\])/g, '\\$1');
}
