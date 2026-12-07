import { describe, expect, it, vi } from 'vitest';

vi.mock('monaco-editor/esm/vs/editor/editor.api', () => ({}));

const { findLinks } = await import('./monacoLinks.js');

function model(text: string) {
  const lines = text.split('\n');
  return { getLineCount: () => lines.length, getLineContent: (n: number) => lines[n - 1]! };
}

describe('findLinks (editor)', () => {
  it('finds wikilinks, embeds, block refs and note links with their columns', () => {
    const found = findLinks(model('Vedi [[Nota#H|testo]] e ![[Img]] ((abc)) [x](a/b.md) [y](https://e.org)'));
    expect(found.map(({ link, range }) => [link.kind, link.target, range.startColumn, range.endColumn])).toEqual([
      ['wiki', 'Nota', 6, 22],
      ['embed', 'Img', 25, 33],
      ['blockRef', 'abc', 34, 41],
      ['markdown', 'a/b.md', 42, 53],
    ]);
  });

  it('skips code spans and fenced code', () => {
    expect(findLinks(model('`[[A]]`\n```\n[[B]]\n```\n[[C]]')).map(({ link }) => link.target)).toEqual(['C']);
  });
});
