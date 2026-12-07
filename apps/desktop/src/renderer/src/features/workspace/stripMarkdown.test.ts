import { describe, expect, it } from 'vitest';
import { stripMarkdown } from './workspaceDocuments.js';

describe('stripMarkdown', () => {
  it.each([
    ['# Titolo\n\nParagrafo', 'Titolo Paragrafo'],
    ['Un [link](https://example.com) e ![img](a.png)', 'Un link e img'],
    ['**grassetto**, _corsivo_ e `codice`', 'grassetto, corsivo e codice'],
    ['- [ ] compito\n- [x] fatto\n1. primo', 'compito fatto primo'],
    ['> citazione', 'citazione'],
    ['Nota di prova Testo. ## Sezione', 'Nota di prova Testo. Sezione'],
    ['C# e #tag restano', 'C# e #tag restano'],
    ['   ', ''],
  ])('%j -> %j', (input, expected) => {
    expect(stripMarkdown(input)).toBe(expected);
  });
});
