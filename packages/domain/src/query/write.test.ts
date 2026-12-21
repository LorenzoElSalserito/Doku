import { describe, expect, it } from 'vitest';
import { setPageProperty } from './write';

describe('setPageProperty', () => {
  it('rewrites a front matter key in place', () => {
    expect(setPageProperty('---\nstatus: open\n---\n# Book\n', 'status', { value: 'done', type: 'text' })).toBe(
      '---\nstatus: done\n---\n# Book\n',
    );
  });

  it('writes a Logseq page property where the page keeps them, byte-order mark and all', () => {
    expect(setPageProperty('﻿status:: open\ntype:: book\n\n- first\n', 'status', { value: 'done', type: 'text' })).toBe(
      '﻿status:: done\ntype:: book\n\n- first\n',
    );
    expect(setPageProperty('type:: book\n- first\n', 'rating', { value: 4, type: 'number' })).toBe(
      'type:: book\nrating:: 4\n- first\n',
    );
  });

  it('adds front matter to a note with neither', () => {
    expect(setPageProperty('# Book\n\n- status:: open\n', 'status', { value: 'done', type: 'text' })).toBe(
      '---\nstatus: done\n---\n# Book\n\n- status:: open\n',
    );
  });

  it('keeps the line endings of the note', () => {
    expect(setPageProperty('type:: book\r\n- first\r\n', 'status', { value: 'done', type: 'text' })).toBe(
      'type:: book\r\nstatus:: done\r\n- first\r\n',
    );
  });
});
