import {
  canvasPreset,
  drawingOrder,
  edgeGeometry,
  isCanvasHexColor,
  noteTitleFromPath,
  rectOf,
  unionRect,
  SIDE_NORMALS,
  type CanvasColor,
  type CanvasData,
  type CanvasNode,
  type CanvasSide,
  type Point,
} from '@doku/domain';
import { edgeEnds, isImagePath, linkHost } from './canvasInteractions.js';

/** Colours and font of the theme the image is drawn in, read from the design tokens. */
export interface CanvasTheme {
  surface: string;
  card: string;
  border: string;
  text: string;
  muted: string;
  edge: string;
  font: string;
  /** `--color-canvas-1` … `-6`, the six preset colours. */
  presets: string[];
}

const TOKEN_NAMES = {
  surface: '--color-base',
  card: '--color-surface',
  border: '--color-border-strong',
  text: '--color-text-primary',
  muted: '--color-text-secondary',
  edge: '--color-text-secondary',
  font: '--font-sans',
} as const;

/** The theme as the app shows it now. */
export function readCanvasTheme(element: Element = document.documentElement): CanvasTheme {
  const style = getComputedStyle(element);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    surface: read(TOKEN_NAMES.surface, '#f7f5f2'),
    card: read(TOKEN_NAMES.card, '#ffffff'),
    border: read(TOKEN_NAMES.border, '#8a8580'),
    text: read(TOKEN_NAMES.text, '#1a1816'),
    muted: read(TOKEN_NAMES.muted, '#5c5752'),
    edge: read(TOKEN_NAMES.edge, '#5c5752'),
    font: read(TOKEN_NAMES.font, 'sans-serif'),
    presets: [1, 2, 3, 4, 5, 6].map((index) => read(`--color-canvas-${index}`, '#808080')),
  };
}

/** The colour a node or edge is drawn in, or null for none. */
export function resolveCanvasColor(color: CanvasColor | undefined, presets: readonly string[]): string | null {
  const preset = canvasPreset(color);
  if (preset !== null) return presets[preset - 1] ?? null;
  return isCanvasHexColor(color) ? color : null;
}

// eslint-disable-next-line no-control-regex
const NOT_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

