import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Note } from '../vault/types';
import { parseNote, slugify, uniqueSlug } from './parse';

const FIXTURES = fileURLToPath(new URL('../../../../tests/e2e/fixtures/', import.meta.url));
const fixture = (rel: string): Note => parseNote(rel, readFileSync(FIXTURES + rel, 'utf8'));
const shape = (n: Note) => n.blocks.map((b) => [b.level, b.parent, b.startLine, b.endLine, b.text]);

describe('fixtures', () => {
  it('reads Logseq page properties, alias, id:: and block refs', () => {
    const n = fixture('vault-logseq/pages/Atomic Notes.md');
    expect(n.title).toBe('Atomic Notes');
    expect(n.aliases).toEqual(['Atomic Note', 'Atoms']);
    expect(n.tags).toEqual(['method', 'writing']);
    expect(n.frontmatter).toEqual([]);
    expect(n.blocks[0]!.properties.map((p) => [p.key, p.type, p.source, p.line])).toEqual([
      ['fixture', 'text', 'block', 0],
      ['alias', 'list', 'block', 1],
      ['tags', 'list', 'block', 2],
      ['type', 'text', 'block', 3],
    ]);
    expect(n.blocks[1]).toMatchObject({
      id: '6720f0a1-0000-4000-8000-000000000001',
      text: 'One idea per note.',
      startLine: 5,
      endLine: 6,
    });
    expect(n.links).toEqual([
      {
        kind: 'blockRef',
        target: '6720f0a1-0000-4000-8000-000000000001',
        heading: null,
        blockId: '6720f0a1-0000-4000-8000-000000000001',
        alias: null,
        line: 7,
        column: 20,
      },
    ]);
    expect(n.blocks[4]).toMatchObject({ level: 1, parent: 3, text: 'Hidden child' });
    expect(n.blocks[3]!.properties[0]).toMatchObject({
      key: 'collapsed',
      value: true,
      type: 'boolean',
    });
  });

  it('reads Logseq tasks with priority and SCHEDULED on the next line', () => {
    const n = fixture('vault-logseq/journals/2026_10_01.md');
    expect(n.blocks.map((b) => b.task)).toEqual([
      null,
      null,
      { marker: 'TODO', done: false, priority: 'A', scheduled: '2026-10-03', deadline: null },
      { marker: 'DOING', done: false, priority: null, scheduled: null, deadline: null },
      { marker: 'DONE', done: true, priority: null, scheduled: null, deadline: null },
    ]);
    expect(n.blocks[2]!.text).toBe('Outline the [[Doku Import]] page');
    expect(n.blocks[2]!.endLine).toBe(4);
  });

  it('reads tab-nested blocks, a deadline and a Logseq embed', () => {
    const n = fixture('vault-logseq/journals/2026_10_02.md');
    expect(shape(n).slice(1, 5)).toEqual([
      [0, null, 2, 2, 'Notes from the review'],
      [1, 1, 3, 3, 'First child block'],
      [2, 2, 4, 4, 'Grandchild block with #outline tag'],
      [1, 1, 5, 5, 'Second child block'],
    ]);
    expect(n.blocks[5]!.task).toMatchObject({ marker: 'LATER', deadline: '2026-10-09' });
    expect(n.links.at(-1)).toMatchObject({ kind: 'embed', target: 'Atomic Notes' });
    expect(n.tags).toEqual(['outline']);
  });

  it('treats #+BEGIN_QUERY blocks as code', () => {
    const n = fixture('vault-logseq/pages/Doku Import.md');
    expect(n.tags).toEqual([]);
    expect(n.blocks[2]).toMatchObject({ startLine: 3, endLine: 8, task: null });
    expect(n.links.map((l) => [l.kind, l.target])).toEqual([['embed', '../assets/diagram.png']]);
  });

  it('reads Obsidian links, aliases and callouts', () => {
    const n = fixture('vault-obsidian/Notes/Welcome.md');
    expect(n.aliases).toEqual(['Start Here']);
    expect(n.tags).toEqual(['hub']);
    expect(n.links.map((l) => [l.kind, l.target, l.heading, l.blockId, l.alias])).toEqual([
      ['wiki', 'Second Brain', null, null, 'my second brain'],
      ['wiki', 'Second Brain', 'Why', null, null],
      ['wiki', 'Second Brain', null, 'core-idea', null],
      ['embed', 'Second Brain', 'Why', null, null],
      ['embed', 'Attachments/photo.png', null, null, null],
    ]);
    expect(n.blocks[3]!.text).toBe(
      '[!note] Callout Obsidian callouts must survive the import as quotes.',
    );
  });

  it('reads Obsidian block ids, nested tags and front matter dates', () => {
    const n = fixture('vault-obsidian/Notes/Second Brain.md');
    expect(n.blocks.find((b) => b.id === 'core-idea')?.text).toBe(
      'Capture, organise, distil, express.',
    );
    expect(n.tags).toEqual(['method', 'method/para']);
    expect(n.frontmatter.find((p) => p.key === 'created')).toMatchObject({
      value: '2026-09-30',
      type: 'date',
    });
    expect(n.headings.map((h) => [h.level, h.slug])).toEqual([
      [1, 'second-brain'],
      [2, 'why'],
    ]);
  });

  it('reads GFM checkboxes', () => {
    const n = fixture('vault-obsidian/Daily/2026-10-01.md');
    expect(
      n.blocks.filter((b) => b.task).map((b) => [b.task!.marker, b.task!.done, b.text]),
    ).toEqual([
      ['TODO', false, 'Review [[Second Brain]]'],
      ['DONE', true, 'Import the vault'],
    ]);
  });

  it('keeps the hard breaks of a card front and drops the tag and the id', () => {
    const source = '- Which layer routes? #card #net\\\n  A. Physical\\\n  B. Network ^net-1\n  - **B.** Network\n- Wrapped\n  question #card\n  - Answer\n';
    const fronts = parseNote('Cards.md', source).blocks.filter((b) => b.card).map((b) => b.card!.front);
    expect(fronts).toEqual(['Which layer routes? #net\\\nA. Physical\\\nB. Network', 'Wrapped question']);
  });

  it('reads cards with their children', () => {
    const n = fixture('vault-small/cards/Spanish.md');
    const cards = n.blocks.filter((b) => b.card);
    expect(cards.map((c) => c.card!.front)).toEqual(['¿Dónde está la biblioteca?', 'Gracias']);
    expect(n.blocks[n.blocks.indexOf(cards[0]!) + 1]).toMatchObject({
      parent: n.blocks.indexOf(cards[0]!),
      text: 'Where is the library?',
    });
  });

  it('reads typed front matter and links in link properties', () => {
    const n = fixture('vault-small/pages/Properties Showcase.md');
    expect(n.frontmatter.map((p) => p.type)).toEqual([
      'text',
      'text',
      'number',
      'boolean',
      'date',
      'datetime',
      'list',
      'link',
    ]);
    expect(n.links).toEqual([
      {
        kind: 'wiki',
        target: 'Alice Rossi',
        heading: null,
        blockId: null,
        alias: null,
        line: 8,
        column: 7,
      },
    ]);
  });

  it('ignores tags inside inline code and handles Unicode titles', () => {
    expect(fixture('vault-small/pages/Tags.md').tags).toEqual([
      'method/zettelkasten',
      'people',
      'reading/books',
    ]);
    expect(fixture('vault-small/pages/Unicode Àccénted.md').title).toBe('Unicode Àccénted');
  });

  it('reads inline SCHEDULED/DEADLINE and priorities in vault-small journals', () => {
    expect(fixture('vault-small/journals/2026-10-01.md').blocks.find((b) => b.task)?.task).toEqual({
      marker: 'TODO',
      done: false,
      priority: null,
      scheduled: '2026-10-03',
      deadline: null,
    });
    const j2 = fixture('vault-small/journals/2026-10-02.md').blocks.find((b) => b.task);
    expect(j2?.task).toMatchObject({ priority: 'A', deadline: '2026-10-10' });
    expect(j2?.text).toBe('Review the vault index budget');
  });
});

