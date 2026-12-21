import type { PdfRect } from '@doku/domain';

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const round = (value: number) => Math.round(value * 10_000) / 10_000;

/** A box on the screen as fractions of the page box it falls in; null when it is outside. */
export function toPageRect(box: Box, page: Box): PdfRect | null {
  if (page.width <= 0 || page.height <= 0) return null;
  const left = clamp((box.left - page.left) / page.width);
  const top = clamp((box.top - page.top) / page.height);
  const right = clamp((box.left + box.width - page.left) / page.width);
  const bottom = clamp((box.top + box.height - page.top) / page.height);
  if (right - left <= 0.001 || bottom - top <= 0.001) return null;
  return [round(left), round(top), round(right - left), round(bottom - top)];
}

/**
 * The boxes of a text selection on one page, joined line by line: boxes that overlap
 * vertically and touch horizontally become one (a browser gives one box per text run).
 */
export function selectionRects(boxes: readonly Box[], page: Box): PdfRect[] {
  const rects = boxes
    .map((box) => toPageRect(box, page))
    .filter((rect): rect is PdfRect => rect !== null)
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const joined: PdfRect[] = [];
  for (const [x, y, w, h] of rects) {
    const last = joined.at(-1);
    const sameLine = last && Math.abs(last[1] + last[3] / 2 - (y + h / 2)) < Math.min(last[3], h) / 2;
    if (last && sameLine && x <= last[0] + last[2] + 0.01) {
      const right = Math.max(last[0] + last[2], x + w);
      const top = Math.min(last[1], y);
      const bottom = Math.max(last[1] + last[3], y + h);
      last[2] = round(right - last[0]);
      last[1] = top;
      last[3] = round(bottom - top);
    } else {
      joined.push([x, y, w, h]);
    }
  }
  return joined.slice(0, 500);
}

/** How many times `query` is in `text`, ignoring case. */
export function countMatches(text: string, query: string): number {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return 0;
  const haystack = text.toLocaleLowerCase();
  let count = 0;
  for (let at = haystack.indexOf(needle); at >= 0; at = haystack.indexOf(needle, at + needle.length)) count += 1;
  return count;
}

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 4;

export function clampZoom(value: number): number {
  return Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)) * 100) / 100;
}
