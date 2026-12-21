import { describe, expect, it } from 'vitest';
import { planObsidianImport } from './obsidian';
import type { ImportEntry } from './types';

const md = (path: string, text: string): ImportEntry => ({ path, size: text.length, text });

describe('Obsidian bookmarks', () => {
  it('keeps a bookmark title that holds | or brackets inside its link', () => {
    const bookmarks = { items: [{ type: 'file', path: 'A.md', title: 'Plan | v2 [[draft]]' }] };
    const plan = planObsidianImport([md('A.md', '# A\n'), md('.obsidian/bookmarks.json', JSON.stringify(bookmarks))], { bookmarks: 'Bookmarks' });
    const note = plan.files.find((file) => file.path === 'Bookmarks.md');
    expect(note?.content).toContain('- [[A|Plan v2 draft]]');
  });
});
