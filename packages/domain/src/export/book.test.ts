import { describe, expect, it } from 'vitest';
import { createLinkCatalog } from '../links/resolve';
import { assembleBook, type BookChapter } from './book';

const NOTES = [
  { path: 'Atlas/Plan.md', aliases: ['The plan'] },
  { path: 'Atlas/Notes.md' },
  { path: 'Elsewhere.md' },
  { path: 'img/map.png' },
];
const catalog = createLinkCatalog(NOTES);

const chapter = (path: string, content: string, tags: string[] = []): BookChapter => ({
  path,
  title: path.split('/').pop()!.replace(/\.md$/, ''),
  content,
  tags,
});

describe('assembleBook', () => {
  it('opens each note as a chapter with its anchor, without front matter or a repeated title', () => {
    const book = assembleBook(
      [chapter('Atlas/Plan.md', '---\ntags: [x]\n---\n# Plan\n\nFirst.\n'), chapter('Atlas/Notes.md', 'Just text.')],
      { catalog, tagIndex: null },
    );
    expect(book).toBe('# Plan {#doku-note-1}\n\nFirst.\n\n# Notes {#doku-note-2}\n\nJust text.\n');
  });

  it('links notes of the book to their chapter and leaves the others as written', () => {
    const plan = chapter(
      'Atlas/Plan.md',
      'See [[Notes]], [[The plan|this plan]], [[Notes#Ideas]], [the notes](Notes.md) and [[Elsewhere]].\n\n`[[Notes]]` stays code.',
    );
    const book = assembleBook([plan, chapter('Atlas/Notes.md', 'x')], { catalog, tagIndex: null });
    expect(book).toContain(
      'See [Notes](#doku-note-2), [this plan](#doku-note-1), [Notes › Ideas](#doku-note-2), [the notes](#doku-note-2) and [[Elsewhere]].',
    );
    expect(book).toContain('`[[Notes]]` stays code.');
  });

  it('moves the headings of a note with its own H1 one level down', () => {
    const book = assembleBook(
      [chapter('Atlas/Plan.md', '# Plan\n\n# Part one\n\n## Detail\n\n```\n# not a heading\n```\n')],
      { catalog, tagIndex: null },
    );
    expect(book).toBe('# Plan {#doku-note-1}\n\n## Part one\n\n### Detail\n\n```\n# not a heading\n```\n');
  });

  it('keeps the levels when the note has no other H1, and closes a fence left open', () => {
    const book = assembleBook(
      [chapter('Atlas/Plan.md', '## Section\n\n```js\nlet a = 1;'), chapter('Atlas/Notes.md', 'Next.')],
      { catalog, tagIndex: null },
    );
    expect(book).toBe('# Plan {#doku-note-1}\n\n## Section\n\n```js\nlet a = 1;\n```\n\n# Notes {#doku-note-2}\n\nNext.\n');
  });

  it('closes with a tag index sorted by tag, each chapter linked', () => {
    const book = assembleBook(
      [chapter('Atlas/Plan.md', 'a', ['work', 'Atlas']), chapter('Atlas/Notes.md', 'b', ['work'])],
      { catalog, tagIndex: 'Tag index' },
    );
    expect(book.endsWith(
      '# Tag index {#doku-tag-index .doku-book-index}\n\n- **#Atlas**: [Plan](#doku-note-1)\n- **#work**: [Plan](#doku-note-1); [Notes](#doku-note-2)\n',
    )).toBe(true);
    expect(assembleBook([chapter('Atlas/Plan.md', 'a')], { catalog, tagIndex: 'Tag index' })).not.toContain('Tag index');
  });

  it('points relative pictures at their file, whatever folder the note is in', () => {
    const book = assembleBook(
      [chapter('Atlas/Plan.md', '![Map](../img/map.png) ![[../img/map.png]] ![Web](https://x.org/a.png)')],
      { catalog, tagIndex: null, attachment: (path) => `/vault/${path}` },
    );
    expect(book).toContain('![Map](</vault/img/map.png>) ![](</vault/img/map.png>) ![Web](https://x.org/a.png)');
  });

  it('escapes what Markdown would read in titles and labels', () => {
    const book = assembleBook(
      [{ path: 'A.md', title: 'Odd {title} #1 [x]', content: 'See [[B|a | b]].', tags: [] }, chapter('B.md', 'b')],
      { catalog: createLinkCatalog([{ path: 'A.md' }, { path: 'B.md' }]), tagIndex: null },
    );
    expect(book).toContain('# Odd \\{title\\} \\#1 \\[x\\] {#doku-note-1}');
    expect(book).toContain('[a \\| b](#doku-note-2)');
  });
});
