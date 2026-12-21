import { describe, expect, it } from 'vitest';
import { rebaseMarkdownLinks, rewriteWikiTargets } from './links';
import { PathAllocator, safeSegment } from './names';
import { dokuJournalFormat, planObsidianImport } from './obsidian';
import type { ImportEntry } from './types';

const md = (path: string, text: string): ImportEntry => ({ path, size: text.length, text });
const bin = (path: string): ImportEntry => ({ path, size: 10 });

describe('import names', () => {
  it('makes names every system accepts', () => {
    expect(safeSegment('a:b*c?.md')).toBe('a b c .md');
    expect(safeSegment('CON.md')).toBe('_CON.md');
    expect(safeSegment('trailing. ')).toBe('trailing');
    expect(safeSegment('')).toBe('Untitled');
    expect(safeSegment(`${'x'.repeat(300)}.md`)).toHaveLength(180);
  });

  it('keeps paths apart without regard to case, and folders in the case first used', () => {
    const paths = new PathAllocator();
    expect(paths.allocate('Notes/A.md')).toBe('Notes/A.md');
    expect(paths.allocate('Notes/a.md')).toBe('Notes/a (2).md');
    expect(paths.allocate('notes/B.md')).toBe('Notes/B.md');
    // A file where a folder is, and the other way round.
    expect(paths.allocate('Notes')).toBe('Notes (2)');
    paths.allocate('Solo.md');
    expect(paths.allocate('Solo.md/x.md')).not.toBe('Solo.md/x.md');
  });
});

describe('import links', () => {
  const moves = new Map([
    ['pages/Page One.md', 'Page One.md'],
    ['assets/pic (1).png', 'assets/pic (1).png'],
    ['pages/b.md', 'Sub/b.md'],
  ]);
  const moved = (path: string) => moves.get(path) ?? null;

  it('rewrites relative links and images for the new place of the note, leaving code and URLs', () => {
    const text = [
      'See [one](Page%20One.md#Intro) and ![pic](<../assets/pic (1).png> "Title").',
      'A [web](https://example.com/x.md) link, an [anchor](#top), `[code](b.md)`.',
      '```',
      '[fenced](b.md)',
      '```',
      'Then [b](./b.md#^abc).',
    ].join('\n');
    const missing: string[] = [];
    const out = rebaseMarkdownLinks(text, 'pages/Index.md', 'Index.md', moved, (target) => missing.push(target));
    expect(out.split('\n')).toEqual([
      'See [one](<Page One.md#Intro>) and ![pic](<assets/pic (1).png> "Title").',
      'A [web](https://example.com/x.md) link, an [anchor](#top), `[code](b.md)`.',
      '```',
      '[fenced](b.md)',
      '```',
      'Then [b](Sub/b.md#^abc).',
    ]);
    expect(missing).toEqual([]);
    expect(rebaseMarkdownLinks('[x](gone.md)', 'a.md', 'a.md', moved, (target) => missing.push(target))).toBe('[x](gone.md)');
    expect(missing).toEqual(['gone.md']);
  });

  it('rewrites wikilink targets, keeping headings, block ids and labels', () => {
    const rename = (target: string) => (target === 'Daily/2024-01-02' ? 'journals/2024-01-02' : null);
    expect(rewriteWikiTargets('[[Daily/2024-01-02#Plan|the plan]] ![[Daily/2024-01-02]] [[Other]] `[[Daily/2024-01-02]]`', rename)).toBe(
      '[[journals/2024-01-02#Plan|the plan]] ![[journals/2024-01-02]] [[Other]] `[[Daily/2024-01-02]]`',
    );
  });
});

