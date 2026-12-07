import { describe, expect, it } from 'vitest';
import type { Note } from '../vault/types';
import { parseNote } from './parse';
import {
  inferPropertyTypes,
  joinPropertyTypes,
  matchBlockProperty,
  normalizePropertyKey,
  parseBlockPropertyValue,
  splitWikiLinkList,
  typeOfValue,
} from './properties';

describe('block properties', () => {
  it('matches key:: value lines', () => {
    expect(matchBlockProperty('type:: person')).toEqual({
      key: 'type',
      raw: 'person',
      valueColumn: 7,
    });
    expect(matchBlockProperty('  \tid:: 6720f0a1-0000')).toEqual({
      key: 'id',
      raw: '6720f0a1-0000',
      valueColumn: 8,
    });
    expect(matchBlockProperty('Attendees:: ')).toEqual({
      key: 'Attendees',
      raw: '',
      valueColumn: 12,
    });
    expect(matchBlockProperty('città-bella:: sì')?.key).toBe('città-bella');
  });

  it.each([['key: value'], ['a::b'], ['two words:: x'], [':: x'], ['https://x.y'], ['- item']])(
    'does not match %j',
    (line) => {
      expect(matchBlockProperty(line)).toBeNull();
    },
  );

  it('normalizes keys', () => {
    expect(normalizePropertyKey('  Due Date ')).toBe('due-date');
    expect(normalizePropertyKey('due_date')).toBe('due-date');
    expect(normalizePropertyKey('CITTÀ')).toBe('città');
    expect(normalizePropertyKey('Café')).toBe('café');
  });

  it('types block property values', () => {
    expect(parseBlockPropertyValue('since', '[[Oct 1st, 2026]]')).toEqual({
      value: 'Oct 1st, 2026',
      type: 'link',
    });
    expect(parseBlockPropertyValue('refs', '[[A]], [[B]] [[C]]')).toEqual({
      value: ['A', 'B', 'C'],
      type: 'linkList',
    });
    expect(parseBlockPropertyValue('alias', 'Atomic Note, Atoms')).toEqual({
      value: ['Atomic Note', 'Atoms'],
      type: 'list',
    });
    expect(parseBlockPropertyValue('tags', '#a, [[b c]]')).toEqual({
      value: ['a', 'b c'],
      type: 'list',
    });
    expect(parseBlockPropertyValue('tags', '[[a]], [[b]]')).toEqual({
      value: ['a', 'b'],
      type: 'linkList',
    });
    expect(parseBlockPropertyValue('alias', '[[A]] b, C')).toEqual({
      value: ['[[A]] b', 'C'],
      type: 'list',
    });
    expect(parseBlockPropertyValue('collapsed', 'true')).toEqual({ value: true, type: 'boolean' });
    expect(parseBlockPropertyValue('n', '7')).toEqual({ value: 7, type: 'number' });
    expect(parseBlockPropertyValue('d', '2026-11-03')).toEqual({
      value: '2026-11-03',
      type: 'date',
    });
    expect(parseBlockPropertyValue('dt', '2026-11-03T10:00')).toEqual({
      value: '2026-11-03T10:00',
      type: 'datetime',
    });
    expect(parseBlockPropertyValue('t', 'see [[A]] now')).toEqual({
      value: 'see [[A]] now',
      type: 'text',
    });
    expect(parseBlockPropertyValue('t', '  ')).toEqual({ value: null, type: 'text' });
  });

  it('splits lists made only of wiki links', () => {
    expect(splitWikiLinkList('[[A]],[[B]]')).toEqual(['A', 'B']);
    expect(splitWikiLinkList('[[A]] x')).toBeNull();
    expect(splitWikiLinkList('[[A')).toBeNull();
    expect(splitWikiLinkList('[[]]')).toBeNull();
    expect(splitWikiLinkList(', ')).toBeNull();
  });

  it('types parsed values', () => {
    expect(typeOfValue([1])).toBe('list');
    expect(typeOfValue(1)).toBe('number');
    expect(typeOfValue(true)).toBe('boolean');
    expect(typeOfValue(null)).toBe('text');
    expect(typeOfValue('2026-01-01')).toBe('date');
    expect(typeOfValue('2026-01-01T10:00')).toBe('datetime');
    expect(typeOfValue('12')).toBe('text');
  });
});

describe('vault-wide type inference', () => {
  it('joins types to the most specific compatible one', () => {
    expect(joinPropertyTypes('date', 'date')).toBe('date');
    expect(joinPropertyTypes('date', 'datetime')).toBe('datetime');
    expect(joinPropertyTypes('linkList', 'link')).toBe('linkList');
    expect(joinPropertyTypes('link', 'list')).toBe('list');
    expect(joinPropertyTypes('text', 'list')).toBe('list');
    expect(joinPropertyTypes('number', 'boolean')).toBe('text');
    expect(joinPropertyTypes('number', 'date')).toBe('text');
  });

  it('infers types over notes, front matter and blocks alike', () => {
    const notes: Note[] = [
      parseNote(
        'a.md',
        '---\nprio: 1\ndue: 2026-10-01\nowner: "[[Alice]]"\ntags: x\nstatus: done\nempty:\n---\n- task\n  prio:: 2\n',
      ),
      parseNote(
        'b.md',
        '---\nPrio: 3\ndue: 2026-10-01T10:00\nowner: ["[[Bob]]", "[[Carl]]"]\ntags: [y, z]\nstatus: 4\n---\n',
      ),
      parseNote('c.md', 'Due:: 2026-11-01\nflag:: true\n'),
    ];
    const types = inferPropertyTypes(notes);
    expect(types.get('prio')).toBe('number');
    expect(types.get('due')).toBe('datetime');
    expect(types.get('owner')).toBe('linkList');
    expect(types.get('tags')).toBe('list');
    expect(types.get('status')).toBe('text');
    expect(types.get('flag')).toBe('boolean');
    expect(types.get('empty')).toBe('text');
  });

  it('returns an empty map for an empty vault', () => {
    expect(inferPropertyTypes([]).size).toBe(0);
  });
});
