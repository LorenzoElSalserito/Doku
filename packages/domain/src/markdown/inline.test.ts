import { describe, expect, it } from 'vitest';
import type { Link } from '../vault/types';
import {
  matchTag,
  normalizeTag,
  parseMarkdownDestination,
  parseWikiInner,
  scanInline,
  type InlineSink,
} from './inline';

function scan(line: string, from = 0): InlineSink {
  const sink: InlineSink = { links: [], tags: [] };
  scanInline(line, 3, sink, from);
  return sink;
}
const link = (partial: Partial<Link>): Link => ({
  kind: 'wiki',
  target: '',
  heading: null,
  blockId: null,
  alias: null,
  line: 3,
  column: 0,
  ...partial,
});

describe('links', () => {
  it.each<[string, Partial<Link>]>([
    ['[[Nota]]', { target: 'Nota' }],
    ['x [[Nota|testo]]', { target: 'Nota', alias: 'testo', column: 2 }],
    ['[[Nota#Heading]]', { target: 'Nota', heading: 'Heading' }],
    ['[[Nota#^abc-123]]', { target: 'Nota', blockId: 'abc-123' }],
    ['[[cartella/Nota]]', { target: 'cartella/Nota' }],
    ['[[#Local heading]]', { target: '', heading: 'Local heading' }],
    ['[[Nota#H|alias]]', { target: 'Nota', heading: 'H', alias: 'alias' }],
    ['| [[A\\|b]] |', { target: 'A', alias: 'b', column: 2 }],
    ['![[embed]]', { kind: 'embed', target: 'embed' }],
    [
      '![[Zettelkasten#Principles]]',
      { kind: 'embed', target: 'Zettelkasten', heading: 'Principles' },
    ],
    ['{{embed [[Atomic Notes]]}}', { kind: 'embed', target: 'Atomic Notes', column: 8 }],
    [
      '((6720f0a1-0000-4000))',
      { kind: 'blockRef', target: '6720f0a1-0000-4000', blockId: '6720f0a1-0000-4000' },
    ],
    ['{{embed ((abc))}}', { kind: 'embed', target: 'abc', blockId: 'abc', column: 8 }],
    [
      '[testo](rel/nota.md#h)',
      { kind: 'markdown', target: 'rel/nota.md', heading: 'h', alias: 'testo' },
    ],
    [
      '[t](My%20Note.md#Sezione%20due)',
      { kind: 'markdown', target: 'My Note.md', heading: 'Sezione due', alias: 't' },
    ],
    ['[t](<My Note.md> "title")', { kind: 'markdown', target: 'My Note.md', alias: 't' }],
    ['[t](nota.md "title")', { kind: 'markdown', target: 'nota.md', alias: 't' }],
    ['[t](n.md#^blk)', { kind: 'markdown', target: 'n.md', blockId: 'blk', alias: 't' }],
    ['[](../up.md)', { kind: 'markdown', target: '../up.md' }],
    [
      '![Cover](../assets/cover.png)',
      { kind: 'embed', target: '../assets/cover.png', alias: 'Cover' },
    ],
    ['[a (b)](x(1).md)', { kind: 'markdown', target: 'x(1).md', alias: 'a (b)' }],
    ['[[Città 東京 🚀]]', { target: 'Città 東京 🚀' }],
    ['[[a [[b]]', { target: 'b', column: 4 }],
  ])('parses %s', (line, expected) => {
    expect(scan(line).links).toEqual([link(expected)]);
  });

  it.each([
    ['[web](https://example.com/a.md)'],
    ['[mail](mailto:a@b.c)'],
    ['[anchor](#section)'],
    ['[abs](/etc/passwd)'],
    ['[proto](//host/x.md)'],
    ['[win](C:\\notes\\a.md)'],
    ['[obs](obsidian://open?vault=x)'],
    ['[empty]()'],
    ['[ref][label]'],
    ['[[]]'],
    ['[[unclosed'],
    ['((not an id!))'],
    ['((unclosed'],
    ['\\[[escaped]]'],
    ['\\`not code\\` `[[in code]]`'],
    ['`[[in code]]` and ``a ` [[b]]``'],
  ])('ignores %s', (line) => {
    expect(scan(line).links).toEqual([]);
  });

  it('finds several links in order with columns', () => {
    const s = scan('See [[A]], ((id1)), [b](b.md) and ![[C]].');
    expect(s.links.map((l) => [l.kind, l.target, l.column])).toEqual([
      ['wiki', 'A', 4],
      ['blockRef', 'id1', 11],
      ['markdown', 'b.md', 20],
      ['embed', 'C', 34],
    ]);
  });

  it('keeps scanning after an unmatched code span or invalid block ref', () => {
    expect(scan('a ` b [[X]]').links.map((l) => l.target)).toEqual(['X']);
    expect(scan('((bad id)) ((ok))').links.map((l) => l.target)).toEqual(['ok']);
    expect(scan('[x] [[A]] [[B').links.map((l) => l.target)).toEqual(['A']);
  });

  it('starts at the given column', () => {
    expect(scan('[[A]] [[B]]', 5).links.map((l) => l.target)).toEqual(['B']);
  });

  it('falls back to the raw destination when URL decoding fails', () => {
    expect(parseMarkdownDestination('bad%zz.md')).toEqual({
      target: 'bad%zz.md',
      heading: null,
      blockId: null,
    });
    expect(parseMarkdownDestination('<a b.md')).toEqual({
      target: 'a b.md',
      heading: null,
      blockId: null,
    });
    expect(parseMarkdownDestination('a.md#')).toEqual({
      target: 'a.md',
      heading: null,
      blockId: null,
    });
  });

  it('splits wiki inner parts', () => {
    expect(parseWikiInner(' A #^id | x ')).toEqual({
      target: 'A',
      heading: null,
      blockId: 'id',
      alias: 'x',
    });
  });
});

