import { describe, expect, it } from 'vitest';
import { isRelativeDateWord, resolveDateExpr } from './dates';
import { parseDokuQuery } from './dokuQuery';
import { matchQueryMacro, parseSimpleQuery } from './simple';
import type { Query, QueryFilter } from './types';

/** Query parsing and date words (PRD V2.10.1, V2.10.2; PLAN K7.1). */
const ok = (parse: ReturnType<typeof parseSimpleQuery>): Query => {
  if (!parse.ok) throw new Error(`${parse.error.code} at ${parse.error.line}:${parse.error.column}`);
  return parse.query;
};

describe('Logseq simple query', () => {
  it.each<[string, QueryFilter]>([
    ['[[Alice]]', { kind: 'ref', target: 'Alice' }],
    ['#Project', { kind: 'tag', tag: 'project' }],
    ['#[[Big idea]]', { kind: 'tag', tag: 'big idea' }],
    ['"exact words"', { kind: 'text', text: 'exact words' }],
    ['(page "Atomic Notes")', { kind: 'page', names: ['Atomic Notes'] }],
    ['(page [[Atomic Notes]] Alice)', { kind: 'page', names: ['Atomic Notes', 'Alice'] }],
    ['(namespace Projects)', { kind: 'namespace', name: 'Projects' }],
    ['(task TODO doing)', { kind: 'task', markers: ['TODO', 'DOING'] }],
    ['(todo now later)', { kind: 'task', markers: ['NOW', 'LATER'] }],
    ['(priority a B)', { kind: 'priority', levels: ['A', 'B'] }],
    ['(property type project)', { kind: 'property', key: 'type', value: 'project', scope: 'block' }],
    ['(property :Due_Date)', { kind: 'property', key: 'due-date', value: undefined, scope: 'block' }],
    ['(page-property rating 5)', { kind: 'property', key: 'rating', value: 5, scope: 'page' }],
    ['(page-property done true)', { kind: 'property', key: 'done', value: true, scope: 'page' }],
    ['(page-property owner [[Alice]])', { kind: 'property', key: 'owner', value: 'Alice', scope: 'page' }],
    ['(page-tags method #writing)', { kind: 'pageTags', tags: ['method', 'writing'] }],
    ['(all-page-tags)', { kind: 'allPageTags' }],
    ['(between -7d today)', { kind: 'between', from: '-7d', to: 'today' }],
    ['(between [[2026-10-01]] [[2026-10-31]])', { kind: 'between', from: '2026-10-01', to: '2026-10-31' }],
  ])('reads %s', (text, filter) => {
    expect(ok(parseSimpleQuery(text)).filter).toEqual(filter);
  });

  it('joins several top-level filters with and, nests and, or and not', () => {
    const query = ok(parseSimpleQuery('(or [[A]] (and #x (not (task DONE)))) "y"'));
    expect(query.filter).toEqual({
      kind: 'and',
      items: [
        { kind: 'or', items: [{ kind: 'ref', target: 'A' }, { kind: 'and', items: [{ kind: 'tag', tag: 'x' }, { kind: 'not', item: { kind: 'task', markers: ['DONE'] } }] }] },
        { kind: 'text', text: 'y' },
      ],
    });
  });

  it('takes sort-by and sample out of the filter, Logseq names included', () => {
    const query = ok(parseSimpleQuery('(and (task TODO) (sort-by created-at desc) (sort-by priority) (sample 3))'));
    expect(query.filter).toEqual({ kind: 'task', markers: ['TODO'] });
    expect(query.sort).toEqual([
      { field: 'created', dir: 'desc' },
      { field: 'priority', dir: 'asc' },
    ]);
    expect(query.sample).toBe(3);
  });

  it('returns notes for note-level filters only, blocks otherwise', () => {
    expect(ok(parseSimpleQuery('(and (page-property type project) (namespace P))')).from).toBe('notes');
    expect(ok(parseSimpleQuery('(page-tags a)')).from).toBe('notes');
    expect(ok(parseSimpleQuery('(and (page-property type project) [[A]])')).from).toBe('blocks');
    expect(ok(parseSimpleQuery('(property type project)')).from).toBe('blocks');
  });

  it.each<[string, string, number, number, string | null]>([
    ['', 'empty', 1, 1, null],
    ['(and [[A]]', 'unclosed-paren', 1, 1, null],
    ['[[A]])', 'unexpected-close', 1, 6, null],
    ['(page "Open', 'unclosed-string', 1, 7, null],
    ['[[Open', 'unclosed-link', 1, 1, null],
    ['(and\n  (whatever x))', 'unknown-filter', 2, 4, 'whatever'],
    ['(task)', 'missing-argument', 1, 6, 'task'],
    ['(task SOON)', 'bad-argument', 1, 7, 'SOON'],
    ['(priority D)', 'bad-argument', 1, 11, 'D'],
    ['(between -7d someday)', 'bad-date', 1, 14, 'someday'],
    ['(sort-by title sideways)', 'bad-argument', 1, 16, 'sideways'],
    ['(sample -1)', 'bad-argument', 1, 9, '-1'],
    ['plain', 'unknown-filter', 1, 1, 'plain'],
    ['(page (and x))', 'bad-argument', 1, 7, 'page'],
  ])('reports %j as %s at line and column', (text, code, line, column, detail) => {
    const parse = parseSimpleQuery(text);
    expect(parse.ok).toBe(false);
    if (!parse.ok) expect(parse.error).toEqual({ code, line, column, detail });
  });

  it('refuses queries that are too long or too deep, without work proportional to the nesting', () => {
    const deep = '('.repeat(9_000);
    const parse = parseSimpleQuery(deep);
    expect(parse.ok === false && parse.error.code).toBe('too-long');
    const nested = `${'(and '.repeat(40)}[[A]]${')'.repeat(40)}`;
    const second = parseSimpleQuery(nested);
    expect(second.ok === false && second.error.code).toBe('too-deep');
  });

  it.each([
    ['{{query [[A]]}}', '[[A]]'],
    ['- {{query (task TODO)}}', '(task TODO)'],
    ['  {{query (and (task TODO DOING) [[Doku Import]])}}  ', '(and (task TODO DOING) [[Doku Import]])'],
    ['{{query}}', ''],
    ['{{QUERY #x}}', '#x'],
  ])('finds the macro in %j', (line, text) => {
    expect(matchQueryMacro(line)).toBe(text);
  });

  it('ignores lines that only mention a query', () => {
    expect(matchQueryMacro('see {{query [[A]]}} here')).toBeNull();
    expect(matchQueryMacro('{{embed [[A]]}}')).toBeNull();
  });
});

