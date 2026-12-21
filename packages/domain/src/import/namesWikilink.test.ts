import { describe, expect, it } from 'vitest';
import { safeSegment } from './names';

describe('imported names', () => {
  it('leaves out the characters that would end a wikilink target', () => {
    expect(safeSegment('Issue #12')).toBe('Issue 12');
    expect(safeSegment('[Draft] Plan^2 | v1')).toBe('Draft Plan 2 v1');
  });
});
