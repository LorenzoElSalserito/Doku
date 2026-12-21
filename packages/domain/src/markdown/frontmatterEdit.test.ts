import { describe, expect, it } from 'vitest';
import { parseFrontmatter } from './frontmatter';
import {
  formatBlockPropertyValue,
  removeFrontmatterProperty,
  renameFrontmatterProperty,
  setBlockProperty,
  setFrontmatterProperty,
  type PropertyWrite,
} from './frontmatterEdit';
import { parseNote } from './parse';

const NOTE = [
  '---',
  '# Project card',
  'title: Piano  # kept as written',
  "status: 'in corso'",
  'tags:',
  '  - lavoro',
  '  - idea',
  '',
  'due: 2026-11-03',
  '---',
  'Body text',
  '',
].join('\n');

const values = (src: string) =>
  Object.fromEntries(parseFrontmatter(src).properties.map((p) => [p.key, [p.value, p.type]]));

describe('setFrontmatterProperty', () => {
  it('rewrites one key and leaves every other byte alone', () => {
    const out = setFrontmatterProperty(NOTE, 'due', { value: '2026-12-01', type: 'date' });
    expect(out).toBe(NOTE.replace('due: 2026-11-03', 'due: 2026-12-01'));
  });

  it('keeps the trailing comment and the key as written', () => {
    const out = setFrontmatterProperty(NOTE, 'Title', { value: 'Piano B', type: 'text' });
    expect(out.split('\n')[2]).toBe('title: Piano B # kept as written');
  });

  it('keeps the quote style of the old value', () => {
    const out = setFrontmatterProperty(NOTE, 'status', { value: "l'altro", type: 'text' });
    expect(out.split('\n')[3]).toBe("status: 'l''altro'");
    expect(values(out).status).toEqual(["l'altro", 'text']);
  });

  it('keeps a block list as a block list, with its indentation', () => {
    const out = setFrontmatterProperty(NOTE, 'tags', { value: ['lavoro', 'urgente', 'q4'], type: 'list' });
    expect(out.split('\n').slice(4, 8)).toEqual(['tags:', '  - lavoro', '  - urgente', '  - q4']);
    expect(out.split('\n')[8]).toBe('');
    expect(values(out).tags).toEqual([['lavoro', 'urgente', 'q4'], 'list']);
  });

  it('writes a new key after the last entry', () => {
    const out = setFrontmatterProperty(NOTE, 'priority', { value: 2, type: 'number' });
    const lines = out.split('\n');
    expect(lines[9]).toBe('priority: 2');
    expect(lines[10]).toBe('---');
    expect(values(out).priority).toEqual([2, 'number']);
  });

  it('creates the front matter when the note has none', () => {
    expect(setFrontmatterProperty('# Hi\n', 'done', { value: true, type: 'boolean' })).toBe(
      '---\ndone: true\n---\n# Hi\n',
    );
    expect(setFrontmatterProperty('', 'a', { value: 'b', type: 'text' })).toBe('---\na: b\n---\n');
  });

  it('preserves BOM and CRLF line endings', () => {
    const src = '﻿---\r\na: 1\r\n---\r\nbody\r\n';
    expect(setFrontmatterProperty(src, 'b', { value: 'x', type: 'text' })).toBe(
      '﻿---\r\na: 1\r\nb: x\r\n---\r\nbody\r\n',
    );
    expect(setFrontmatterProperty('body\r\n', 'k', { value: 'v', type: 'text' })).toBe(
      '---\r\nk: v\r\n---\r\nbody\r\n',
    );
  });

  it('quotes text that would read back as another type', () => {
    const cases: [string, string][] = [
      ['2', '"2"'],
      ['true', '"true"'],
      ['2026-01-01', '"2026-01-01"'],
      ['a: b', '"a: b"'],
      ['#hash', '"#hash"'],
      ['- item', '"- item"'],
      ['', ''],
    ];
    for (const [value, written] of cases) {
      const out = setFrontmatterProperty('---\nk: x\n---\n', 'k', { value, type: 'text' });
      expect(out).toBe(`---\nk:${written ? ` ${written}` : ''}\n---\n`);
      expect(values(out).k?.[0]).toBe(value === '' ? null : value);
    }
  });

  it('round-trips every V2.3.3 type', () => {
    const writes: [string, PropertyWrite][] = [
      ['text', { value: 'Plain text', type: 'text' }],
      ['number', { value: -3.5, type: 'number' }],
      ['flag', { value: false, type: 'boolean' }],
      ['date', { value: '2026-10-20', type: 'date' }],
      ['datetime', { value: '2026-10-20T09:30', type: 'datetime' }],
      ['list', { value: ['alpha', 'two words', 'a, b', '3'], type: 'list' }],
      ['link', { value: 'Alice Rossi', type: 'link' }],
      ['links', { value: ['A', 'B'], type: 'linkList' }],
      ['multi', { value: 'line one\nline two', type: 'text' }],
    ];
    let src = '';
    for (const [key, write] of writes) src = setFrontmatterProperty(src, key, write);
    const read = values(src);
    for (const [key, write] of writes) expect(read[key]).toEqual([write.value, write.type]);
    expect(parseFrontmatter(src).warnings).toEqual([]);
  });

  it('writes a list in flow style when the old value was a scalar', () => {
    const out = setFrontmatterProperty('---\nk: one # c\n---\n', 'k', { value: ['one', 'two'], type: 'list' });
    expect(out).toBe('---\nk: [one, two] # c\n---\n');
  });

  it('turns a multi-line value into one line without touching the next key', () => {
    const src = '---\ntags:\n  - a\n  - b\nnext: 1\n---\n';
    expect(setFrontmatterProperty(src, 'tags', { value: null, type: 'list' })).toBe('---\ntags:\nnext: 1\n---\n');
  });
});

