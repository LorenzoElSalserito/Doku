import { describe, expect, it } from 'vitest';
import { parseNote } from '../markdown/parse';
import { buildQueryNote } from './data';
import { parseDokuQuery } from './dokuQuery';
import { evaluateQuery } from './evaluate';
import type { Query, QueryContext, QueryNoteData } from './types';

const note = (path: string, source: string): QueryNoteData =>
  buildQueryNote(parseNote(path, source), source, { modified: '2026-12-01', created: null, journalDate: null });

const ctx: QueryContext = { today: '2026-12-19', weekStart: 1, namesOf: (name) => [name.toLowerCase()] };

const run = (text: string, notes: QueryNoteData[]) => {
  const parse = parseDokuQuery(text);
  if (!parse.ok) throw new Error(parse.error.code);
  return evaluateQuery(parse.query as Query, notes, ctx);
};

/** A limit returns the first rows of the whole ordered result, each row complete. */
describe('limited query results', () => {
  const notes = Array.from({ length: 9 }, (_, index) =>
    note(`N${index}.md`, `---\nrank: ${(index * 5) % 9}\nstatus: ${index % 2 ? 'open' : 'closed'}\n---\n# N${index}\n`),
  );

  it('orders every match, then keeps the first rows whole', () => {
    const all = run('sort: [rank desc]\nview: table', notes);
    const some = run('sort: [rank desc]\nview: table\nlimit: 3', notes);
    expect(some.total).toBe(9);
    expect(some.rows).toEqual(all.rows.slice(0, 3));
    expect(some.rows.map((row) => row.values.rank)).toEqual([8, 7, 6]);
    expect(some.rows[0]!.values).toMatchObject({ status: expect.any(String), title: expect.any(String), path: expect.any(String) });
  });

  it('sorts blocks by their own property before the page’s', () => {
    const page = note('Tasks.md', '---\nweight: 5\n---\n- TODO first\n  weight:: 1\n- TODO second\n- TODO third\n  weight:: 9\n');
    const rows = run('from: tasks\nsort: [weight desc]\nlimit: 2', [page]).rows;
    expect(rows.map((row) => [row.text, row.values.weight])).toEqual([
      ['third', 9],
      ['second', 5],
    ]);
  });
});