describe('block structure', () => {
  const nested8 = (indent: string) =>
    Array.from({ length: 8 }, (_, i) => `${indent.repeat(i)}- level ${i}`).join('\n') +
    '\n- back to top\n';

  it.each([
    ['tabs', '\t'],
    ['two spaces', '  '],
    ['four spaces', '    '],
  ])('nests 8 levels with %s', (_n, indent) => {
    const n = parseNote('n.md', nested8(indent));
    expect(n.blocks.map((b) => [b.level, b.parent])).toEqual([
      [0, null],
      [1, 0],
      [2, 1],
      [3, 2],
      [4, 3],
      [5, 4],
      [6, 5],
      [7, 6],
      [0, null],
    ]);
    expect(n.blocks[7]!.text).toBe('level 7');
  });

  it('returns to the right ancestor after deep nesting', () => {
    const n = parseNote('n.md', '- a\n  - b\n    - c\n  - d\n- e\n');
    expect(n.blocks.map((b) => [b.text, b.level, b.parent])).toEqual([
      ['a', 0, null],
      ['b', 1, 0],
      ['c', 2, 1],
      ['d', 1, 0],
      ['e', 0, null],
    ]);
  });

  it('recognizes every list marker', () => {
    const n = parseNote('n.md', '* star\n+ plus\n1. one\n2) two\n-\n- \n');
    expect(n.blocks.map((b) => b.text)).toEqual(['star', 'plus', 'one', 'two', '', '']);
  });

  it('splits top-level paragraphs, headings, quotes and tables', () => {
    const src =
      '# Title\nIntro line one\nline two\n\n> quote\n> more\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n---\n\nlast\n\n\n';
    const n = parseNote('n.md', src);
    expect(shape(n)).toEqual([
      [0, null, 0, 0, 'Title'],
      [0, null, 1, 2, 'Intro line one line two'],
      [0, null, 4, 5, 'quote more'],
      [0, null, 7, 9, '| a | b | |---|---| | 1 | 2 |'],
      [0, null, 13, 13, 'last'],
    ]);
  });

  it('lets a list interrupt a paragraph and a heading end a list', () => {
    const n = parseNote('n.md', 'para\n- item\n# H\nafter\n');
    expect(shape(n)).toEqual([
      [0, null, 0, 0, 'para'],
      [0, null, 1, 1, 'item'],
      [0, null, 2, 2, 'H'],
      [0, null, 3, 3, 'after'],
    ]);
  });

  it('attaches indented and lazy continuation lines to the last item', () => {
    const n = parseNote('n.md', '- a\nlazy\n  - b\n\n    more b\n\nnot in list\n');
    expect(shape(n)).toEqual([
      [0, null, 0, 1, 'a lazy'],
      [1, 0, 2, 4, 'b more b'],
      [0, null, 6, 6, 'not in list'],
    ]);
  });

  it('turns setext underlines into headings', () => {
    const n = parseNote('n.md', 'Big title\n===\n\nSmall\ntitle\n---\n');
    expect(n.headings.map((h) => [h.level, h.text, h.line])).toEqual([
      [1, 'Big title', 0],
      [2, 'Small title', 3],
    ]);
    expect(shape(n)).toEqual([
      [0, null, 0, 1, 'Big title'],
      [0, null, 3, 5, 'Small title'],
    ]);
  });

  it('collapses whitespace and strips properties from block text', () => {
    const n = parseNote('n.md', '- one   two\t three\n  key:: value\n  four\n');
    expect(n.blocks[0]).toMatchObject({ text: 'one two three four', endLine: 2 });
    expect(n.blocks[0]!.properties).toEqual([
      { key: 'key', value: 'value', type: 'text', source: 'block', line: 1 },
    ]);
  });

  it('gives the same structure for CRLF, LF and BOM sources', () => {
    const lf = '---\ntags: [a]\n---\n# H\n- TODO x [[L]]\n  SCHEDULED: <2026-11-03 Tue>\n';
    const a = parseNote('n.md', lf);
    const b = parseNote('n.md', '﻿' + lf.replace(/\n/g, '\r\n'));
    expect(b).toEqual(a);
    expect(a.blocks[1]!.task?.scheduled).toBe('2026-11-03');
  });

  it('normalizes the path and derives the title', () => {
    const n = parseNote('pages\\sub\\Città 🚀.md', '');
    expect(n).toMatchObject({
      path: 'pages/sub/Città 🚀.md',
      title: 'Città 🚀',
      blocks: [],
      links: [],
      tags: [],
    });
  });
});

