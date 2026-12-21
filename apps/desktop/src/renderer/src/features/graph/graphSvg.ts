import type { GraphModel } from '@doku/domain';
import type { GraphTheme, NodeLook } from './graphTheme.js';
import type { GraphPositions } from './runLayout.js';

const MARGIN = 40;

/** Characters XML does not allow at all: control characters and lone surrogates. */
// eslint-disable-next-line no-control-regex
const NOT_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

const escapeXml = (text: string) =>
  text
    .replace(NOT_XML, '')
    .replace(/[<>&"']/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[char]!);

const round = (value: number) => Math.round(value * 10) / 10;

/**
 * The graph as a standalone SVG (PRD V2.13: export), drawn like the view:
 * links under nodes, every label under its node, the theme's surface as
 * background. Coordinates are those of the layout, moved to start at the margin.
 */
export function graphSvg(model: GraphModel, positions: GraphPositions, looks: Map<string, NodeLook>, theme: GraphTheme): string {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  model.nodes.forEach((node, index) => {
    const { radius } = looks.get(node.id)!;
    minX = Math.min(minX, positions[2 * index]! - radius);
    maxX = Math.max(maxX, positions[2 * index]! + radius);
    minY = Math.min(minY, positions[2 * index + 1]! - radius);
    maxY = Math.max(maxY, positions[2 * index + 1]! + radius + 16);
  });
  if (model.nodes.length === 0) minX = minY = maxX = maxY = 0;
  const width = round(maxX - minX + 2 * MARGIN);
  const height = round(maxY - minY + 2 * MARGIN);
  const x = (index: number) => round(positions[2 * index]! - minX + MARGIN);
  const y = (index: number) => round(positions[2 * index + 1]! - minY + MARGIN);
  const at = new Map(model.nodes.map((node, index) => [node.id, index]));

  const lines = model.edges
    .map((edge) => {
      const a = at.get(edge.source)!;
      const b = at.get(edge.target)!;
      const dash = edge.kind === 'tag' ? ' stroke-dasharray="3 3"' : '';
      return `<line x1="${x(a)}" y1="${y(a)}" x2="${x(b)}" y2="${y(b)}"${dash}/>`;
    })
    .join('');
  let circles = '';
  let labels = '';
  model.nodes.forEach((node, index) => {
    const look = looks.get(node.id)!;
    const label = escapeXml(node.label);
    circles += `<circle cx="${x(index)}" cy="${y(index)}" r="${round(look.radius)}" fill="${escapeXml(look.color)}"><title>${label}</title></circle>`;
    labels += `<text x="${x(index)}" y="${round(y(index) + look.radius + 11)}">${label}</text>`;
  });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="100%" height="100%" fill="${escapeXml(theme.surface)}"/>`,
    `<g stroke="${escapeXml(theme.edge)}" stroke-width="1" stroke-opacity="0.6">${lines}</g>`,
    `<g>${circles}</g>`,
    `<g fill="${escapeXml(theme.label)}" font-family="${escapeXml(theme.font)}, sans-serif" font-size="10" text-anchor="middle">${labels}</g>`,
    '</svg>',
  ].join('');
}