describe('removeFrontmatterProperty and renameFrontmatterProperty', () => {
  it('removes the key with its value lines only', () => {
    const out = removeFrontmatterProperty(NOTE, 'tags');
    expect(out).toBe(NOTE.replace('tags:\n  - lavoro\n  - idea\n', ''));
    expect(removeFrontmatterProperty(NOTE, 'missing')).toBe(NOTE);
    expect(removeFrontmatterProperty('no front matter', 'a')).toBe('no front matter');
  });

  it('renames a key and keeps its value and comment', () => {
    const out = renameFrontmatterProperty(NOTE, 'title', 'name');
    expect(out.split('\n')[2]).toBe('name: Piano  # kept as written');
    expect(renameFrontmatterProperty(NOTE, 'tags', 'labels').split('\n').slice(4, 7)).toEqual([
      'labels:',
      '  - lavoro',
      '  - idea',
    ]);
  });
});

describe('block properties', () => {
  const SRC = ['- Task one', '  owner:: [[Ada]]', '  - child', '- Second', 'Paragraph'].join('\n');
  const block = (src: string, index: number) => parseNote('n.md', src).blocks[index]!;

  it('formats values the way Logseq writes them', () => {
    expect(formatBlockPropertyValue({ value: ['A', 'B'], type: 'linkList' })).toBe('[[A]], [[B]]');
    expect(formatBlockPropertyValue({ value: ['x', 'y'], type: 'list' })).toBe('x, y');
    expect(formatBlockPropertyValue({ value: 'Ada', type: 'link' })).toBe('[[Ada]]');
    expect(formatBlockPropertyValue({ value: 3, type: 'number' })).toBe('3');
    expect(formatBlockPropertyValue({ value: null, type: 'text' })).toBe('');
  });

  it('rewrites an existing property in place', () => {
    const out = setBlockProperty(SRC, block(SRC, 0), 'Owner', { value: 'Grace', type: 'link' });
    expect(out.split('\n')[1]).toBe('  owner:: [[Grace]]');
    expect(block(out, 0).properties.map((p) => [p.key, p.value, p.type])).toEqual([
      ['owner', 'Grace', 'link'],
    ]);
  });

  it('adds a new property after the others, indented like the block text', () => {
    const out = setBlockProperty(SRC, block(SRC, 0), 'due', { value: '2026-12-01', type: 'date' });
    expect(out.split('\n').slice(0, 4)).toEqual(['- Task one', '  owner:: [[Ada]]', '  due:: 2026-12-01', '  - child']);
    const second = block(SRC, 2);
    const out2 = setBlockProperty(SRC, second, 'status', { value: 'open', type: 'text' });
    expect(out2.split('\n').slice(3, 5)).toEqual(['- Second', '  status:: open']);
  });

  it('adds to the last line of a file without a final newline', () => {
    const src = 'First\n\nLast paragraph';
    expect(setBlockProperty(src, block(src, 1), 'k', { value: 'v', type: 'text' })).toBe(
      'First\n\nLast paragraph\nk:: v',
    );
  });

  it('removes a property line', () => {
    const out = setBlockProperty(SRC, block(SRC, 0), 'owner', null);
    expect(out).toBe(SRC.replace('  owner:: [[Ada]]\n', ''));
    expect(setBlockProperty(SRC, block(SRC, 2), 'missing', null)).toBe(SRC);
  });
});