describe('code is opaque', () => {
  const inert = '[[Link]] #tag ((abc)) [m](m.md)';

  it.each([
    ['backtick fence', '```js\nTODO x\n- [ ] y\nkey:: v\n' + inert + '\n```\n'],
    ['tilde fence', '~~~\n' + inert + '\n~~~\n'],
    ['longer closer', '````\n```\n' + inert + '\n`````\n'],
    ['unclosed fence', '```\n' + inert + '\n'],
    ['indented code', 'para\n\n    ' + inert + '\n\n    more\n'],
    ['org block', '#+BEGIN_SRC\n' + inert + '\n#+end_src\n'],
    ['fence in item', '- code:\n  ```\n  ' + inert + '\n  ```\n'],
    ['fence opening an item', '- ```\n  ' + inert + '\n  ```\n'],
    ['inline code', '`' + inert + '` and ``' + inert + '``\n'],
  ])('ignores links, tags, tasks and properties in %s', (_name, src) => {
    const n = parseNote('n.md', src);
    expect(n.links).toEqual([]);
    expect(n.tags).toEqual([]);
    expect(n.blocks.every((b) => b.task === null && b.properties.length === 0)).toBe(true);
  });

  it('resumes parsing after a fence', () => {
    const n = parseNote('n.md', '```\n[[No]]\n```\n[[Yes]] #yes\n');
    expect(n.links.map((l) => [l.target, l.line])).toEqual([['Yes', 3]]);
    expect(n.tags).toEqual(['yes']);
    expect(shape(n)).toEqual([
      [0, null, 0, 2, '[[No]]'],
      [0, null, 3, 3, '[[Yes]] #yes'],
    ]);
  });

  it('closes an item fence at a less indented line', () => {
    const n = parseNote('n.md', '- a\n  ```\n  [[No]]\n- [[Yes]]\n');
    expect(n.links.map((l) => l.target)).toEqual(['Yes']);
    expect(n.blocks.map((b) => [b.startLine, b.endLine])).toEqual([
      [0, 2],
      [3, 3],
    ]);
  });

  it('does not treat a backtick fence with backticks in the info string as a fence', () => {
    expect(parseNote('n.md', '``` a`b\n[[X]]\n').links.map((l) => l.target)).toEqual(['X']);
  });
});

