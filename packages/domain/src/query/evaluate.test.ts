import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseNote } from '../markdown/parse';
import { buildQueryNote, linkNames } from './data';
import { parseDokuQuery } from './dokuQuery';
import { evaluateQuery, mayMatch, type QueryNoteSummary } from './evaluate';
import { findQueryBlocks, isQueryOnlyNote, printQuery, type QueryPrintLabels } from './print';
import { parseSimpleQuery } from './simple';
import { columnsFor, compareValues, groupRows } from './sort';
import type { Query, QueryContext, QueryNoteData, QueryParse } from './types';

/** Query evaluation, Logseq parity on the fixture vault, PDF form (PRD V2.10; PLAN K7.1, K7.4). */
const query = (parse: QueryParse): Query => {
  if (!parse.ok) throw new Error(`${parse.error.code} ${parse.error.detail} at ${parse.error.line}:${parse.error.column}`);
  return parse.query;
};

const note = (path: string, source: string, meta: Partial<{ modified: string; created: string | null; journalDate: string | null }> = {}): QueryNoteData =>
  buildQueryNote(parseNote(path, source), source, { modified: '2026-12-01', created: null, journalDate: null, ...meta });

const contextOf = (notes: readonly QueryNoteData[], today = '2026-12-16'): QueryContext => ({
  today,
  weekStart: 1,
  namesOf: (name) => {
    const key = name.toLowerCase();
    const hit = notes.find((n) => n.title.toLowerCase() === key || n.aliases.some((a) => a.toLowerCase() === key));
    return hit ? [key, hit.title.toLowerCase(), ...hit.aliases.map((a) => a.toLowerCase())] : [key];
  },
});

// ------------------------------------------------------------ Logseq fixture

const FIXTURE = join(__dirname, '../../../../tests/e2e/fixtures/vault-logseq');
const logseqNotes: QueryNoteData[] = ['journals', 'pages'].flatMap((folder) =>
  readdirSync(join(FIXTURE, folder))
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const journal = /^(\d{4})_(\d{2})_(\d{2})\.md$/.exec(file);
      return note(`${folder}/${file}`, readFileSync(join(FIXTURE, folder, file), 'utf-8'), {
        journalDate: journal ? `${journal[1]}-${journal[2]}-${journal[3]}` : null,
      });
    }),
);
const logseq = (text: string) => {
  const result = evaluateQuery(query(parseSimpleQuery(text)), logseqNotes, contextOf(logseqNotes, '2026-10-02'));
  return result.rows.map((row) => (row.kind === 'note' ? row.title : `${row.title}: ${row.text}`));
};

describe('Logseq parity on the fixture vault', () => {
  it.each<[string, string[]]>([
    ['(and (task TODO DOING) [[Doku Import]])', ['2026_10_01: Outline the [[Doku Import]] page']],
    ['(task LATER)', ['2026_10_02: Write the [[Projects/Doku]] summary']],
    ['(task DONE)', ['2026_10_01: Set up the graph']],
    ['(priority A)', ['2026_10_01: Outline the [[Doku Import]] page']],
    ['(page-property type project)', ['Projects___Doku']],
    ['(page-property type)', ['Alice', 'Atomic Notes', 'Projects___Doku']],
    ['(page-property status active)', ['Projects___Doku']],
    ['(page-tags method)', ['Atomic Notes']],
    ['(all-page-tags)', ['Atomic Notes']],
    ['(namespace Projects)', ['Projects___Doku']],
    ['(page "Atomic Notes")', ['Atomic Notes']],
    ['(page Atoms)', ['Atomic Notes']],
    ['#outline', ['2026_10_02: Grandchild block with #outline tag']],
    ['"index lives"', ['2026_10_03: The Doku index lives in {{cloze memory}} with a JSON cache. #card']],
    ['(property collapsed true)', ['Atomic Notes: Collapsed parent block']],
    ['(and [[Projects/Doku]] (not (task LATER)))', ['Alice: Works on [[Projects/Doku]].']],
    ['(between [[2026-10-03]] [[2026-10-03]])', [
      '2026_10_03: Bonjour means hello #card',
      '2026_10_03: The Doku index lives in {{cloze memory}} with a JSON cache. #card',
    ]],
    ['(and (between -1d today) (task TODO DOING))', [
      '2026_10_01: Outline the [[Doku Import]] page',
      '2026_10_01: Read about ((6720f0a1-0000-4000-8000-000000000001))',
    ]],
  ])('%s', (text, expected) => {
    expect(logseq(text)).toEqual(expected);
  });

  it('shows a matching block once, under its matching parent', () => {
    // "Grandchild block" matches too, but is shown under "First child block".
    const rows = logseq('"block"');
    expect(rows.slice(0, 3)).toEqual([
      '2026_10_02: First child block',
      '2026_10_02: Second child block',
      'Atomic Notes: Collapsed parent block',
    ]);
    expect(rows.some((row) => row.includes('Grandchild'))).toBe(false);
    expect(rows).toContain('Projects___Doku: Query block: {{query (and (task TODO DOING) [[Doku Import]])}}');
  });

  it('gives each block its breadcrumb and the journal day as date', () => {
    const result = evaluateQuery(query(parseSimpleQuery('#outline')), logseqNotes, contextOf(logseqNotes));
    expect(result.rows[0]).toMatchObject({
      kind: 'block',
      path: 'journals/2026_10_02.md',
      line: 4,
      breadcrumb: ['Notes from the review', 'First child block'],
      date: '2026-10-02',
    });
  });

  it('finds the query blocks of the fixture: one simple, one advanced', () => {
    const doku = readFileSync(join(FIXTURE, 'pages/Projects___Doku.md'), 'utf-8');
    expect(findQueryBlocks(doku)).toEqual([
      { syntax: 'simple', text: '(and (task TODO DOING) [[Doku Import]])', startLine: 6, endLine: 6 },
    ]);
    const advanced = findQueryBlocks(readFileSync(join(FIXTURE, 'pages/Doku Import.md'), 'utf-8'));
    expect(advanced).toHaveLength(1);
    expect(advanced[0]).toMatchObject({ syntax: 'advanced', startLine: 3, endLine: 8 });
  });

  it('reads Logseq page properties and the first image', () => {
    const atomic = logseqNotes.find((n) => n.title === 'Atomic Notes')!;
    expect(atomic.properties).toMatchObject({ type: 'concept' });
    expect(atomic.pageTags).toEqual(['method', 'writing']);
    expect(atomic.blocks[0]!.text).toBe('One idea per note.');
    expect(logseqNotes.find((n) => n.title === 'Doku Import')!.image).toBe('../assets/diagram.png');
  });
});

