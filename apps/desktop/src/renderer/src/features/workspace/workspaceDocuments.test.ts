import { describe, expect, it } from 'vitest';
import { extractMarkdownTitle } from './workspaceDocuments.js';

describe('extractMarkdownTitle', () => {
  it('reads an ATX heading or a setext heading', () => {
    expect(extractMarkdownTitle('\n# Title #\n\nText')).toBe('Title');
    expect(extractMarkdownTitle('Title\n=====\n')).toBe('Title');
    expect(extractMarkdownTitle('Title\n---\n')).toBe('Title');
  });

  it('does not take a list item over an empty item for a setext heading', () => {
    expect(extractMarkdownTitle('- Plan\n- \n')).toBeNull();
    expect(extractMarkdownTitle('1. Plan\n-\n')).toBeNull();
    expect(extractMarkdownTitle('> Quote\n---\n')).toBeNull();
  });

  it('has no title when the first line is plain text', () => {
    expect(extractMarkdownTitle('Just text\nMore')).toBeNull();
  });
});