describe('headings', () => {
  it('builds unique GitHub slugs', () => {
    const n = parseNote(
      'n.md',
      '# Intro\n## Intro\n### Intro\n# Intro-1\n## Città & Ünïcode: 東京!\n#### Closing ##\n##### ^only\n###### #\n',
    );
    expect(n.headings.map((h) => [h.level, h.text, h.slug])).toEqual([
      [1, 'Intro', 'intro'],
      [2, 'Intro', 'intro-1'],
      [3, 'Intro', 'intro-2'],
      [1, 'Intro-1', 'intro-1-1'],
      [2, 'Città & Ünïcode: 東京!', 'città--ünïcode-東京'],
      [4, 'Closing', 'closing'],
      [5, '', ''],
      [6, '', '-1'],
    ]);
  });

  it('strips a trailing block id from headings', () => {
    const n = parseNote('n.md', '## Why ^why-id\n');
    expect(n.headings[0]).toMatchObject({ text: 'Why', slug: 'why' });
    expect(n.blocks[0]!.id).toBe('why-id');
  });

  it('reads headings written inside outliner blocks', () => {
    const n = parseNote('n.md', '- ## Block heading\n  - child\n');
    expect(n.headings).toEqual([
      { level: 2, text: 'Block heading', slug: 'block-heading', line: 0 },
    ]);
    expect(n.blocks[0]!.text).toBe('Block heading');
  });

  it('exposes slug helpers', () => {
    expect(slugify('Hello, World_2 - x')).toBe('hello-world_2---x');
    const seen = new Map<string, number>();
    expect([
      uniqueSlug('a', seen),
      uniqueSlug('a', seen),
      uniqueSlug('a-1', seen),
      uniqueSlug('a', seen),
    ]).toEqual(['a', 'a-1', 'a-1-1', 'a-2']);
  });
});

