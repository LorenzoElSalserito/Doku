import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findVisualFences, materializeVisualAssets } from './visualAssets.js';

const NOTE = '# Trip\n\n```doku-canvas Trip\n{"nodes":[],"edges":[]}\n```\n\n```mermaid\ngraph TD; A-->B\n```\n';

describe('canvases embedded by a note, in a PDF', () => {
  it('counts a canvas fence among the pictures, in source order', () => {
    expect(findVisualFences(NOTE)).toEqual([
      { start: 2, end: 4, kind: 'canvas', index: 0 },
      { start: 6, end: 8, kind: 'mermaid', index: 1 },
    ]);
  });

  it('prints the captured canvas in place of its fence', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'doku-print-'));
    try {
      const result = await materializeVisualAssets(NOTE, [{ index: 0, kind: 'canvas', svg: '<svg xmlns="http://www.w3.org/2000/svg"/>' }], dir, 'png-or-svg');
      expect(result.embedded).toBe(1);
      expect(result.markdown).not.toContain('doku-canvas');
      expect(result.markdown).toContain('```mermaid');
      const file = join(dir, 'visual-0-canvas.svg');
      expect(result.markdown).toContain(`![](${file.replace(/\\/g, '/').replace(/ /g, '%20')})`);
      expect(await readFile(file, 'utf-8')).toContain('<svg');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