describe('doku-query YAML', () => {
  const sample = [
    'from: notes            # notes | blocks | tasks | cards',
    'where:',
    '  - tags contains "progetto"',
    '  - stato != "chiuso"',
    '  - scadenza between [today, +14d]',
    'sort: [scadenza asc, priorita desc]',
    'group: stato',
    'view: kanban           # list | table | kanban | calendar | gallery',
    'columns: [titolo, stato, scadenza, responsabile]',
    'limit: 200',
  ].join('\n');

  it('reads the example of the documentation', () => {
    expect(parseDokuQuery(sample)).toEqual({
      ok: true,
      query: {
        syntax: 'doku',
        from: 'notes',
        filter: {
          kind: 'and',
          items: [
            { kind: 'compare', field: 'tags', op: 'contains', value: 'progetto' },
            { kind: 'compare', field: 'stato', op: '!=', value: 'chiuso' },
            { kind: 'compare', field: 'scadenza', op: 'between', value: ['today', '+14d'] },
          ],
        },
        sort: [
          { field: 'scadenza', dir: 'asc' },
          { field: 'priorita', dir: 'desc' },
        ],
        group: 'stato',
        view: 'kanban',
        columns: ['titolo', 'stato', 'scadenza', 'responsabile'],
        limit: 200,
        sample: null,
        title: null,
        dateField: null,
      },
    });
  });

  it.each<[string, QueryFilter]>([
    ['where: rating >= 4', { kind: 'compare', field: 'rating', op: '>=', value: 4 }],
    ['where: rating<3', { kind: 'compare', field: 'rating', op: '<', value: 3 }],
    ['where: done = true', { kind: 'compare', field: 'done', op: '=', value: true }],
    ['where: title startswith "Ma"', { kind: 'compare', field: 'title', op: 'startswith', value: 'Ma' }],
    ['where: owner exists', { kind: 'compare', field: 'owner', op: 'exists', value: null }],
    ['where: status in [open, "in review"]', { kind: 'compare', field: 'status', op: 'in', value: ['open', 'in review'] }],
    ['where: "Due Date" <= end-of-month', { kind: 'compare', field: 'due-date', op: '<=', value: 'end-of-month' }],
    ['where: owner = "[[Alice]]"', { kind: 'compare', field: 'owner', op: '=', value: 'Alice' }],
    ['where: modified > -1w', { kind: 'compare', field: 'modified', op: '>', value: '-1w' }],
  ])('reads the condition %j', (text, filter) => {
    const parse = parseDokuQuery(text);
    expect(parse.ok && parse.query.filter).toEqual(filter);
  });

  it('reads block lists, titles, calendar fields and defaults', () => {
    const parse = parseDokuQuery('title: "Reading list"\nfrom: tasks\nview: kanban\nsort:\n  - deadline\ncolumns:\n  - text\n  - title\ndate: deadline');
    expect(parse.ok && parse.query).toMatchObject({
      title: 'Reading list',
      from: 'tasks',
      view: 'kanban',
      group: 'task',
      sort: [{ field: 'deadline', dir: 'asc' }],
      columns: ['text', 'title'],
      dateField: 'deadline',
      filter: null,
    });
    expect(parseDokuQuery('# only a comment\nview: table').ok).toBe(true);
  });

  it.each<[string, string, number, number, string | null]>([
    ['', 'empty', 1, 1, null],
    ['# nothing', 'empty', 1, 1, null],
    ['from: pages', 'bad-value', 1, 7, 'pages'],
    ['view: board', 'bad-value', 1, 7, 'board'],
    ['color: red', 'unknown-key', 1, 1, 'color'],
    ['view: list\nview: table', 'duplicate-key', 2, 1, 'view'],
    ['where:\n  - rating ~ 4', 'unknown-operator', 2, 12, '~'],
    ['where:\n  - rating', 'bad-condition', 2, 11, 'rating'],
    ['where: due between [today]', 'bad-condition', 1, 20, '[today]'],
    ['where: status in open', 'bad-condition', 1, 18, 'open'],
    ['where: owner exists yes', 'bad-condition', 1, 21, 'yes'],
    ['limit: 0', 'bad-value', 1, 8, '0'],
    ['limit: many', 'bad-value', 1, 8, 'many'],
    ['sort: [title up]', 'bad-value', 1, 8, 'title up'],
    ['columns: [a, , b]', 'bad-value', 1, 14, '[a, , b]'],
    ['view: kanban', 'kanban-group', 1, 7, null],
    ['  - stray item', 'bad-line', 1, 3, '- stray item'],
    ['just words', 'bad-line', 1, 1, 'just words'],
    ['where:\n  - "unclosed', 'bad-condition', 2, 5, '"unclosed'],
  ])('reports %j as %s at line and column', (text, code, line, column, detail) => {
    const parse = parseDokuQuery(text);
    expect(parse.ok).toBe(false);
    if (!parse.ok) expect(parse.error).toEqual({ code, line, column, detail });
  });

  it('keeps # inside quotes and strips trailing comments', () => {
    const parse = parseDokuQuery('where: tags contains "#x" # the tag\ntitle: "A # B"');
    expect(parse.ok && parse.query.filter).toEqual({ kind: 'compare', field: 'tags', op: 'contains', value: '#x' });
    expect(parse.ok && parse.query.title).toBe('A # B');
  });
});

