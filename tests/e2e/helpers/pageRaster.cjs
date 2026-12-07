/**
 * Raster of one PDF page at the preview's scale (96 dpi: 1 px = 1 CSS px of
 * the A4 preview page), read from pdftoppm's PPM output: no image library.
 */
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { spawnSync } = require('node:child_process');

function renderPdfPage(pdfPath, outDir, pageNumber = 1, dpi = 96) {
  const prefix = join(outDir, `raster-${pageNumber}`);
  const result = spawnSync('pdftoppm', [
    '-r',
    String(dpi),
    '-f',
    String(pageNumber),
    '-l',
    String(pageNumber),
    pdfPath,
    prefix,
  ]);
  if (result.status !== 0) throw new Error(`pdftoppm failed: ${result.stderr}`);
  const file = readdirSync(outDir).find(
    (name) => name.startsWith(`raster-${pageNumber}`) && name.endsWith('.ppm'),
  );
  return readPpm(join(outDir, file));
}

/** Binary PPM (P6, 8-bit). */
function readPpm(path) {
  const bytes = readFileSync(path);
  const fields = [];
  let offset = 0;
  while (fields.length < 4) {
    while (/\s/.test(String.fromCharCode(bytes[offset]))) offset += 1;
    if (bytes[offset] === 0x23) {
      while (bytes[offset] !== 0x0a) offset += 1;
      continue;
    }
    let token = '';
    while (!/\s/.test(String.fromCharCode(bytes[offset]))) {
      token += String.fromCharCode(bytes[offset]);
      offset += 1;
    }
    fields.push(token);
  }
  if (fields[0] !== 'P6' || fields[3] !== '255') throw new Error(`unsupported PPM ${fields.join(' ')}`);
  return {
    width: Number(fields[1]),
    height: Number(fields[2]),
    data: bytes.subarray(offset + 1),
  };
}

function pixel(image, x, y) {
  const px = Math.round(x);
  const py = Math.round(y);
  const index = (py * image.width + px) * 3;
  return [image.data[index], image.data[index + 1], image.data[index + 2]];
}

/** Darkest pixel inside a box: the ink colour of the glyphs drawn there. */
function inkColour(image, box) {
  let best = [255, 255, 255];
  let bestLuma = Infinity;
  for (let y = Math.ceil(box.top); y < box.bottom; y += 1) {
    for (let x = Math.ceil(box.left); x < box.right; x += 1) {
      const value = pixel(image, x, y);
      const luma = 0.2126 * value[0] + 0.7152 * value[1] + 0.0722 * value[2];
      if (luma < bestLuma) {
        bestLuma = luma;
        best = value;
      }
    }
  }
  return best;
}

/** Largest channel difference between two RGB colours. */
function colourDistance(a, b) {
  return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
}

/**
 * `rgb(1, 2, 3)` / `rgba(1, 2, 3, 0.5)` from getComputedStyle, composited
 * over the white paper the way it is seen on the page.
 */
function parseCssColour(value) {
  const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(value);
  if (!match) throw new Error(`not a colour: ${value}`);
  const alpha = match[4] === undefined ? 1 : Number(match[4]);
  return [1, 2, 3].map((index) => Math.round(Number(match[index]) * alpha + 255 * (1 - alpha)));
}

module.exports = { colourDistance, inkColour, parseCssColour, pixel, renderPdfPage };