describe('block ids', () => {
  it('reads ^id at the end of paragraphs and items, and id::', () => {
    const n = parseNote(
      'n.md',
      'Para text ^abc-123\n\n- item ^i1\n- other\n  id:: 650f-uuid\n- ^solo\n- not^an-id\n- n\n  id:: 42\n',
    );
    expect(n.blocks.map((b) => [b.id, b.text])).toEqual([
      ['abc-123', 'Para text'],
      ['i1', 'item'],
      ['650f-uuid', 'other'],
      ['solo', ''],
      [null, 'not^an-id'],
      ['42', 'n'],
    ]);
  });

  it('prefers the ^id over id:: and ignores ids in code blocks', () => {
    const n = parseNote('n.md', '- a ^x\n  id:: y\n\n```\ncode ^nope\n```\n');
    expect(n.blocks.map((b) => b.id)).toEqual(['x', null]);
  });
});

describe('tasks', () => {
  it.each([
    ['TODO', false],
    ['DOING', false],
    ['DONE', true],
    ['LATER', false],
    ['NOW', false],
    ['WAITING', false],
    ['IN-PROGRESS', false],
    ['CANCELED', true],
    ['CANCELLED', true],
  ])('recognizes %s', (marker, done) => {
    const n = parseNote('n.md', `- ${marker} something\n`);
    expect(n.blocks[0]!.task).toEqual({
      marker,
      done,
      priority: null,
      scheduled: null,
      deadline: null,
    });
    expect(n.blocks[0]!.text).toBe('something');
  });

  it.each([
    ['- todo lower'],
    ['- TODOS plural'],
    ['- TODO: colon'],
    ['- [ ]x no space'],
    ['[ ] paragraph checkbox'],
    ['- FOO bar'],
    ['# TODO heading'],
  ])('does not read %j as a task', (src) => {
    expect(parseNote('n.md', src).blocks[0]!.task).toBeNull();
  });

  it('reads markers in paragraphs, empty task text and capital X checkboxes', () => {
    const n = parseNote('n.md', 'TODO in a paragraph\n\n- DONE\n- [X] Shipped\n- [ ]\n');
    expect(n.blocks.map((b) => [b.task?.marker, b.task?.done, b.text])).toEqual([
      ['TODO', false, 'in a paragraph'],
      ['DONE', true, ''],
      ['DONE', true, 'Shipped'],
      ['TODO', false, ''],
    ]);
  });

  it('reads priorities and planning dates in every position', () => {
    const src = [
      '- TODO [#B] Inline SCHEDULED: <2026-11-03 Tue> text',
      '- NOW Next line [#C]',
      '  SCHEDULED: <2026-11-03 Tue> DEADLINE: <2026-11-05 Thu 14:00 .+1w>',
      '- WAITING bad date',
      '  DEADLINE: <2026-02-30 Mon>',
      '- LATER props',
      '  scheduled:: 2026-12-01',
      '  deadline:: 2026-12-24',
      '- not a task SCHEDULED: <2026-11-03>',
    ].join('\n');
    const n = parseNote('n.md', src);
    expect(n.blocks.map((b) => b.task)).toEqual([
      { marker: 'TODO', done: false, priority: 'B', scheduled: '2026-11-03', deadline: null },
      {
        marker: 'NOW',
        done: false,
        priority: 'C',
        scheduled: '2026-11-03',
        deadline: '2026-11-05',
      },
      { marker: 'WAITING', done: false, priority: null, scheduled: null, deadline: null },
      {
        marker: 'LATER',
        done: false,
        priority: null,
        scheduled: '2026-12-01',
        deadline: '2026-12-24',
      },
      null,
    ]);
    expect(n.blocks.map((b) => b.text)).toEqual([
      'Inline text',
      'Next line',
      'bad date DEADLINE: <2026-02-30 Mon>',
      'props',
      'not a task',
    ]);
  });

  it('keeps child tasks attached to their parents', () => {
    const n = parseNote('n.md', '- [ ] parent\n\t- [x] child\n');
    expect(n.blocks.map((b) => [b.task?.marker, b.parent])).toEqual([
      ['TODO', null],
      ['DONE', 0],
    ]);
  });
});