describe('date words', () => {
  // 2026-12-16 is a Wednesday.
  it.each<[string, string | null]>([
    ['today', '2026-12-16'],
    ['TOMORROW', '2026-12-17'],
    ['yesterday', '2026-12-15'],
    ['+7d', '2026-12-23'],
    ['-1w', '2026-12-09'],
    ['+2m', '2027-02-16'],
    ['-1y', '2025-12-16'],
    ['start-of-week', '2026-12-14'],
    ['end-of-week', '2026-12-20'],
    ['start-of-month', '2026-12-01'],
    ['end-of-month', '2026-12-31'],
    ['start-of-year', '2026-01-01'],
    ['end-of-year', '2026-12-31'],
    ['[[2026-10-01]]', '2026-10-01'],
    ['2026-02-30', null],
    ['2026-10-01T09:00', '2026-10-01'],
    ['someday', null],
  ])('%s', (expr, iso) => {
    expect(resolveDateExpr(expr, '2026-12-16')).toBe(iso);
  });

  it('clamps month steps to the last day and honours the first day of the week', () => {
    expect(resolveDateExpr('+1m', '2026-01-31')).toBe('2026-02-28');
    expect(resolveDateExpr('+1m', '2028-01-31')).toBe('2028-02-29');
    expect(resolveDateExpr('start-of-week', '2026-12-16', 0)).toBe('2026-12-13');
    expect(resolveDateExpr('end-of-week', '2026-12-20', 1)).toBe('2026-12-20');
    expect(isRelativeDateWord('+3d')).toBe(true);
    expect(isRelativeDateWord('2026-01-01')).toBe(false);
  });
});