describe('Obsidian import', () => {
  const labels = { bookmarks: 'Bookmarks' };

  it('copies the notes and files, and leaves the app’s settings and trash out', () => {
    const plan = planObsidianImport(
      [
        md('Home.md', '# Home\n\nSee [[Ideas]] and ![[cover.png]].\n'),
        md('Projects/Ideas.md', 'status:: open\n\nText.\n'),
        bin('cover.png'),
        md('.obsidian/app.json', '{}'),
        md('.obsidian/workspace.json', '{}'),
        md('.trash/Old.md', 'old'),
        bin('.DS_Store'),
      ],
      labels,
    );
    expect(plan.files.map((file) => file.path).sort()).toEqual(['Home.md', 'Projects/Ideas.md', 'cover.png']);
    expect(plan.files.find((file) => file.path === 'cover.png')).toEqual({ path: 'cover.png', from: 'cover.png' });
    expect(plan.files.find((file) => file.path === 'Home.md')?.content).toBe('# Home\n\nSee [[Ideas]] and ![[cover.png]].\n');
    expect(plan.report).toMatchObject({ kind: 'obsidian', notes: 2, attachments: 1, journals: 0 });
    expect(plan.report.skipped.map((issue) => [issue.code, issue.path])).toEqual([
      ['app-file-skipped', '.obsidian'],
      ['app-file-skipped', '.trash'],
    ]);
    expect(plan.config).toBeUndefined();
  });

  it('moves the daily notes into journals, follows them with path links, and keeps their format', () => {
    const plan = planObsidianImport(
      [
        md('.obsidian/core-plugins.json', '["daily-notes","file-explorer"]'),
        md('.obsidian/daily-notes.json', '{"folder":"Daily","format":"YYYY_MM_DD"}'),
        md('Daily/2024_01_02.md', 'Day.\n'),
        md('Daily/Notes about days.md', 'Not a day.\n'),
        md('Home.md', '[[Daily/2024_01_02|yesterday]] [[2024_01_02]] [day](Daily/2024_01_02.md)\n'),
      ],
      labels,
    );
    expect(plan.files.map((file) => file.path).sort()).toEqual(['Daily/Notes about days.md', 'Home.md', 'journals/2024_01_02.md']);
    expect(plan.files.find((file) => file.path === 'Home.md')?.content).toBe('[[journals/2024_01_02|yesterday]] [[2024_01_02]] [day](journals/2024_01_02.md)\n');
    expect(plan.config).toEqual({ journal: { format: 'yyyy_MM_dd' } });
    expect(plan.report.journals).toBe(1);
  });

  it('knows which daily note formats Doku has', () => {
    expect(dokuJournalFormat('YYYY-MM-DD')).toBe('yyyy-MM-dd');
    expect(dokuJournalFormat('DD.MM.YYYY')).toBe('dd.MM.yyyy');
    expect(dokuJournalFormat('dddd, MMMM Do YYYY')).toBeNull();
    expect(dokuJournalFormat('YYYY-MM-MM')).toBeNull();
    const plan = planObsidianImport([md('.obsidian/daily-notes.json', '{"format":"MMMM Do, YYYY"}'), md('December 19th, 2026.md', 'x')], labels);
    expect(plan.files.map((file) => file.path)).toEqual(['December 19th, 2026.md']);
  });

  it('turns the bookmarks into a note of links, groups as nested lists', () => {
    const plan = planObsidianImport(
      [
        md(
          '.obsidian/bookmarks.json',
          JSON.stringify({
            items: [
              { type: 'file', path: 'Home.md' },
              { type: 'group', title: 'Work', items: [{ type: 'heading', path: 'Projects/Ideas.md', subpath: '#Next', title: 'Next ideas' }] },
              { type: 'search', query: 'tag:#x' },
              { type: 'file', path: 'Missing.md' },
            ],
          }),
        ),
        md('Home.md', 'x'),
        md('Projects/Ideas.md', 'y'),
      ],
      labels,
    );
    expect(plan.files.find((file) => file.path === 'Bookmarks.md')?.content).toBe('# Bookmarks\n\n- [[Home]]\n- Work\n  - [[Projects/Ideas#Next|Next ideas]]\n');
    expect(plan.report.warnings).toEqual([{ code: 'link-not-found', path: '.obsidian/bookmarks.json', detail: 'Missing.md' }]);
  });

  it('says where Dataview fields inside a line stay text, and where a name had to change', () => {
    const plan = planObsidianImport([md('Task.md', 'Due [due:: 2024-01-01] and (owner:: Ada).\nstatus:: open\n'), md('a.md', 'x'), md('A.md', 'y')], labels);
    expect(plan.report.warnings).toEqual([
      { code: 'renamed', path: 'A.md', detail: 'A (2).md' },
      { code: 'inline-field-kept', path: 'Task.md', detail: '2' },
    ]);
  });
});