describe('tags', () => {
  it.each<[string, string[]]>([
    ['#tag', ['tag']],
    ['a #Nested/Tag/ b', ['nested/tag']],
    ['#[[tag con spazi]] e #[[Altro]]', ['tag con spazi', 'altro']],
    ['#città #naïve #東京 #_private', ['città', 'naïve', '東京', '_private']],
    ['#🚀launch #todo✅', ['🚀launch', 'todo✅']],
    ['#tag. #a-b, #x_y!', ['tag', 'a-b', 'x_y']],
    ['#fff and #cafe', ['fff', 'cafe']],
    ['\t#tab', ['tab']],
  ])('finds tags in %j', (line, tags) => {
    expect(scan(line).tags).toEqual(tags);
  });

  it.each([
    ['# Heading'],
    ['## Heading'],
    ['#123 #1abc'],
    ['color #a1b2c3 or #f00 or #00ff00aa'],
    ['https://example.com/page#section'],
    ['a#b'],
    ['[#A] priority'],
    ['(#paren)'],
    ['`#not-a-tag` stays code'],
    ['\\#escaped'],
    ['#[[]]'],
    ['#'],
    ['#[[unclosed'],
  ])('finds no tag in %j', (line) => {
    expect(scan(line).tags).toEqual([]);
  });

  it('normalizes tags', () => {
    expect(normalizeTag('#Area/Sotto/')).toBe('area/sotto');
    expect(normalizeTag('[[Tag X]]')).toBe('tag x');
    expect(normalizeTag('Cafe\u0301')).toBe('café');
  });
});

describe('matchTag', () => {
  it('reads one tag the way the scanner does', () => {
    expect(matchTag('#Area/Sub rest', 0)).toEqual({ tag: 'area/sub', end: 9 });
    expect(matchTag('x #[[Two Words]] y', 2)).toEqual({ tag: 'two words', end: 16 });
    expect(matchTag('#città.', 0)).toEqual({ tag: 'città', end: 6 });
    expect(matchTag('#123', 0)).toBeNull();
    expect(matchTag('#a1b2c3', 0)).toBeNull();
    expect(matchTag('# Heading', 0)).toBeNull();
    expect(matchTag('#[[unclosed', 0)).toBeNull();
    expect(matchTag('no hash', 0)).toBeNull();
  });
});

