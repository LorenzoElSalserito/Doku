import { describe, expect, it } from 'vitest';
import { uncaughtError } from './uncaughtError.js';

function failure(name: string, message: string): Error {
  const error = Object.assign(new Error(message), { name });
  error.stack = `${name}: ${message}\n    at draw (file:///opt/Doku/x.js:3:7)\n    at file:///opt/Doku/y.js:1:2`;
  return error;
}

describe('uncaughtError', () => {
  it('keeps the kind of an error and where it happened, never its message', () => {
    for (const [name, message] of [
      ['TypeError', "Cannot read properties of undefined (reading 'My therapy')"],
      ['RangeError', 'Invalid time zone specified: My therapy'],
      ['Error', 'Parse error on line 2:\nMy therapy'],
      ['Error', 'Parse error on line 2:\n    at My therapy:1:2\n    at home (therapy.md:3:4)'],
    ] as const) {
      expect(uncaughtError(failure(name, message))).toEqual({
        name,
        stack: '    at draw (file:///opt/Doku/x.js:3:7)\n    at file:///opt/Doku/y.js:1:2',
      });
    }
  });

  it('says only the type of what is not an error', () => {
    expect(uncaughtError('My therapy')).toEqual({ name: 'string' });
    expect(uncaughtError(null)).toEqual({ name: 'object' });
  });
});
