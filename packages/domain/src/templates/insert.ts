/**
 * Putting a rendered template into a note that already has text (PRD
 * V2.11): the body goes where the caret is, and the template's front matter
 * adds the properties the note does not have yet. The note's own values win.
 */
import { parseFrontmatter } from '../markdown/frontmatter';
import { normalizePropertyKey } from '../markdown/properties';

export interface TemplateParts {
  /** Front matter lines of the template, one entry per property (with its continuation lines). */
  properties: { key: string; lines: string[] }[];
  /** The text after the front matter, as written. */
  body: string;
  /** Where `body` starts in the template text. */
  bodyOffset: number;
}

/** Offset in `text` where 0-based line `line` starts (any line ending). */
function lineOffset(text: string, line: number): number {
  const ending = /\r\n|\n|\r/g;
  let offset = 0;
  for (let index = 0; index < line; index += 1) {
    const found = ending.exec(text);
    if (!found) return text.length;
    offset = found.index + found[0].length;
  }
  return offset;
}

/** Splits a template into its front matter properties and its body. */
export function splitTemplate(text: string): TemplateParts {
  const front = parseFrontmatter(text);
  const bom = text.startsWith('\uFEFF') ? 1 : 0;
  if (!front.present) return { properties: [], body: text.slice(bom), bodyOffset: bom };
  const lines = text.slice(bom).split(/\r\n|\n|\r/);
  const properties = front.properties.map((property, index) => ({
    key: property.key,
    lines: lines.slice(property.line, front.propertyEndLines[index]! + 1),
  }));
  const bodyOffset = bom + lineOffset(text.slice(bom), front.bodyStart);
  return { properties, body: text.slice(bodyOffset), bodyOffset };
}

/**
 * `source` with the properties of `parts` it lacks, in its front matter
 * (created when missing), with line endings `eol`. `offset` (a position in
 * `source`) is moved by the lines added before it; the result gives it back.
 */
export function mergeTemplateProperties(
  source: string,
  parts: Pick<TemplateParts, 'properties'>,
  offset: number,
  eol = /\r\n/.test(source) ? '\r\n' : '\n',
): { text: string; offset: number } {
  const front = parseFrontmatter(source);
  const have = new Set(front.properties.map((property) => normalizePropertyKey(property.key)));
  const added = parts.properties.filter((property) => !have.has(normalizePropertyKey(property.key)));
  if (added.length === 0) return { text: source, offset };
  const bom = source.startsWith('\uFEFF') ? '\uFEFF' : '';
  const block = added.flatMap((property) => property.lines).join(eol) + eol;
  if (front.present) {
    // Before the closing `---`: the line before the body.
    const closeAt = bom.length + lineOffset(source.slice(bom.length), front.bodyStart - 1);
    return {
      text: source.slice(0, closeAt) + block + source.slice(closeAt),
      offset: offset >= closeAt ? offset + block.length : offset,
    };
  }
  const head = `---${eol}${block}---${eol}`;
  return { text: bom + head + source.slice(bom.length), offset: offset + head.length };
}

/** `text` with every line ending turned into `eol`. */
const withEol = (text: string, eol: string) => text.replace(/\r\n|\n|\r/g, eol);

/**
 * `source` with `text` in place of `start`–`end`, its line endings turned
 * into `eol` (the note's). `cursor` is a position in `text` (null: its end);
 * `caret` gives it back in the result.
 */
export function replaceRange(
  source: string,
  start: number,
  end: number,
  text: string,
  cursor: number | null,
  eol: string,
): { text: string; caret: number } {
  const inserted = withEol(text, eol);
  const before = cursor === null ? inserted.length : withEol(text.slice(0, cursor), eol).length;
  return { text: source.slice(0, start) + inserted + source.slice(end), caret: start + before };
}

/**
 * `start`–`end` moved past the note's own front matter (and BOM): what goes
 * in at a caret inside it, or at 1:1 as a note opens, lands right after it.
 */
export function bodyRange(source: string, start: number, end: number): { start: number; end: number } {
  const head = splitTemplate(source).bodyOffset;
  return { start: Math.max(start, head), end: Math.max(end, head) };
}

/**
 * The note after a rendered template goes in, as one change: its body in
 * place of `start`–`end` (the selection), its missing properties in the
 * front matter, `caret` where the template's cursor was (or after the body).
 */
export function insertTemplate(
  source: string,
  start: number,
  end: number,
  rendered: { text: string; cursor: number | null },
  eol: string,
): { text: string; caret: number } {
  const parts = splitTemplate(rendered.text);
  const cursor = rendered.cursor === null ? null : Math.max(0, rendered.cursor - parts.bodyOffset);
  const range = bodyRange(source, start, end);
  // A note that ends on its closing `---`: the body starts on a line of its own.
  const glued =
    splitTemplate(source).bodyOffset === source.length && parseFrontmatter(source).present && !/[\r\n]$/.test(source);
  const lead = glued ? eol : '';
  const placed = replaceRange(
    source,
    range.start,
    range.end,
    lead + parts.body,
    cursor === null ? null : lead.length + cursor,
    eol,
  );
  const merged = mergeTemplateProperties(placed.text, parts, placed.caret, eol);
  return { text: merged.text, caret: merged.offset };
}
