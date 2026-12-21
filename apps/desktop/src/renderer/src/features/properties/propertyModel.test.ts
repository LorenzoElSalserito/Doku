import { describe, expect, it } from 'vitest';
import { parseNote } from '@doku/domain';
import type { PropertyCatalog } from '@doku/application';
import {
  blockAtLine,
  childFolderOf,
  emptyValue,
  keyProblem,
  listItems,
  namespaceOf,
  typeForNewKey,
  viewProperty,
} from './propertyModel.js';

const CATALOG: PropertyCatalog = {
  keys: [
    { id: 'priority', key: 'priority', type: 'number', count: 4, values: [{ value: '1', count: 3 }] },
    { id: 'due-date', key: 'Due Date', type: 'datetime', count: 2, values: [] },
    { id: 'status', key: 'status', type: 'text', count: 5, values: [{ value: 'open', count: 4 }] },
  ],
  schema: [{ id: 'status', key: 'Status', type: 'text', values: ['open', 'done'] }],
  schemaProblems: [],
};

describe('property model', () => {
  it('picks the schema type, then the vault type, then the value type', () => {
    expect(viewProperty('Status', 'open', 'text', CATALOG)).toMatchObject({
      editorType: 'text',
      issue: null,
      suggestions: ['open', 'done'],
    });
    expect(viewProperty('priority', 2, 'number', CATALOG)).toMatchObject({ editorType: 'number', suggestions: ['1'] });
    expect(viewProperty('due_date', '2026-01-01', 'date', CATALOG).editorType).toBe('datetime');
    expect(viewProperty('new', true, 'boolean', CATALOG).editorType).toBe('boolean');
    expect(viewProperty('new', true, 'boolean', null).editorType).toBe('boolean');
  });

  it('keeps the value type when it does not fit, so nothing is lost', () => {
    const view = viewProperty('priority', 'high', 'text', CATALOG);
    expect(view.editorType).toBe('text');
    expect(view.issue).toBeNull();
    expect(viewProperty('priority', null, 'text', CATALOG).editorType).toBe('number');
  });

  it('flags values outside the schema', () => {
    expect(viewProperty('status', 'blocked', 'text', CATALOG).issue).toBe('value');
    expect(viewProperty('status', ['a'], 'list', CATALOG).issue).toBe('type');
  });

  it('starts new keys with the known type and an empty value', () => {
    expect(typeForNewKey('Priority', CATALOG)).toBe('number');
    expect(typeForNewKey('status', CATALOG)).toBe('text');
    expect(typeForNewKey('unknown', CATALOG)).toBe('text');
    expect(emptyValue('boolean')).toBe(false);
    expect(emptyValue('linkList')).toEqual([]);
    expect(emptyValue('date')).toBeNull();
    expect(listItems('one')).toEqual(['one']);
    expect(listItems([1, null, 'b'])).toEqual(['1', 'b']);
  });

  it('checks key names for front matter and for blocks', () => {
    expect(keyProblem('  ', [], 'note')).toBe('empty');
    expect(keyProblem('due date', [], 'note')).toBeNull();
    expect(keyProblem('due date', [], 'block')).toBe('invalid');
    expect(keyProblem('a: b', [], 'note')).toBe('invalid');
    expect(keyProblem('#tag', [], 'note')).toBe('invalid');
    expect(keyProblem('- item', [], 'note')).toBe('invalid');
    expect(keyProblem('Due_Date', ['due date'], 'note')).toBe('duplicate');
  });

  it('finds the innermost block at a line', () => {
    const note = parseNote('n.md', '---\na: 1\n---\n- parent\n  - child\n    k:: v\n\nAfter');
    expect(blockAtLine(note.blocks, 1)).toBeNull();
    expect(blockAtLine(note.blocks, 3)?.text).toBe('parent');
    expect(blockAtLine(note.blocks, 5)?.text).toBe('child');
    expect(blockAtLine(note.blocks, 7)?.text).toBe('After');
  });

  it('reads a note path as a namespace', () => {
    expect(namespaceOf('Progetto/Cliente/Nota.md')).toEqual([
      { label: 'Progetto', folder: 'Progetto', notePath: 'Progetto.md' },
      { label: 'Cliente', folder: 'Progetto/Cliente', notePath: 'Progetto/Cliente.md' },
    ]);
    expect(namespaceOf('Nota.md')).toEqual([]);
    expect(childFolderOf('A/B.md')).toBe('A/B');
  });
});
