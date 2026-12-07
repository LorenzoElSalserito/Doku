import { describe, expect, it } from 'vitest';
import { extractLinkTargets, noteHrefTarget, parseWikiInner } from './linkSyntax.js';

describe('renderer link syntax', () => {
  it('parses wikilink parts like the index does', () => {
    expect(parseWikiInner('Nota#Sezione|testo')).toEqual({
      target: 'Nota',
      heading: 'Sezione',
      blockId: null,
      alias: 'testo',
    });
    expect(parseWikiInner('cartella/Nota#^abc')).toMatchObject({ target: 'cartella/Nota', blockId: 'abc' });
    expect(parseWikiInner('A\\|b')).toMatchObject({ target: 'A', alias: 'b' });
  });

  it('tells vault notes from external links and attachments', () => {
    expect(noteHrefTarget('../a/Nota%20uno.md#h')).toEqual({ target: '../a/Nota uno.md', heading: 'h' });
    expect(noteHrefTarget('nota')).toEqual({ target: 'nota', heading: null });
    expect(noteHrefTarget('https://x.org/a.md')).toBeNull();
    expect(noteHrefTarget('#anchor')).toBeNull();
    expect(noteHrefTarget('doc.pdf')).toBeNull();
  });

  it('extracts distinct targets outside code', () => {
    const content = [
      '[[A]] [[A|alias]] ![[B]] ((abc-1)) [x](c.md) [y](https://e.org)',
      '`[[Nascosto]]`',
      '```',
      '[[Codice]]',
      '```',
    ].join('\n');
    expect(extractLinkTargets(content)).toEqual([
      { kind: 'wiki', target: 'A' },
      { kind: 'wiki', target: 'B' },
      { kind: 'blockRef', target: 'abc-1' },
      { kind: 'markdown', target: 'c.md' },
    ]);
  });
});
