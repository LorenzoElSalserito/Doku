import { describe, expect, it } from 'vitest';
import { parseMarkdownDestination } from '../markdown/inline';
import { writeDestination } from './destination';

describe('writeDestination', () => {
  it('writes paths that read back as the same file, whatever their characters', () => {
    for (const path of ['Plan.md', 'Issue #12.md', 'My notes/Issue #12.md', '100% done.md', 'What?.md', 'a (b).md', '../Up/C#.md', 'x<y.md']) {
      for (const fragment of [null, 'next-steps', '^goal']) {
        const written = writeDestination(path, fragment);
        const read = parseMarkdownDestination(written);
        expect(read?.target, written).toBe(path);
        expect(read?.heading ?? (read?.blockId ? `^${read.blockId}` : null), written).toBe(fragment);
      }
    }
  });

  it('keeps simple paths readable', () => {
    expect(writeDestination('Plan.md', null)).toBe('Plan.md');
    expect(writeDestination('My notes.md', 'x')).toBe('<My notes.md#x>');
    expect(writeDestination('Issue #12.md', null)).toBe('<Issue %2312.md>');
    expect(writeDestination('C#.md', null)).toBe('C%23.md');
  });
});
