import { describe, expect, it } from 'vitest';
import { parseFrontmatter } from '../markdown/frontmatter';
import { parseDokuQuery } from '../query/dokuQuery';
import { cleanNotionName, notionDate, parseCsv, planNotionImport, propertyKey } from './notion';
import type { ImportEntry } from './types';

const md = (path: string, text: string): ImportEntry => ({ path, size: text.length, text });
const bin = (path: string): ImportEntry => ({ path, size: 10 });

const H = '0123456789abcdef0123456789abcdef';
const R1 = '11111111111111111111111111111111';
const R2 = '22222222222222222222222222222222';
const DB = 'ffffffffffffffffffffffffffffffff';

describe('Notion import pieces', () => {
  it('takes the ids off names', () => {
    expect(cleanNotionName(`Home ${H}.md`)).toBe('Home.md');
    expect(cleanNotionName(`Home ${H}`)).toBe('Home');
    expect(cleanNotionName(`Tasks ${DB}_all.csv`)).toBe('Tasks.csv');
    expect(cleanNotionName('image.png')).toBe('image.png');
  });

  it('reads CSV with quotes, commas and line breaks in fields', () => {
    expect(parseCsv('﻿Name,Notes\r\n"A, B","line one\nline ""two"""\r\nC,\r\n')).toEqual([
      ['Name', 'Notes'],
      ['A, B', 'line one\nline "two"'],
      ['C', ''],
    ]);
  });

  it('writes property keys and dates as Doku reads them', () => {
    expect(propertyKey('Due Date', 1)).toBe('due-date');
    expect(propertyKey('  ', 3)).toBe('property-4');
    expect(notionDate('December 19, 2026')).toBe('2026-12-19');
    expect(notionDate('2026/1/5')).toBe('2026-01-05');
    expect(notionDate('December 19, 2026 3:05 PM')).toBe('2026-12-19T15:05');
    expect(notionDate('December 19, 2026 → December 20, 2026')).toBeNull();
    expect(notionDate('soon')).toBeNull();
  });
});

describe('Notion import', () => {
  const entries = [
    md(`Home ${H}.md`, `# Home\n\nSee [Tasks](Home%20${H}/Tasks%20${DB}.csv) and [Ideas](Home%20${H}/Ideas%20${R2}.md).\n\n![pic](Home%20${H}/pic.png)\n`),
    md(`Home ${H}/Ideas ${R2}.md`, `# Ideas\n\nBack [home](../Home%20${H}.md).\n`),
    bin(`Home ${H}/pic.png`),
    md(`Home ${H}/Tasks ${DB}.csv`, 'Name,Status\nWrite,Done\n'),
    md(
      `Home ${H}/Tasks ${DB}_all.csv`,
      [
        'Name,Status,Done,Estimate,Due,Tags,Related',
        `Write,In progress,No,3,"December 19, 2026","a, b",Ideas (../Ideas%20${R2}.md)`,
        'Review,Done,Yes,1.5,2026/12/20,,',
        'Plan,,No,,,,',
      ].join('\n'),
    ),
    md(`Home ${H}/Tasks ${DB}/Write ${R1}.md`, '# Write\n\nStatus: In progress\nDone: No\nDue: December 19, 2026\n\nThe text of the task.\n'),
    md(`Home ${H}/Tasks ${DB}/Review ${R2}.md`, '# Review\n\nStatus: Done\n\nLooks good.\n'),
  ];

  it('cleans names, rewrites links, and copies files', () => {
    const plan = planNotionImport(entries);
    const paths = plan.files.map((file) => file.path).sort();
    expect(paths).toEqual(['Home.md', 'Home/Ideas.md', 'Home/Tasks.md', 'Home/Tasks/Plan.md', 'Home/Tasks/Review.md', 'Home/Tasks/Write.md', 'Home/pic.png']);
    const content = (path: string) => plan.files.find((file) => file.path === path)?.content;
    expect(content('Home.md')).toBe('# Home\n\nSee [Tasks](Home/Tasks.md) and [Ideas](Home/Ideas.md).\n\n![pic](Home/pic.png)\n');
    expect(content('Home/Ideas.md')).toBe('# Ideas\n\nBack [home](../Home.md).\n');
    expect(plan.files.find((file) => file.path === 'Home/pic.png')).toEqual({ path: 'Home/pic.png', from: `Home ${H}/pic.png` });
    expect(plan.report).toMatchObject({ kind: 'notion', notes: 6, attachments: 1, databases: 1 });
    expect(plan.report.warnings).toEqual([{ code: 'row-without-page', path: `Home ${H}/Tasks ${DB}_all.csv`, detail: 'Plan' }]);
  });

  it('turns each row into a note with its columns as typed properties, and the database into a table', () => {
    const plan = planNotionImport(entries);
    const content = (path: string) => plan.files.find((file) => file.path === path)!.content!;
    const write = content('Home/Tasks/Write.md');
    expect(write).toBe(
      [
        '---',
        'status: "In progress"',
        'done: false',
        'estimate: 3',
        'due: 2026-12-19',
        'tags:',
        '  - "a"',
        '  - "b"',
        'related:',
        '  - "[[Ideas]]"',
        '---',
        '# Write',
        '',
        'The text of the task.',
        '',
      ].join('\n'),
    );
    const properties = Object.fromEntries(parseFrontmatter(write).properties.map((property) => [property.key, [property.type, property.value]]));
    expect(properties).toEqual({
      status: ['text', 'In progress'],
      done: ['boolean', false],
      estimate: ['number', 3],
      due: ['date', '2026-12-19'],
      tags: ['list', ['a', 'b']],
      related: ['linkList', ['Ideas']],
    });
    expect(content('Home/Tasks/Review.md')).toContain('done: true\nestimate: 1.5\ndue: 2026-12-20\n---\n# Review\n\nLooks good.\n');
    expect(content('Home/Tasks/Plan.md')).toBe('---\ndone: false\n---\n# Plan\n');

    const table = content('Home/Tasks.md');
    const block = /```doku-query\n([\s\S]*?)```/.exec(table)![1]!;
    const parsed = parseDokuQuery(block);
    expect(parsed.ok).toBe(true);
    expect(block).toContain('path startswith "Home/Tasks/"');
    expect(block).toContain('columns: [title, status, done, estimate, due, tags, related]');
  });

  it('opens the Export folder some archives put everything in', () => {
    const plan = planNotionImport([md(`Export-1234abcd-0000/Page ${H}.md`, '# Page\n')]);
    expect(plan.files.map((file) => file.path)).toEqual(['Page.md']);
  });

  it('keeps two pages of the same name apart', () => {
    const plan = planNotionImport([md(`Untitled ${H}.md`, 'a'), md(`Untitled ${R1}.md`, 'b')]);
    expect(plan.files.map((file) => file.path)).toEqual(['Untitled.md', 'Untitled (2).md']);
    expect(plan.report.warnings).toEqual([{ code: 'renamed', path: `Untitled ${R1}.md`, detail: 'Untitled (2).md' }]);
  });
});
