import { describe, expect, it } from 'vitest';
import {
  isValidDate,
  parseFrontmatter,
  parseFrontmatterLines,
  parseYamlValue,
  typePlainScalar,
} from './frontmatter';

const props = (src: string) =>
  parseFrontmatter(src).properties.map((p) => [p.key, p.value, p.type]);

describe('front matter', () => {
  it('parses every V2.3.3 property type', () => {
    const src = [
      '---',
      'text: Plain text',
      'number: 42',
      'float: -3.5e2',
      'checkbox: false',
      'yes: True',
      'date: 2026-10-20',
      'datetime: 2026-10-20T09:30',
      'seconds: 2026-10-20 09:30:15',
      'list: [alpha, "beta", 3]',
      'link: "[[Alice Rossi]]"',
      'links: ["[[A]]", "[[B|b]]"]',
      'empty:',
      'tilde: ~',
      '---',
      'body',
    ].join('\n');
    expect(props(src)).toEqual([
      ['text', 'Plain text', 'text'],
      ['number', 42, 'number'],
      ['float', -350, 'number'],
      ['checkbox', false, 'boolean'],
      ['yes', true, 'boolean'],
      ['date', '2026-10-20', 'date'],
      ['datetime', '2026-10-20T09:30', 'datetime'],
      ['seconds', '2026-10-20T09:30:15', 'datetime'],
      ['list', ['alpha', 'beta', 3], 'list'],
      ['link', 'Alice Rossi', 'link'],
      ['links', ['A', 'B|b'], 'linkList'],
      ['empty', null, 'text'],
      ['tilde', null, 'text'],
    ]);
    const r = parseFrontmatter(src);
    expect(r.present).toBe(true);
    expect(r.bodyStart).toBe(15);
    expect(r.warnings).toEqual([]);
    expect(r.properties[1]!.line).toBe(2);
    expect(r.properties[0]!.source).toBe('frontmatter');
  });

  it('accepts BOM and CRLF', () => {
    const r = parseFrontmatter('﻿---\r\ntitle: Ciao\r\ntags: [a]\r\n---\r\nbody\r\n');
    expect(r.properties.map((p) => p.value)).toEqual(['Ciao', ['a']]);
    expect(r.bodyStart).toBe(4);
  });

  it('parses block lists, including links and empty items', () => {
    const src =
      '---\ntags:\n  - one\n  - "two"\naliases:\n- Uno\n-\nrefs:\n  - "[[A]]"\n  - [[B]]\n---\n';
    expect(props(src)).toEqual([
      ['tags', ['one', 'two'], 'list'],
      ['aliases', ['Uno', null], 'list'],
      ['refs', ['A', 'B'], 'linkList'],
    ]);
    expect(parseFrontmatter(src).propertyEndLines).toEqual([3, 6, 9]);
  });

  it('parses quoted scalars with escapes and comments', () => {
    const src = [
      '---',
      '# a comment',
      `single: 'it''s'`,
      'double: "a \\"q\\" \\n \\t \\u00e9 \\r \\0 \\\\"',
      'commented: value # note',
      'hash: a#b',
      '"quoted key": 1',
      `date-string: "2026-10-20"`,
      '...',
    ].join('\n');
    expect(props(src)).toEqual([
      ['single', "it's", 'text'],
      ['double', 'a "q" \n \t é \r \0 \\', 'text'],
      ['commented', 'value', 'text'],
      ['hash', 'a#b', 'text'],
      ['quoted key', 1, 'number'],
      ['date-string', '2026-10-20', 'text'],
    ]);
  });

  it('parses block scalars, folded plain scalars and multi-line flow lists', () => {
    const src =
      '---\nlit: |\n  line one\n    indented\n\n  line two\nfold: >\n  a\n  b\nplain: first\n  second\nflow: [a,\n  b]\nmap:\n  nested: 1\nquoted: "a\n  b"\n---\n';
    expect(props(src)).toEqual([
      ['lit', 'line one\n  indented\n\nline two', 'text'],
      ['fold', 'a b', 'text'],
      ['plain', 'first second', 'text'],
      ['flow', ['a', 'b'], 'list'],
      ['map', null, 'text'],
      ['quoted', 'a b', 'text'],
    ]);
  });

  it('keeps list items that are mappings as text', () => {
    expect(props('---\npeople:\n  - name: Ada\n  - [x]\n---\n')).toEqual([
      ['people', ['name: Ada', ['x']], 'list'],
    ]);
  });

  it('keeps flow maps and nested lists as values', () => {
    expect(props('---\nm: {a: 1}\nn: [[1, 2], [3]]\ne: []\nt: [a, ]\n---\n')).toEqual([
      ['m', '{a: 1}', 'text'],
      ['n', [[1, 2], [3]], 'list'],
      ['e', [], 'list'],
      ['t', ['a'], 'list'],
    ]);
  });

  it('warns on an unclosed front matter and reads the note as body', () => {
    const r = parseFrontmatter('---\ntitle: x\n\n# Heading\n');
    expect(r.present).toBe(false);
    expect(r.bodyStart).toBe(0);
    expect(r.properties).toEqual([]);
    expect(r.warnings).toEqual([
      expect.objectContaining({ code: 'frontmatter-unclosed', line: 0 }),
    ]);
  });

  it('warns on malformed lines but keeps the valid properties', () => {
    const r = parseFrontmatter(
      '---\ngood: 1\nnot a mapping\n  stray: indented\n- top level item\nbad: [unclosed\nbadq: "open\nlist:\n  - a\n - b\ntrail: "x" y\n---\n',
    );
    expect(r.present).toBe(true);
    expect(r.properties.map((p) => [p.key, p.value])).toEqual([
      ['good', 1],
      ['bad', '[unclosed'],
      ['badq', '"open'],
      ['list', ['a']],
      ['trail', 'x'],
    ]);
    expect(r.warnings.map((w) => [w.code, w.line])).toEqual([
      ['frontmatter-malformed', 2],
      ['frontmatter-malformed', 3],
      ['frontmatter-malformed', 4],
      ['frontmatter-malformed', 5],
      ['frontmatter-malformed', 6],
      ['frontmatter-malformed', 7],
      ['frontmatter-malformed', 10],
    ]);
  });

  it('ignores documents that do not start with ---', () => {
    expect(parseFrontmatterLines([]).present).toBe(false);
    expect(parseFrontmatter('# Title\n---\na: 1\n---\n').present).toBe(false);
    expect(parseFrontmatter(' ---\na: 1\n---').present).toBe(false);
  });

  it('accepts an empty front matter', () => {
    const r = parseFrontmatter('---\n---\nbody');
    expect(r).toMatchObject({ present: true, bodyStart: 2, properties: [], warnings: [] });
  });

  it('types plain scalars', () => {
    expect(typePlainScalar('null')).toEqual({ value: null, type: 'text' });
    expect(typePlainScalar('FALSE')).toEqual({ value: false, type: 'boolean' });
    expect(typePlainScalar('.5')).toEqual({ value: 0.5, type: 'number' });
    expect(typePlainScalar('1.2.3')).toEqual({ value: '1.2.3', type: 'text' });
    expect(typePlainScalar('2026-02-30')).toEqual({ value: '2026-02-30', type: 'text' });
    expect(typePlainScalar('2026-10-20T25:00')).toEqual({
      value: '2026-10-20T25:00',
      type: 'text',
    });
    expect(typePlainScalar('2026-10-20T09:30:00Z')).toEqual({
      value: '2026-10-20T09:30:00Z',
      type: 'datetime',
    });
    expect(typePlainScalar('2026-10-20T09:30+02:00')).toEqual({
      value: '2026-10-20T09:30+02:00',
      type: 'datetime',
    });
    expect(typePlainScalar('[[X]]')).toEqual({ value: 'X', type: 'link' });
  });

  it('validates calendar dates including leap years', () => {
    expect(isValidDate(2024, 2, 29)).toBe(true);
    expect(isValidDate(2026, 2, 29)).toBe(false);
    expect(isValidDate(2000, 2, 29)).toBe(true);
    expect(isValidDate(1900, 2, 29)).toBe(false);
    expect(isValidDate(2026, 13, 1)).toBe(false);
    expect(isValidDate(2026, 4, 0)).toBe(false);
  });

  it('flags malformed single values', () => {
    expect(parseYamlValue('"unterminated').ok).toBe(false);
    expect(parseYamlValue("'bad").ok).toBe(false);
    expect(parseYamlValue('[a, "b]').ok).toBe(false);
    expect(parseYamlValue('[a]] x').ok).toBe(false);
    expect(parseYamlValue('{a').ok).toBe(false);
    expect(parseYamlValue('"[[Note]]" # c')).toEqual({ value: 'Note', type: 'link', ok: true });
  });
});