const escapeXml = (text: string) =>
  text
    .replace(NOT_XML, '')
    .replace(/[<>&"']/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[char]!);

const round = (value: number) => Math.round(value * 10) / 10;

/** Markdown as plain lines: marks, link brackets and code fences left out. */
export function plainLines(markdown: string): string[] {
  return markdown
    .replace(/```[^\n]*\n?/g, '')
    .split('\n')
    .map((line) =>
      line
        .replace(/^\s*#{1,6}\s+/, '')
        .replace(/^\s*[-*+]\s+\[[ xX]\]\s+/, '☐ ')
        .replace(/^\s*[-*+]\s+/, '• ')
        .replace(/^\s*>\s?/, '')
        .replace(/!?\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g, (_all, target: string, alias?: string) => alias ?? target)
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\{\{cloze\s+([^}]*)\}\}/gi, '$1')
        // Paired marks only: `MARK_CARD`, `2 * 3` and snake_case keep their characters.
        .replace(/`([^`]+)`/g, '$1')
        .replace(/(\*\*|~~|==)(?=\S)(.+?)(?<=\S)\1/g, '$2')
        .replace(/(?<!\w)__(?=\S)(.+?)(?<=\S)__(?!\w)/g, '$1')
        .replace(/\*(?=\S)([^*]+?)(?<=\S)\*/g, '$1')
        .replace(/(?<!\w)_(?=\S)([^_]+?)(?<=\S)_(?!\w)/g, '$1'),
    );
}

/** Lines cut to fit `width` at about `fontSize × 0.55` per character, at most `maxLines`. */
export function wrapLines(lines: readonly string[], width: number, fontSize: number, maxLines: number): string[] {
  const perLine = Math.max(4, Math.floor(width / (fontSize * 0.55)));
  const out: string[] = [];
  for (const line of lines) {
    if (out.length >= maxLines) break;
    if (!line.trim()) {
      if (out.length > 0) out.push('');
      continue;
    }
    let rest = line.trim();
    while (rest && out.length < maxLines) {
      if (rest.length <= perLine) {
        out.push(rest);
        break;
      }
      const cut = rest.lastIndexOf(' ', perLine);
      const at = cut > perLine / 3 ? cut : perLine;
      out.push(rest.slice(0, at).trimEnd());
      rest = rest.slice(at).trimStart();
    }
  }
  if (out.length === maxLines && lines.join(' ').length > out.join(' ').length + 1) {
    out[maxLines - 1] = `${out[maxLines - 1]!.replace(/.$/, '')}…`;
  }
  return out;
}

/** A small arrow head with its tip on `tip`, pointing into the node through `side`. */
export function arrowHead(tip: Point, side: CanvasSide, size = 10): string {
  const n = SIDE_NORMALS[side];
  const base = { x: tip.x + n.x * size, y: tip.y + n.y * size };
  const half = size * 0.55;
  const a = { x: base.x - n.y * half, y: base.y + n.x * half };
  const b = { x: base.x + n.y * half, y: base.y - n.x * half };
  return `${round(tip.x)},${round(tip.y)} ${round(a.x)},${round(a.y)} ${round(b.x)},${round(b.y)}`;
}

const MARGIN = 40;
const FONT = 14;
const LINE = 20;
const PAD = 14;

/**
 * The canvas as a standalone SVG (PRD V2.14: PNG/SVG export and PDF): groups, then edges, then the
 * other nodes, in the theme's colours. Text is drawn as plain wrapped lines (Markdown marks left
 * out); images are named, not embedded, so the file stays self-contained and small. `idPrefix`
 * keeps the clip ids apart when several pictures share a page.
 */
export function canvasSvg(canvas: CanvasData, theme: CanvasTheme, idPrefix = 'c'): string {
  const box = unionRect(canvas.nodes.map(rectOf)) ?? { x: 0, y: 0, width: 0, height: 0 };
  // Group names sit above their group.
  const top = Math.min(box.y, ...canvas.nodes.filter((node) => node.type === 'group' && node.label).map((node) => node.y - 28));
  const left = box.x;
  const width = round(box.width + MARGIN * 2);
  const height = round(box.y + box.height - top + MARGIN * 2);
  const dx = MARGIN - left;
  const dy = MARGIN - top;
  const byId = new Map(canvas.nodes.map((node) => [node.id, node]));
  const font = escapeXml(theme.font);

  const groups: string[] = [];
  const cards: string[] = [];
  drawingOrder(canvas.nodes).forEach((node, index) => {
    const color = resolveCanvasColor(node.color, theme.presets);
    const x = round(node.x + dx);
    const y = round(node.y + dy);
    const w = round(node.width);
    const h = round(node.height);
    if (node.type === 'group') {
      const stroke = escapeXml(color ?? theme.border);
      groups.push(
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${stroke}" fill-opacity="0.08" stroke="${stroke}" stroke-width="1.5"/>`,
      );
      if (node.label) {
        groups.push(
          `<text x="${x}" y="${round(y - 10)}" fill="${escapeXml(theme.text)}" font-size="16" font-weight="600">${escapeXml(node.label)}</text>`,
        );
      }
      return;
    }
    const clip = `${idPrefix}${index}`;
    const stroke = escapeXml(color ?? theme.border);
    const parts = [
      `<clipPath id="${clip}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/></clipPath>`,
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${escapeXml(theme.card)}" stroke="${stroke}" stroke-width="${color ? 2 : 1}"/>`,
    ];
    if (color) parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${stroke}" fill-opacity="0.08"/>`);
    const { heading, body } = cardText(node);
    const room = Math.max(1, Math.floor((h - PAD * 2 - (heading ? LINE + 4 : 0)) / LINE));
    let cursor = y + PAD + FONT;
    const texts: string[] = [];
    if (heading) {
      texts.push(`<text x="${x + PAD}" y="${round(cursor)}" font-weight="600" fill="${escapeXml(theme.text)}">${escapeXml(wrapLines([heading], w - PAD * 2, FONT, 1)[0] ?? '')}</text>`);
      cursor += LINE + 4;
    }
    for (const line of wrapLines(body.lines, w - PAD * 2, FONT, room)) {
      if (line) {
        texts.push(`<text x="${x + PAD}" y="${round(cursor)}" fill="${escapeXml(body.muted ? theme.muted : theme.text)}">${escapeXml(line)}</text>`);
      }
      cursor += LINE;
    }
    parts.push(`<g clip-path="url(#${clip})">${texts.join('')}</g>`);
    cards.push(parts.join(''));
  });

  const edges: string[] = [];
  for (const edge of canvas.edges) {
    const ends = edgeEnds(byId, edge);
    if (!ends) continue;
    const move = (rect: typeof ends.from) => ({ ...rect, x: rect.x + dx, y: rect.y + dy });
    const geometry = edgeGeometry(move(ends.from), ends.fromSide, move(ends.to), ends.toSide);
    const color = escapeXml(resolveCanvasColor(edge.color, theme.presets) ?? theme.edge);
    edges.push(`<path d="${geometry.path}" fill="none" stroke="${color}" stroke-width="2"/>`);
    if ((edge.toEnd ?? 'arrow') === 'arrow') edges.push(`<polygon points="${arrowHead(geometry.end, ends.toSide)}" fill="${color}"/>`);
    if (edge.fromEnd === 'arrow') edges.push(`<polygon points="${arrowHead(geometry.start, ends.fromSide)}" fill="${color}"/>`);
    if (edge.label) {
      const label = escapeXml(edge.label);
      const labelWidth = round(edge.label.length * FONT * 0.55 + 16);
      edges.push(
        `<rect x="${round(geometry.middle.x - labelWidth / 2)}" y="${round(geometry.middle.y - 13)}" width="${labelWidth}" height="26" rx="6" fill="${escapeXml(theme.surface)}"/>`,
        `<text x="${round(geometry.middle.x)}" y="${round(geometry.middle.y + 5)}" text-anchor="middle" fill="${escapeXml(theme.text)}">${label}</text>`,
      );
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${font}, sans-serif" font-size="${FONT}">`,
    `<rect width="100%" height="100%" fill="${escapeXml(theme.surface)}"/>`,
    `<g>${groups.join('')}</g>`,
    `<g>${edges.join('')}</g>`,
    `<g>${cards.join('')}</g>`,
    '</svg>',
  ].join('');
}

function cardText(node: Exclude<CanvasNode, { type: 'group' }>): {
  heading: string | null;
  body: { lines: string[]; muted: boolean };
} {
  switch (node.type) {
    case 'text':
      return { heading: null, body: { lines: plainLines(node.text), muted: false } };
    case 'file':
      return {
        heading: isImagePath(node.file) ? node.file.split('/').pop() ?? node.file : noteTitleFromPath(node.file),
        body: { lines: [node.file + (node.subpath ?? '')], muted: true },
      };
    case 'link':
      return { heading: linkHost(node.url), body: { lines: [node.url], muted: true } };
  }
}
