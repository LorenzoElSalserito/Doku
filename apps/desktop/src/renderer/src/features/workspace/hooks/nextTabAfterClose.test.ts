import { describe, expect, it } from 'vitest';
import { nextTabAfterClose } from './useDocumentTabs.js';

const tabs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('nextTabAfterClose', () => {
  it('selects the right neighbour of the closed tab', () => {
    expect(nextTabAfterClose(tabs, 'a')).toBe('b');
    expect(nextTabAfterClose(tabs, 'b')).toBe('c');
  });

  it('selects the left neighbour when the last tab closes', () => {
    expect(nextTabAfterClose(tabs, 'c')).toBe('b');
  });

  it('returns null when the only tab closes', () => {
    expect(nextTabAfterClose([{ id: 'a' }], 'a')).toBeNull();
  });

  it('falls back to the last tab when the closed id is unknown', () => {
    expect(nextTabAfterClose(tabs, 'zz')).toBe('c');
  });
});