describe('tags, aliases and cards', () => {
  it('merges front matter tags with inline and block property tags', () => {
    const n = parseNote(
      'n.md',
      '---\ntags: Beta, alpha gamma\n---\n#Zeta and #alpha\n\n- block\n  tags:: [[Delta]], #eps\n',
    );
    expect(n.tags).toEqual(['alpha', 'beta', 'delta', 'eps', 'gamma', 'zeta']);
    expect(n.blocks[1]!.tags).toEqual(['eps', 'delta']); // inline tags first, then tags:: values
    expect(n.blocks[0]!.tags).toEqual(['zeta', 'alpha']);
  });

  it('reads tag: and tags lists with # prefixes', () => {
    expect(parseNote('n.md', '---\ntag: "#One"\n---\n').tags).toEqual(['one']);
    expect(parseNote('n.md', '---\ntags:\n  - "#a/b"\n  - c\n---\n').tags).toEqual(['a/b', 'c']);
    expect(parseNote('n.md', '---\ntags: 2026\n---\n').tags).toEqual(['2026']);
  });

  it('reads aliases from front matter and from the first block only', () => {
    expect(parseNote('n.md', '---\naliases: [A, "[[B]]"]\nalias: C, D\n---\n').aliases).toEqual([
      'A',
      'B',
      'C',
      'D',
    ]);
    expect(parseNote('n.md', 'alias:: X, [[Y]]\n\n- alias:: not page level\n').aliases).toEqual([
      'X',
      'Y',
    ]);
    expect(parseNote('n.md', '---\naliases: [A]\n---\nalias:: A, B\n').aliases).toEqual(['A', 'B']);
  });

  it('ignores aliases and tags that are not strings or numbers', () => {
    const n = parseNote('n.md', '---\naliases: true\ntags: null\n---\n');
    expect(n.aliases).toEqual([]);
    expect(n.tags).toEqual([]);
  });

  it('builds card fronts without the #card tag', () => {
    const n = parseNote('n.md', '- What is #card the #Card capital? #cardinal\n- plain\n');
    expect(n.blocks[0]!.card).toEqual({ front: 'What is the capital? #cardinal' });
    expect(n.blocks[0]!.tags).toEqual(['card', 'cardinal']);
    expect(n.blocks[1]!.card).toBeNull();
  });

  it('handles Unicode tags and emoji in text', () => {
    const n = parseNote('Città.md', '# Città 🚀\n\nPerché #città #東京 #🚀rocket\n');
    expect(n.tags).toEqual(['città', '東京', '🚀rocket'].sort());
    expect(n.headings[0]!.slug).toBe('città-');
  });
});

describe('malformed input', () => {
  it('indexes a note with a malformed front matter and reports a warning', () => {
    const n = parseNote('n.md', '---\ntitle: ok\n: broken\nlist: [a\n---\n# Body\n[[Link]]\n');
    expect(n.warnings.map((w) => [w.code, w.line])).toEqual([
      ['frontmatter-malformed', 2],
      ['frontmatter-malformed', 3],
    ]);
    expect(n.frontmatter.map((p) => p.key)).toEqual(['title', 'list']);
    expect(n.headings.map((h) => h.text)).toEqual(['Body']);
    expect(n.links.map((l) => l.target)).toEqual(['Link']);
  });

  it('indexes a note with an unclosed front matter as body text', () => {
    const n = parseNote('n.md', '---\ntitle: x\n[[Link]] #tag\n');
    expect(n.warnings.map((w) => w.code)).toEqual(['frontmatter-unclosed']);
    expect(n.frontmatter).toEqual([]);
    expect(n.links.map((l) => l.target)).toEqual(['Link']);
    expect(n.tags).toEqual(['tag']);
  });

  it('never throws on pathological input and stays linear', () => {
    const big =
      '[['.repeat(20000) +
      '(('.repeat(20000) +
      '`'.repeat(5000) +
      '#'.repeat(20000) +
      '['.repeat(20000) +
      '](' +
      '('.repeat(20000);
    const start = performance.now();
    const n = parseNote(
      'n.md',
      big + '\n' + '- '.repeat(5000) + '\n' + '\t'.repeat(10000) + '- x\n',
    );
    expect(performance.now() - start).toBeLessThan(1000);
    expect(n.links).toEqual([]);
  });
});
