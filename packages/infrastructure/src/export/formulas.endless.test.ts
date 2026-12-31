import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { LatexPdfExportService } from './latexPdfExportService.js';

const RUNTIME = fileURLToPath(new URL('../../../../build/export-runtime', import.meta.url));
const latex = join(RUNTIME, 'latex');
const ready =
  process.platform !== 'win32' &&
  existsSync(join(latex, 'bin/lualatex')) &&
  existsSync(join(latex, 'bin/pandoc')) &&
  spawnSync('pdftotext', ['-v']).status === 0;

/** Set four times at each level: LaTeX would need years, the preview draws it at once. */
const ENDLESS = Array.from({ length: 24 }).reduce<string>((inner) => `\\text{$${inner}$}`, 'x');

describe.skipIf(!ready)('a formula that keeps LaTeX busy without end', () => {
  it('prints as written once its time is over, and LaTeX does not go on behind', async () => {
    // A folder of its own: other tests may be printing at the same time.
    const folder = mkdtempSync(join(tmpdir(), 'doku-endless-'));
    vi.stubEnv('TMPDIR', folder);
    try {
      const output = join(folder, 'endless.pdf');
      const service = new LatexPdfExportService({
        pandocPath: join(latex, 'bin/pandoc'),
        lualatexPath: join(latex, 'bin/lualatex'),
        latexRuntimeRoot: latex,
        nativeLibraryDir: existsSync(join(RUNTIME, 'lib')) ? join(RUNTIME, 'lib') : undefined,
        formulaTimeLimitMs: 20_000,
      });
      await service.exportPdf({ title: 'Endless', content: `Before\n\n$${ENDLESS}$\n\nAfter`, engine: 'lualatex' }, output);
      const page = execFileSync('pdftotext', ['-layout', output, '-'], { encoding: 'utf-8' });
      expect(page).toMatch(/Before[\s\S]*text[\s\S]*After/);
      expect(spawnSync('pgrep', ['-fa', folder], { encoding: 'utf-8' }).stdout).toBe('');
    } finally {
      vi.unstubAllEnvs();
      rmSync(folder, { recursive: true, force: true });
    }
  }, 180_000);
});
