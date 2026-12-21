import { describe, expect, it } from 'vitest';
import { checkPropertyValue, isTypeCompatible, parsePropertySchema } from './propertySchema';

describe('property schema', () => {
  it('reads full and short entries, keyed by normalized name', () => {
    const { schema, warnings } = parsePropertySchema(
      JSON.stringify({ properties: { Status: { type: 'text', values: ['open', 'done'] }, 'Due Date': 'date' } }),
    );
    expect(warnings).toEqual([]);
    expect(schema.get('status')).toEqual({ key: 'Status', type: 'text', values: ['open', 'done'] });
    expect(schema.get('due-date')).toEqual({ key: 'Due Date', type: 'date', values: null });
  });

  it('turns every problem into a warning and keeps the valid entries', () => {
    expect(parsePropertySchema(null)).toEqual({ schema: new Map(), warnings: [] });
    expect(parsePropertySchema('{oops').warnings).toEqual([{ code: 'invalid-json' }]);
    expect(parsePropertySchema('[]').warnings).toEqual([{ code: 'invalid-shape' }]);
    expect(parsePropertySchema('{"properties": 3}').warnings).toEqual([{ code: 'invalid-shape' }]);
    expect(parsePropertySchema('{"other": true}')).toEqual({ schema: new Map(), warnings: [] });
    const { schema, warnings } = parsePropertySchema(
      JSON.stringify({ properties: { a: 'colour', b: 7, c: { type: 'list', values: 'x' }, d: 'number' } }),
    );
    expect(warnings).toEqual([
      { code: 'unknown-type', key: 'a', type: 'colour' },
      { code: 'invalid-entry', key: 'b' },
      { code: 'invalid-entry', key: 'c' },
    ]);
    expect([...schema.keys()]).toEqual(['d']);
  });

  it('accepts compatible types', () => {
    expect(isTypeCompatible('datetime', 'date')).toBe(true);
    expect(isTypeCompatible('date', 'datetime')).toBe(false);
    expect(isTypeCompatible('linkList', 'link')).toBe(true);
    expect(isTypeCompatible('list', 'number')).toBe(true);
    expect(isTypeCompatible('text', 'number')).toBe(true);
    expect(isTypeCompatible('text', 'list')).toBe(false);
    expect(isTypeCompatible('number', 'text')).toBe(false);
    expect(isTypeCompatible('boolean', 'text')).toBe(false);
  });

  it('checks a value against type and allowed values', () => {
    const entry = { type: 'list' as const, values: ['Red', 'green'] };
    expect(checkPropertyValue(entry, ['red', 'GREEN'], 'list')).toBeNull();
    expect(checkPropertyValue(entry, ['blue'], 'list')).toBe('value');
    expect(checkPropertyValue({ type: 'number', values: null }, 'many', 'text')).toBe('type');
    expect(checkPropertyValue({ type: 'number', values: null }, null, 'text')).toBeNull();
    expect(checkPropertyValue({ type: 'number', values: null }, [], 'list')).toBeNull();
  });
});
