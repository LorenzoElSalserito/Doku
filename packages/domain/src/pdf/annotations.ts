/**
 * PDF highlights as blocks (PRD V2.15). Each highlight of `<folder>/<name>.pdf` is one list item
 * of the note `<folder>/<name>.annotations.md`, with a link back to the page and the highlight
 * (`[[<pdf>#page=12&hl=<id>]]`) and the block id `^<id>`: it can be cited like any block. Where
 * the highlight sits on the page is kept apart (`.doku/pdf-annotations.json`); the note decides
 * which highlights exist.
 */
import { noteTitleFromPath, vaultPathDirname } from '../vault/paths';

export const PDF_HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'red', 'purple'] as const;
export type PdfHighlightColor = (typeof PDF_HIGHLIGHT_COLORS)[number];

/** A rectangle on a page, in fractions of the page width and height (0–1). */
export type PdfRect = [x: number, y: number, width: number, height: number];

export interface PdfHighlight {
  id: string;
  /** 1-based page number. */
  page: number;
  kind: 'text' | 'area';
  color: PdfHighlightColor;
  rects: PdfRect[];
  /** The text highlighted (empty for an area). */
  text: string;
}

const PDF_EXTENSION = /\.pdf$/i;
const MAX_BLOCK_TEXT = 500;

export function isPdfPath(path: string): boolean {
  return PDF_EXTENSION.test(path);
}

/** `papers/Paper.pdf` → `papers/Paper.annotations.md`. */
export function annotationsNotePath(pdfPath: string): string {
  const folder = vaultPathDirname(pdfPath);
  const name = pdfPath.slice(pdfPath.lastIndexOf('/') + 1).replace(PDF_EXTENSION, '');
  return `${folder ? `${folder}/` : ''}${name}.annotations.md`;
}

/** `page=12&hl=ab12cd34` (the part after `#` in a link to a PDF). */
export function pdfFragment(page: number, highlight?: string): string {
  return highlight ? `page=${page}&hl=${highlight}` : `page=${page}`;
}

/** Page and highlight named by a link fragment; anything else in it is ignored. */
export function parsePdfFragment(fragment: string | null | undefined): { page: number | null; highlight: string | null } {
  let page: number | null = null;
  let highlight: string | null = null;
  for (const part of (fragment ?? '').replace(/^#/, '').split('&')) {
    const [key, value = ''] = part.split('=');
    if (key === 'page' && /^\d{1,6}$/.test(value) && Number(value) > 0) page = Number(value);
    else if (key === 'hl' && /^[A-Za-z0-9_-]{1,64}$/.test(value)) highlight = value;
  }
  return { page, highlight };
}

/** Task markers that would turn a block starting with them into a task (`TODO …`). */
const LEADING_MARKER = /^(TODO|DOING|DONE|LATER|NOW|WAITING|IN-PROGRESS|CANCELED|CANCELLED)(?=\s|$)/;

/**
 * PDF text as plain text of a block: links, block references, tags, a trailing `^id`, a leading
 * checkbox, quote, list or heading mark and a leading task marker stay text.
 */
function blockText(raw: string): string {
  const clipped = raw.replace(/\s+/g, ' ').trim();
  const text = clipped.length > MAX_BLOCK_TEXT ? `${clipped.slice(0, MAX_BLOCK_TEXT)}…` : clipped;
  return text
    .replace(/\[\[|\]\]|\(\(|\)\)/g, (mark) => `\\${mark[0]}\\${mark[1]}`)
    .replace(/(^|\s)#/g, '$1\\#')
    .replace(/\s\^([A-Za-z0-9_-]+)$/, ' \\^$1')
    .replace(/^\[([ xX])\]/, '\\[$1]')
    .replace(/^([>*+-])/, '\\$1')
    .replace(/^(\d+)([.)])/, '$1\\$2')
    .replace(/::/g, ':\\:')
    .replace(LEADING_MARKER, (marker) => `&#${marker.charCodeAt(0)};${marker.slice(1)}`);
}

/** The block of one highlight: its text (or the area label), the link back and the block id. */
export function highlightBlock(pdfPath: string, highlight: Pick<PdfHighlight, 'id' | 'page' | 'text'>, areaLabel: string): string {
  const shown = blockText(highlight.text) || blockText(areaLabel);
  return `- ${shown} [[${pdfPath}#${pdfFragment(highlight.page, highlight.id)}]] ^${highlight.id}`;
}

/** The annotations note with `block` added at the end (a new note starts with its title). */
export function appendHighlightBlock(source: string | null, pdfPath: string, block: string): string {
  if (source === null || source.trim() === '') return `# ${noteTitleFromPath(pdfPath)}\n\n${block}\n`;
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const body = source.endsWith('\n') ? source : `${source}${newline}`;
  return `${body}${block}${newline}`;
}

/** Ids of the highlights still in the annotations note (a link with `hl=<id>`). */
export function highlightIdsInNote(source: string): Set<string> {
  const ids = new Set<string>();
  for (const match of source.matchAll(/\[\[[^\]\n]*#[^\]\n]*\bhl=([A-Za-z0-9_-]+)[^\]\n]*\]\]/g)) ids.add(match[1]!);
  return ids;
}

/**
 * The note without the block of highlight `id`: the list item that ends with `^<id>` and links to
 * the highlight. Lines written under it stay, moved out one level, so nothing the user wrote is lost.
 */
export function removeHighlightBlock(source: string, id: string): string {
  const lines = source.split('\n');
  const tail = new RegExp(`\\s\\^${id.replace(/[^A-Za-z0-9_-]/g, '')}\\s*$`);
  const start = lines.findIndex((line) => tail.test(line) && line.includes(`hl=${id}`));
  if (start < 0) return source;
  const indentOf = (line: string) => /^[ \t]*/.exec(line)![0].length;
  const indent = indentOf(lines[start]!);
  let end = start + 1;
  while (end < lines.length && lines[end]!.trim() !== '' && indentOf(lines[end]!) > indent) end += 1;
  const children = lines.slice(start + 1, end);
  const shift = children.length > 0 ? Math.min(...children.map(indentOf)) - indent : 0;
  lines.splice(start, end - start, ...children.map((line) => line.slice(Math.min(shift, indentOf(line)))));
  return lines.join('\n');
}
