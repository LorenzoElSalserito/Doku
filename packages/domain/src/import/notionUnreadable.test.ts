import { describe, expect, it } from 'vitest';
import { planNotionImport } from './notion';
import type { ImportEntry } from './types';

const DB = 'ffffffffffffffffffffffffffffffff';
const H = '0123456789abcdef0123456789abcdef';

describe('Notion databases that cannot be read', () => {
  it('writes no note for them, and leaves the links that pointed there as written', () => {
    const entries: ImportEntry[] = [
      { path: `Page ${H}.md`, size: 40, text: `# Page\n\nSee [Tasks](Tasks%20${DB}.csv).\n` },
      { path: `Tasks ${DB}.csv`, size: 10 },
    ];
    const plan = planNotionImport(entries);
    expect(plan.files.map((file) => file.path)).toEqual(['Page.md']);
    expect(plan.report.skipped).toContainEqual({ code: 'unreadable', path: `Tasks ${DB}.csv` });
    expect(plan.files[0]).toMatchObject({ content: `# Page\n\nSee [Tasks](Tasks%20${DB}.csv).\n` });
  });
});

describe('Notion archives with hidden folders', () => {
  it('leaves them out, so nothing seeds the settings or the scripts of the new vault', () => {
    const entries: ImportEntry[] = [
      { path: `Page ${H}.md`, size: 7, text: '# Page\n' },
      { path: '.doku/scripts/run.js', size: 10 },
      { path: '.git/hooks/post-checkout', size: 10 },
    ];
    const plan = planNotionImport(entries);
    expect(plan.files.map((file) => file.path)).toEqual(['Page.md']);
    expect(plan.report.skipped).toEqual([
      { code: 'app-file-skipped', path: '.doku' },
      { code: 'app-file-skipped', path: '.git' },
    ]);
  });

  it('writes no note for a database whose file holds only blank space', () => {
    const plan = planNotionImport([
      { path: `Page ${H}.md`, size: 7, text: '# Page\n' },
      { path: `Tasks ${DB}.csv`, size: 3, text: '  \n' },
    ]);
    expect(plan.files.map((file) => file.path)).toEqual(['Page.md']);
  });
});
