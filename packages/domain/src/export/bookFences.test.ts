import { describe, expect, it } from 'vitest';
import { createLinkCatalog } from '../links/resolve';
import { assembleBook } from './book';

describe('book fences', () => {
  it('reads a longer fence holding a shorter one as one block, so its # lines stay code', () => {
    const content = ['````md', '```', '# Inside', '```', '# Still inside', '````', '', '# Part'].join('\n');
    const book = assembleBook([{ path: 'A.md', title: 'A', content, tags: [] }], { catalog: createLinkCatalog([{ path: 'A.md' }]), tagIndex: null });
    expect(book).toContain('# Inside\n```\n# Still inside\n````');
    // The note's own H1 outside the code moves under the chapter title.
    expect(book).toContain('## Part');
  });
});
