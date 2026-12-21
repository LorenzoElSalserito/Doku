import { describe, expect, it } from 'vitest';
import { parseNote } from '../markdown';
import { buildQueryNote, firstImage } from './data';
import { resolveDateExpr } from './dates';
import { parseDokuQuery } from './dokuQuery';
import { printQuery } from './print';
import { MAX_QUERY_LENGTH } from './types';
import { setPageProperty } from './write';

const elapsed = (run: () => void) => {
  const start = performance.now();
  run();
  return performance.now() - start;
};

describe('query limits', () => {
  it('reads nested lists in linear time and stops at the depth limit with a position', () => {
    let nested = 'a';
    while (`from: notes\nwhere:\n  - x in [a,${nested}]`.length < MAX_QUERY_LENGTH - 40) nested = `[a,${nested}]`;
    const text = `from: notes\nwhere:\n  - x in [a,${nested}]`;
    let result: ReturnType<typeof parseDokuQuery> | null = null;
    expect(elapsed(() => (result = parseDokuQuery(text)))).toBeLessThan(500);
    expect(result).toMatchObject({ ok: false, error: { code: 'too-deep', line: 3 } });
    const deep = `from: notes\nwhere:\n  - x in ${'['.repeat(3900)}1${']'.repeat(3900)}`;
    expect(parseDokuQuery(deep)).toMatchObject({ ok: false, error: { code: 'too-deep' } });
    expect(parseDokuQuery('from: notes\nwhere:\n  - x in [a, [b, c]]')).toMatchObject({ ok: true });
  });

  it('finds the first image in one pass, even after a long unterminated link', () => {
    const pasted = `![](data:image/png;base64,${'A'.repeat(300_000)}`;
    let found: string | null = 'x';
    expect(elapsed(() => (found = firstImage(pasted)))).toBeLessThan(200);
    expect(found).toBeNull();
    expect(firstImage('Text ![cover](img/a b.png "x") and ![[c.jpg|200]]')).toBe('img/a');
    expect(firstImage('![cover](<img/a b.png>)')).toBe('img/a b.png');
    expect(firstImage('![[Note]] then ![[pics/c.JPG#small]]')).toBe('pics/c.JPG');
    const note = parseNote('n.md', `![x](${'y'.repeat(100_000)}\n`);
    expect(elapsed(() => buildQueryNote(note, `![x](${'y'.repeat(100_000)}\n`, { modified: '2026-01-01', created: null, journalDate: null }))).toBeLessThan(500);
  });

  it('writes a page property where queries read it', () => {
    expect(setPageProperty('---\na: 1\n---\nstatus:: open\n- x\n', 'status', { value: 'done', type: 'text' })).toBe(
      '---\na: 1\n---\nstatus:: done\n- x\n',
    );
    expect(setPageProperty('---\na: 1\n---\nstatus:: open\n', 'rating', { value: 2, type: 'number' })).toBe(
      '---\na: 1\nrating: 2\n---\nstatus:: open\n',
    );
  });

  it('keeps relative dates inside four-digit years', () => {
    expect(resolveDateExpr('+999y', '2026-12-18')).toBe('3025-12-18');
    expect(resolveDateExpr('+9999y', '2026-12-18')).toBeNull();
  });

  it('prints one line per block, never a heading or a list of its own', () => {
    const out = printQuery(
      { from: 'blocks', view: 'list', group: null, columns: [], title: 'T' },
      {
        rows: [
          { kind: 'block', path: 'a.md', title: 'A', line: 1, text: '# Big\n- more', breadcrumb: [], values: {}, date: null },
          { kind: 'block', path: 'a.md', title: 'A', line: 3, text: '1. first', breadcrumb: [], values: {}, date: null },
        ],
        total: 2,
      },
      { untitled: '', count: (n) => `${n}`, field: (f) => f, noValue: '-', yes: 'y', no: 'n' },
    );
    expect(out).toBe('**T** · 2\n\n- \\# Big (A)\n- 1\\. first (A)\n');
  });
});
