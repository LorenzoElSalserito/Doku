/**
 * A book: several notes printed as one PDF (PRD V2.18).
 *
 * Each note becomes a chapter that opens with its title, carrying the anchor
 * `doku-note-<n>`. Links to a note of the book become links to its chapter,
 * so the PDF jumps there; links to notes left out stay as they are (the
 * export prints them as text). Front matter is dropped, a first heading that
 * repeats the title is dropped, and the headings of a note that has its own
 * H1 move one level down, under the chapter title. A tag index can close the
 * book: every tag with the chapters that carry it.
 *
 * Pure: the vault is seen through a `LinkCatalog`; the note contents arrive
 * already printable (embeds expanded, queries and canvases resolved).
 */
import { applyTextEdits, type TextEdit } from '../links/rename';
import { resolveLink, type LinkCatalog } from '../links/resolve';
import { escapeDestinationPath } from '../links/destination';
import { linkSpanAt } from '../links/spans';
import { noteBody } from '../markdown/frontmatter';
import { pictureAlt, type FileCatalog } from './markdown';
import { parseNote } from '../markdown/parse';
import { isPicturePath, joinVaultPath, vaultPathDirname } from '../vault/paths';

export interface BookChapter {
  /** Vault-relative path of the note. */
  path: string;
  title: string;
  /** The note, ready to print. */
  content: string;
  /** Normalized tags, without `#`. */
  tags: readonly string[];
}

export interface BookOptions {
  /** Every note of the vault, to resolve links as the preview does. */
  catalog: LinkCatalog;
  /** Heading of the tag index; null leaves the index out. */
  tagIndex: string | null;
  /**
   * Where the picture at `vaultPath` lives on disk, so that it prints whatever folder its
   * note is in. Null keeps the link as written.
   */
  attachment?: (vaultPath: string) => string | null;
  /** The vault's files: a picture is found by its path, else by its name, as the other exports do. */
  files?: FileCatalog;
}

/** Anchor of the chapter at `index` (0-based) in the book. */
export const bookAnchor = (index: number): string => `doku-note-${index + 1}`;