// ------------------------------------------------------------ doku-query

const projects: QueryNoteData[] = [
  note('Projects/Atlas.md', '---\ntags: [progetto, cliente]\nstato: aperto\nscadenza: 2026-12-20\npriorita: 2\nresponsabile: "[[Alice]]"\ndone: false\n---\n# Atlas\n\n![cover](img/atlas.png)\n'),
  note('Projects/Borea.md', '---\ntags: [progetto]\nstato: chiuso\nscadenza: 2026-12-18\npriorita: 3\n---\n'),
  note('Projects/Cirro.md', '---\ntags: [progetto/interno]\nscadenza: 2027-03-01\npriorita: 1\ndone: true\n---\n![[cirro.jpg]]\n'),
  note('Projects/Delta.md', '---\ntags: [progetto]\nstato: in corso\nscadenza: 2026-12-30\n---\n'),
  note('Notes/Idea.md', '---\nstato: aperto\n---\n- TODO [#B] Call Borea #urgent\n  SCHEDULED: <2026-12-17 Thu>\n- DONE Old thing\n- Child host\n  - TODO [#A] Nested task\n    DEADLINE: <2026-12-10 Thu>\n', { journalDate: null }),
];
const doku = (yaml: string, today = '2026-12-16') => evaluateQuery(query(parseDokuQuery(yaml)), projects, contextOf(projects, today));
const titles = (yaml: string, today?: string) => doku(yaml, today).rows.map((row) => row.title);

