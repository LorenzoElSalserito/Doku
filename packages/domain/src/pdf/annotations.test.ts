import { describe, expect, it } from 'vitest';
import { parseNote } from '../markdown/parse';
import {
  annotationsNotePath,
  appendHighlightBlock,
  highlightBlock,
  highlightIdsInNote,
  isPdfPath,
  parsePdfFragment,
  pdfFragment,
  removeHighlightBlock,
} from './annotations';

describe('pdf annotations', () => {
  it('names the annotations note next to the PDF', () => {
    expect(annotationsNotePath('assets/Paper.pdf')).toBe('assets/Paper.annotations.md');
    expect(annotationsNotePath('Book.PDF')).toBe('Book.annotations.md');
    expect(isPdfPath('a/b.Pdf')).toBe(true);
    expect(isPdfPath('a/b.md')).toBe(false);
  });

  it('reads and writes the page and highlight of a link', () => {
    expect(pdfFragment(12, 'ab12cd34')).toBe('page=12&hl=ab12cd34');
    expect(parsePdfFragment('page=12&hl=ab12cd34')).toEqual({ page: 12, highlight: 'ab12cd34' });
    expect(parsePdfFragment('#page=3')).toEqual({ page: 3, highlight: null });
    expect(parsePdfFragment('page=0&hl=<x>&zoom=2')).toEqual({ page: null, highlight: null });
    expect(parsePdfFragment(null)).toEqual({ page: null, highlight: null });
  });

  it('writes a highlight as a list block with a link back and its id', () => {
    const block = highlightBlock('assets/Paper.pdf', { id: 'k3x9ab12', page: 4, text: 'Results  show\na [[clear]] gain ^x' }, 'Area');
    expect(block).toBe('- Results show a \\[\\[clear\\]\\] gain \\^x [[assets/Paper.pdf#page=4&hl=k3x9ab12]] ^k3x9ab12');
    expect(highlightBlock('a.pdf', { id: 'z', page: 2, text: ' ' }, 'Area on page 2')).toBe('- Area on page 2 [[a.pdf#page=2&hl=z]] ^z');
    const note = parseNote('assets/Paper.annotations.md', appendHighlightBlock(null, 'assets/Paper.pdf', block));
    expect(note.blocks.map((item) => item.id)).toContain('k3x9ab12');
    expect(note.links).toContainEqual(expect.objectContaining({ target: 'assets/Paper.pdf', heading: 'page=4&hl=k3x9ab12' }));
  });

  it('adds blocks at the end of the note, starting it with a title', () => {
    const first = appendHighlightBlock(null, 'assets/Paper.pdf', '- one [[assets/Paper.pdf#page=1&hl=a]] ^a');
    expect(first).toBe('# Paper\n\n- one [[assets/Paper.pdf#page=1&hl=a]] ^a\n');
    const second = appendHighlightBlock(first.trimEnd(), 'assets/Paper.pdf', '- two [[assets/Paper.pdf#page=2&hl=b]] ^b');
    expect(second.split('\n')).toHaveLength(5);
    expect(highlightIdsInNote(second)).toEqual(new Set(['a', 'b']));
    expect(appendHighlightBlock('x\r\n', 'a.pdf', '- b')).toBe('x\r\n- b\r\n');
  });

  it('removes the block of a highlight and keeps the lines written under it', () => {
    const note = '# P\n\n- one [[p.pdf#page=1&hl=a]] ^a\n  - my comment\n    - deeper\n- two [[p.pdf#page=2&hl=b]] ^b\n';
    expect(removeHighlightBlock(note, 'a')).toBe('# P\n\n- my comment\n  - deeper\n- two [[p.pdf#page=2&hl=b]] ^b\n');
    expect(removeHighlightBlock(note, 'b')).toBe('# P\n\n- one [[p.pdf#page=1&hl=a]] ^a\n  - my comment\n    - deeper\n');
    expect(removeHighlightBlock(note, 'zz')).toBe(note);
  });

  it('removes the block itself, not a line that only cites the highlight', () => {
    const note = '# P\n\nSee [[p.pdf#page=1&hl=a|this]].\n\n- one [[p.pdf#page=1&hl=a]] ^a\r\n- two [[p.pdf#page=2&hl=ab]] ^ab\n';
    expect(removeHighlightBlock(note, 'a')).toBe('# P\n\nSee [[p.pdf#page=1&hl=a|this]].\n\n- two [[p.pdf#page=2&hl=ab]] ^ab\n');
  });

  it('keeps PDF text from becoming a task, a tag, a property, a quote or a list', () => {
    const block = (text: string) => highlightBlock('p.pdf', { id: 'i', page: 1, text }, 'Area').replace(' [[p.pdf#page=1&hl=i]] ^i', '');
    expect(block('TODO buy milk')).toBe('- &#84;ODO buy milk');
    expect(block('[ ] open item')).toBe('- \\[ ] open item');
    expect(block('see #results and # heading')).toBe('- see \\#results and \\# heading');
    expect(block('key:: value')).toBe('- key:\\: value');
    expect(block('> quoted')).toBe('- \\> quoted');
    expect(block('- item')).toBe('- \\- item');
    expect(block('1. first')).toBe('- 1\\. first');
    expect(block('#top')).toBe('- \\#top');
    expect(highlightBlock('p.pdf', { id: 'i', page: 3, text: '' }, 'Area\non page 3')).toBe('- Area on page 3 [[p.pdf#page=3&hl=i]] ^i');
    for (const text of ['TODO buy milk', '[ ] open item', 'see #results', 'key:: value']) {
      const note = parseNote('p.annotations.md', `# P\n\n${highlightBlock('p.pdf', { id: 'i', page: 1, text }, 'Area')}\n`);
      expect(note.tags).toEqual([]);
      expect(note.blocks.every((item) => item.task === null && item.properties.length === 0)).toBe(true);
    }
  });
});