export const BOOK_TAG_INDEX_ANCHOR = 'doku-tag-index';
/** Class of the tag index heading: the export adds page numbers to its links. */
export const BOOK_TAG_INDEX_CLASS = 'doku-book-index';

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const ATX = /^( {0,3})(#{1,6})(?=\s|$)/;
const EXTERNAL = /^[A-Za-z][A-Za-z0-9+.-]*:|^\/|^#/;

export function assembleBook(chapters: readonly BookChapter[], options: BookOptions): string {
  const anchors = new Map<string, string>();
  chapters.forEach((chapter, index) => {
    if (!anchors.has(chapter.path)) anchors.set(chapter.path, bookAnchor(index));
  });
  const parts = chapters.map((chapter, index) => chapterMarkdown(chapter, bookAnchor(index), anchors, options));
  if (options.tagIndex !== null) {
    const index = tagIndexMarkdown(chapters, options.tagIndex);
    if (index) parts.push(index);
  }
  return `${parts.join('\n\n')}\n`;
}

function chapterMarkdown(
  chapter: BookChapter,
  anchor: string,
  anchors: ReadonlyMap<string, string>,
  options: BookOptions,
): string {
  const source = chapter.content.replace(/\r\n?/g, '\n');
  const body = noteBody(source);
  const linked = applyTextEdits(body, linkEdits(chapter.path, body, anchors, options));
  const text = closeOpenFence(shiftHeadings(linked, chapter.title).trim());
  const heading = `# ${escapeHeading(chapter.title)} {#${anchor}}`;
  return text ? `${heading}\n\n${text}` : heading;
}

function linkEdits(
  path: string,
  body: string,
  anchors: ReadonlyMap<string, string>,
  options: BookOptions,
): TextEdit[] {
  const lines = body.split('\n');
  const edits: TextEdit[] = [];
  for (const link of parseNote(path, body).links) {
    const lineText = lines[link.line] ?? '';
    const span = linkSpanAt(lineText, link);
    if (!span || span.syntax === 'ref') continue;
    if (link.kind === 'embed') {
      const picture = pictureEdit(path, link.target, link.alias, span, options);
      if (picture) edits.push({ line: link.line, ...picture });
      continue;
    }
    const resolved = resolveLink(link, path, options.catalog);
    const target = resolved.status === 'resolved' ? anchors.get(resolved.path) : undefined;
    if (!target) continue;
    const label = link.alias?.trim() || (link.heading ? `${noteName(link.target)} › ${link.heading}` : noteName(link.target));
    edits.push({ line: link.line, start: span.start, end: span.end, text: `[${escapeLabel(label)}](#${target})` });
  }
  return edits;
}

type PictureSpan = NonNullable<ReturnType<typeof linkSpanAt>>;

/** A relative picture points at its file on disk; `![[a.png]]` becomes a Markdown image. */
function pictureEdit(
  path: string,
  target: string,
  alias: string | null,
  span: PictureSpan,
  options: Pick<BookOptions, 'attachment' | 'files'>,
): Omit<TextEdit, 'line'> | null {
  if (!options.attachment || EXTERNAL.test(target)) return null;
  const vaultPath = options.files ? options.files.find(target, path) : joinVaultPath(vaultPathDirname(path), target);
  const found = vaultPath ? options.attachment(vaultPath) : null;
  return found ? pictureAt(found, target, alias, span) : null;
}

/** The edit that points the picture written at `span` to `found`, a path on disk. */
function pictureAt(found: string, target: string, alias: string | null, span: PictureSpan): Omit<TextEdit, 'line'> | null {
  // pandoc reads `%`, `#` and `?` in a destination, and `<…>` ends at `>`: written escaped, the path is kept whole.
  const located = escapeDestinationPath(found).replace(/</g, '%3C').replace(/>/g, '%3E');
  if (span.syntax === 'wiki') {
    if (!isPicturePath(target)) return null;
    return { start: span.start, end: span.end, text: `![${escapeLabel(pictureAlt(alias))}](<${located}>)` };
  }
  const start = span.angle ? span.targetStart - 1 : span.targetStart;
  const end = span.angle ? span.targetEnd + 1 : span.targetEnd;
  if (start === end) return null;
  return { start, end, text: `<${located}>` };
}

/** Where the pictures of a note are on disk, found the way its preview finds them. */
export interface PicturePlaces {
  /** A picture written `![[map.png]]`: where the vault has it, or null. */
  embedded: (target: string) => string | null;
  /** A picture written `![](img/map.png)`, relative to the note's folder: where that is, or null. */
  relative: (target: string) => string | null;
}

/**
 * A note printed on its own, from a folder of the export's: each relative picture, and each
 * `![[picture.png]]`, points at its file on disk, the one the preview shows. Pictures `places`
 * cannot place, and pictures on the web, keep the link as written.
 */
export function placePictures(path: string, content: string, places: PicturePlaces): string {
  const source = content.replace(/\r\n?/g, '\n');
  const lines = source.split('\n');
  const edits: TextEdit[] = [];
  for (const link of parseNote(path, source).links) {
    if (link.kind !== 'embed' || EXTERNAL.test(link.target)) continue;
    const span = linkSpanAt(lines[link.line] ?? '', link);
    if (!span || span.syntax === 'ref') continue;
    const wiki = span.syntax === 'wiki';
    if (wiki && !isPicturePath(link.target)) continue;
    const found = wiki ? places.embedded(link.target) : places.relative(link.target);
    const picture = found ? pictureAt(found, link.target, link.alias, span) : null;
    if (picture) edits.push({ line: link.line, ...picture });
  }
  return edits.length ? applyTextEdits(source, edits) : content;
}

/** Drops a first heading equal to the title; a note with its own H1 moves one level down. */
function shiftHeadings(text: string, title: string): string {
  const lines = text.split('\n');
  const headings: number[] = [];
  let fence: string | null = null;
  lines.forEach((line, index) => {
    if (FENCE.test(line)) {
      fence = fenceAfter(fence, line);
      return;
    }
    if (fence === null && ATX.test(line)) headings.push(index);
  });
  const first = headings[0];
  if (first !== undefined && lines.slice(0, first).every((line) => line.trim() === '')) {
    const match = ATX.exec(lines[first]!);
    const words = lines[first]!.slice(match![0].length).replace(/\s#+\s*$/, '').trim();
    if (match![2] === '#' && words.toLowerCase() === title.trim().toLowerCase()) {
      lines[first] = '';
      headings.shift();
    }
  }
  if (!headings.some((index) => ATX.exec(lines[index]!)![2] === '#')) return lines.join('\n');
  for (const index of headings) {
    lines[index] = lines[index]!.replace(ATX, (_, indent: string, hashes: string) =>
      `${indent}${'#'.repeat(Math.min(6, hashes.length + 1))}`,
    );
  }
  return lines.join('\n');
}

/** A note that ends inside a code fence must not swallow the next chapter. */
function closeOpenFence(text: string): string {
  let fence: string | null = null;
  for (const line of text.split('\n')) fence = fenceAfter(fence, line);
  return fence === null ? text : `${text}\n${fence}`;
}

/**
 * The code fence open after `line`, given the one open before it: a fence
 * closes only on the same character, at least as long, with nothing after it.
 */
function fenceAfter(open: string | null, line: string): string | null {
  const marker = FENCE.exec(line)?.[1];
  if (!marker) return open;
  if (open === null) return marker;
  const closes = marker[0] === open[0] && marker.length >= open.length && line.trim() === marker;
  return closes ? null : open;
}

function tagIndexMarkdown(chapters: readonly BookChapter[], heading: string): string | null {
  const byTag = new Map<string, number[]>();
  chapters.forEach((chapter, index) => {
    for (const tag of new Set(chapter.tags)) {
      const list = byTag.get(tag);
      if (list) list.push(index);
      else byTag.set(tag, [index]);
    }
  });
  if (byTag.size === 0) return null;
  const tags = [...byTag.keys()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }) || a.localeCompare(b));
  const rows = tags.map((tag) => {
    const entries = byTag.get(tag)!.map((index) => `[${escapeLabel(chapters[index]!.title)}](#${bookAnchor(index)})`);
    return `- **#${escapeLabel(tag)}**: ${entries.join('; ')}`;
  });
  return `# ${escapeHeading(heading)} {#${BOOK_TAG_INDEX_ANCHOR} .${BOOK_TAG_INDEX_CLASS}}\n\n${rows.join('\n')}`;
}

/** `folder/Note.md` → `Note`: a link labelled as written, as the preview does. */
function noteName(target: string): string {
  const last = target.split('/').pop() ?? target;
  return last.replace(/\.(md|markdown|mdown)$/i, '') || target;
}

function escapeLabel(text: string): string {
  return text.replace(/([\\[\]*_`<>|])/g, '\\$1');
}

function escapeHeading(text: string): string {
  return escapeLabel(text.replace(/\s+/g, ' ').trim()).replace(/([{}#])/g, '\\$1');
}