describe('doku-query evaluation', () => {
  it('runs the documented example', () => {
    expect(titles('from: notes\nwhere:\n  - tags contains "progetto"\n  - stato != "chiuso"\n  - scadenza between [today, +14d]\nsort: [scadenza asc]')).toEqual([
      'Atlas',
      'Delta',
    ]);
  });

  it.each<[string, string[]]>([
    ['where: tags contains progetto', ['Atlas', 'Borea', 'Cirro', 'Delta']],
    ['where: tags = cliente', ['Atlas']],
    ['where: stato = APERTO', ['Atlas', 'Idea']],
    ['where: stato != chiuso', ['Atlas', 'Cirro', 'Delta', 'Idea']],
    ['where: stato exists', ['Atlas', 'Borea', 'Delta', 'Idea']],
    ['where: stato in [chiuso, "in corso"]', ['Borea', 'Delta']],
    ['where: priorita >= 2', ['Atlas', 'Borea']],
    ['where: priorita < 2', ['Cirro']],
    ['where: scadenza < today', []],
    ['where: scadenza <= +4d', ['Atlas', 'Borea']],
    ['where: scadenza > end-of-month', ['Cirro']],
    ['where: done = true', ['Cirro']],
    ['where: done = false', ['Atlas']],
    ['where: responsabile = Alice', ['Atlas']],
    ['where: title startswith b', ['Borea']],
    ['where: path startswith Notes/', ['Idea']],
    ['where: priorita between [2, 3]', ['Atlas', 'Borea']],
  ])('%s', (yaml, expected) => {
    expect(titles(yaml)).toEqual(expected);
  });

  it('sorts by several fields, empty values last in both directions', () => {
    expect(titles('where: tags contains progetto\nsort: [priorita desc]')).toEqual(['Borea', 'Atlas', 'Cirro', 'Delta']);
    expect(titles('where: tags contains progetto\nsort: [stato asc, title desc]')).toEqual(['Atlas', 'Borea', 'Delta', 'Cirro']);
  });

  it('limits rows but counts every match', () => {
    const result = doku('where: tags contains progetto\nlimit: 2');
    expect(result.rows.map((row) => row.title)).toEqual(['Atlas', 'Borea']);
    expect(result.total).toBe(4);
  });

  it('lists tasks with their fields and dates, nested ones included', () => {
    const result = doku('from: tasks\nwhere: task != DONE\nsort: [priority asc]');
    expect(result.rows.map((row) => [row.text, row.values.task, row.values.priority, row.date])).toEqual([
      ['Nested task', 'TODO', 'A', '2026-12-10'],
      ['Call Borea #urgent', 'TODO', 'B', '2026-12-17'],
    ]);
    expect(result.rows[0]!.breadcrumb).toEqual(['Child host']);
  });

  it('filters blocks by inherited tags and by note properties', () => {
    expect(doku('from: blocks\nwhere: text contains borea').rows.map((row) => row.text)).toEqual(['Call Borea #urgent']);
    expect(doku('from: tasks\nwhere: stato = aperto').total).toBe(3);
  });

  it('places rows on the calendar by the chosen field', () => {
    const rows = doku('where: tags contains progetto\nview: calendar\ndate: scadenza').rows;
    expect(rows.map((row) => row.date)).toEqual(['2026-12-20', '2026-12-18', '2027-03-01', '2026-12-30']);
  });

  it('finds the first image of each note', () => {
    expect(doku('where: tags contains progetto').rows.map((row) => row.image)).toEqual(['img/atlas.png', null, 'cirro.jpg', null]);
  });

  it('samples without repeating', () => {
    const parsed = { ...query(parseDokuQuery('where: tags contains progetto')), sample: 2 };
    const result = evaluateQuery(parsed, projects, contextOf(projects), () => 0);
    expect(result.rows.map((row) => row.title)).toEqual(['Atlas', 'Borea']);
  });

  it('groups by value, no value last, kanban columns kept when empty', () => {
    const rows = doku('where: tags contains progetto').rows;
    const groups = groupRows(rows, 'stato', ['bozza']);
    expect(groups.map((group) => [group.key, group.rows.map((row) => row.title)])).toEqual([
      ['aperto', ['Atlas']],
      ['bozza', []],
      ['chiuso', ['Borea']],
      ['in corso', ['Delta']],
      [null, ['Cirro']],
    ]);
    const tasks = doku('from: tasks').rows;
    expect(groupRows(tasks, 'task').map((group) => group.key)).toEqual(['TODO', 'DONE']);
  });

  it('chooses columns: given ones, or the title and the most used properties', () => {
    const parsed = query(parseDokuQuery('where: tags contains progetto'));
    expect(columnsFor(parsed, doku('where: tags contains progetto').rows)).toEqual(['title', 'scadenza', 'priorita', 'stato', 'done', 'responsabile']);
    expect(columnsFor({ ...parsed, columns: ['stato'] }, [])).toEqual(['stato']);
  });

  it('orders values: numbers, dates, text, empty last', () => {
    expect([3, null, 1, 2].sort((a, b) => compareValues(a, b))).toEqual([1, 2, 3, null]);
    expect(['b', 'a10', 'a2'].sort((a, b) => compareValues(a, b))).toEqual(['a2', 'a10', 'b']);
    expect(compareValues('2026-01-02', '2025-12-31')).toBeGreaterThan(0);
  });
});

