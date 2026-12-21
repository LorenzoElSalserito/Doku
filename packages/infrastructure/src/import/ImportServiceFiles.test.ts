import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ImportService } from './ImportService.js';

const labels = { bookmarks: 'Bookmarks' };

describe('ImportService: which files are read', () => {
  let base: string;
  beforeEach(async () => {
    base = await mkdtemp(join(tmpdir(), 'doku-import-files-'));
  });
  afterEach(async () => {
    await fs.rm(base, { recursive: true, force: true });
  });

  it('imports .mdown notes and copies a large data file it does not need to read', async () => {
    const source = join(base, 'vault');
    await fs.mkdir(source, { recursive: true });
    await fs.writeFile(join(source, 'Old.mdown'), '# Old\n\nSee [[New]].\n');
    await fs.writeFile(join(source, 'New.md'), '# New\n');
    // Bigger than any note Doku reads: copied as it is, never left out.
    await fs.writeFile(join(source, 'data.csv'), Buffer.alloc(21 * 1024 * 1024, 'a'));
    const destination = join(base, 'out');
    const report = await new ImportService({ tempDir: base }).run({ kind: 'obsidian', source, labels }, destination);
    expect(report.skipped).toEqual([]);
    expect(await fs.readFile(join(destination, 'Old.mdown'), 'utf8')).toContain('[[New]]');
    expect((await fs.stat(join(destination, 'data.csv'))).size).toBe(21 * 1024 * 1024);
  });
});
