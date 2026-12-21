import { rasterize } from '../export/captureVisualAssets.js';

/** Longest side of a PNG, in pixels: larger boards are drawn smaller. */
const MAX_PNG_SIDE = 8192;

function svgSize(svg: string): { width: number; height: number } {
  const width = Number(/\bwidth="([\d.]+)"/.exec(svg)?.[1] ?? 0);
  const height = Number(/\bheight="([\d.]+)"/.exec(svg)?.[1] ?? 0);
  return { width, height };
}

/** The canvas image as base64 PNG, at twice its size when that fits. */
function canvasPng(svg: string): Promise<string> {
  const { width, height } = svgSize(svg);
  const scale = Math.min(2, MAX_PNG_SIDE / Math.max(1, width, height));
  return rasterize(svg, width, height, scale);
}

/** Asks where to save the image and writes it; the path written, or null when cancelled. */
export async function saveCanvasImage(svg: string, format: 'png' | 'svg', name: string): Promise<string | null> {
  const data = format === 'svg' ? svg : await canvasPng(svg);
  const { outputPath } = await window.doku.exports.exportImage({ format, name, data });
  return outputPath;
}