describe('index pre-filter', () => {
  const summary = (over: Partial<QueryNoteSummary>): QueryNoteSummary => ({
    path: 'a.md',
    title: 'a',
    aliases: [],
    tags: [],
    refs: [],
    propertyKeys: [],
    tasks: 0,
    cards: 0,
    ...over,
  });
  const ctx = contextOf([]);

  it.each<[string, Partial<QueryNoteSummary>, boolean]>([
    ['#x', { tags: ['x/y'] }, true],
    ['#x', { tags: ['y'] }, false],
    ['#x', { tags: ['x'] }, true],
    ['[[B]]', { refs: ['b'] }, true],
    ['[[B]]', { refs: ['c'] }, false],
    ['(task TODO)', { tasks: 0 }, false],
    ['(task TODO)', { tasks: 2 }, true],
    ['(property owner)', { propertyKeys: ['owner'] }, true],
    ['(property owner)', { propertyKeys: [] }, false],
    ['(or #x (property owner))', { propertyKeys: ['owner'] }, true],
    ['(not #x)', {}, true],
    ['"words"', {}, true],
  ])('%s on %j may match: %s', (text, over, expected) => {
    expect(mayMatch(query(parseSimpleQuery(text)), summary(over), ctx)).toBe(expected);
  });

  it('never skips a note that the full evaluation would return', () => {
    for (const text of ['#urgent', '(task TODO)', '(and (task TODO) (not (priority A)))', '[[Alice]]', '(page-property stato aperto)']) {
      const parsed = query(parseSimpleQuery(text));
      const ctx2 = contextOf(projects);
      const hits = new Set(evaluateQuery(parsed, projects, ctx2).rows.map((row) => row.path));
      for (const data of projects) {
        const s = summary({
          path: data.path,
          title: data.title,
          tags: data.tags,
          refs: data.refs,
          propertyKeys: [...Object.keys(data.properties), ...data.blocks.flatMap((b) => Object.keys(b.properties))],
          tasks: data.blocks.filter((b) => b.task).length,
        });
        if (hits.has(data.path)) expect(mayMatch(parsed, s, ctx2)).toBe(true);
      }
    }
  });
});

describe('saved views and PDF form', () => {
  const labels: QueryPrintLabels = {
    untitled: 'Query',
    count: (count, total) => (count === total ? `${count} results` : `${count} of ${total} results`),
    field: (field) => field.toUpperCase(),
    noValue: 'No value',
    yes: 'Yes',
    no: 'No',
  };

  it('knows a note made of one query', () => {
    expect(isQueryOnlyNote('# Reading\n\n```doku-query\nview: table\n```\n')).toBe(true);
    expect(isQueryOnlyNote('{{query #x}}\n')).toBe(true);
    expect(isQueryOnlyNote('Intro\n{{query #x}}\n')).toBe(false);
    expect(isQueryOnlyNote('{{query #x}}\n{{query #y}}\n')).toBe(false);
    expect(isQueryOnlyNote('```js\n{{query #x}}\n```\n')).toBe(false);
    expect(isQueryOnlyNote('---\ntags: [view]\n---\ntitle:: Reading\n{{query #x}}\n')).toBe(true);
    expect(isQueryOnlyNote('---\nunclosed\n{{query #x}}\n')).toBe(false);
  });

  it('prints a table for table and kanban, a list for list and calendar', () => {
    const table = query(parseDokuQuery('title: Projects | open\nwhere: tags contains progetto\ncolumns: [title, done]\nview: table\nlimit: 2'));
    expect(printQuery(table, doku('where: tags contains progetto\nlimit: 2'), labels)).toBe(
      '**Projects \\| open** · 2 of 4 results\n\n| TITLE | DONE |\n| --- | --- |\n| Atlas | No |\n| Borea |  |\n',
    );
    const kanban = query(parseDokuQuery('where: tags contains progetto\nview: kanban\ngroup: stato\ncolumns: [title]'));
    expect(printQuery(kanban, doku('where: tags contains progetto'), labels)).toContain('| STATO | TITLE |\n| --- | --- |\n| aperto | Atlas |\n| chiuso | Borea |\n| in corso | Delta |\n| No value | Cirro |');
    const calendar = query(parseDokuQuery('where: tags contains progetto\nview: calendar\ndate: scadenza'));
    expect(printQuery(calendar, doku('where: tags contains progetto\ndate: scadenza'), labels)).toBe(
      '**Query** · 4 results\n\n- 2026-12-18 — Borea\n- 2026-12-20 — Atlas\n- 2026-12-30 — Delta\n- 2027-03-01 — Cirro\n',
    );
    const blocks = query(parseDokuQuery('from: tasks\nwhere: priority = A'));
    expect(printQuery(blocks, doku('from: tasks\nwhere: priority = A'), labels)).toBe('**Query** · 1 results\n\n- Nested task (Idea › Child host)\n');
  });

  it('names link targets with and without folders', () => {
    expect(linkNames('Projects/Doku.md')).toEqual(['projects/doku', 'doku']);
    expect(linkNames('Alice')).toEqual(['alice']);
  });
});
