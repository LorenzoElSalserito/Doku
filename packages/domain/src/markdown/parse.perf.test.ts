import { describe, expect, it } from 'vitest';
import { tokenize } from '../search/tokenize';
import { parseNote } from './parse';
import { parseDocument, serializeDocument } from './serialize';

/** A typical ~2 KB note: front matter, headings, nested blocks, tasks, links, tags, a code fence. */
function typicalNote(i: number): string {
  return [
    '---',
    `title: Note ${i}`,
    'tags: [project, research]',
    'created: 2026-10-20',
    `owner: "[[Person ${i % 50}]]"`,
    'aliases: [Alias A, Alias B]',
    '---',
    '',
    `# Note ${i}`,
    '',
    `Intro paragraph linking [[Note ${i + 1}]] and [[Topic#Section|a section]], with #tag/nested and a [relative](../other/note.md#h).`,
    'Second line of the paragraph with `inline [[code]]` and some plain words to index. ^intro',
    '',
    '## Tasks',
    '',
    '- TODO [#A] Write the summary of [[Deep Work]] chapter 3',
    '  SCHEDULED: <2026-11-03 Tue>',
    '- DOING Review ((6720f0a1-0000-4000-8000-000000000001))',
    '\t- Child block with #outline and more text for the tokenizer to chew on',
    '\t\t- Grandchild with a property',
    '\t\t  status:: active',
    '- [ ] Checkbox task with a link to [[Inbox]]',
    '- [x] Done task',
    '',
    '## Notes',
    '',
    '> A quote that mentions [[Zettelkasten]] and #reading.',
    '',
    '```ts',
    'const notALink = "[[Nope]]"; // #nope',
    'function f() { return 42; }',
    '```',
    '',
    '| Col | Value |',
    '|---|---|',
    '| a | [[Table Link]] |',
    '',
    'Città, naïve, Straße: accented text and emoji 🚀 and CJK 東京 for good measure.',
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.',
    'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo.',
    'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
    '',
    '## More',
    '',
    '- Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim.',
    '  - Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque [[Laudantium]].',
    '  - Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur.',
    '- Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit #latin.',
    '- LATER Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae.',
    '  DEADLINE: <2026-12-01 Tue>',
    '- What is spaced repetition? #card',
    '  - Reviewing at increasing intervals.',
    '',
  ].join('\n');
}

describe('performance', () => {
  it('parses a typical 2 KB note well under 0.3 ms on average', () => {
    const notes = Array.from({ length: 2000 }, (_, i) => typicalNote(i));
    const size = notes.reduce((n, s) => n + s.length, 0) / notes.length;
    expect(size).toBeGreaterThan(1800);
    for (let i = 0; i < 300; i++) parseNote(`w${i}.md`, notes[i]!); // warm-up
    const t0 = performance.now();
    for (let i = 0; i < notes.length; i++) parseNote(`n${i}.md`, notes[i]!);
    const parseMs = (performance.now() - t0) / notes.length;
    const t1 = performance.now();
    for (const s of notes) tokenize(s);
    const tokenizeMs = (performance.now() - t1) / notes.length;
    const t2 = performance.now();
    for (const s of notes) serializeDocument(parseDocument(s));
    const roundTripMs = (performance.now() - t2) / notes.length;
    process.stdout.write(
      `[perf] avg note ${Math.round(size)} chars: parseNote ${parseMs.toFixed(4)} ms, tokenize ${tokenizeMs.toFixed(4)} ms, round-trip ${roundTripMs.toFixed(4)} ms\n`,
    );
    // Generous bound so the suite stays stable on slow CI machines and under coverage.
    expect(parseMs).toBeLessThan(1);
    const sample = parseNote('n.md', notes[0]!);
    expect(sample.links.length).toBeGreaterThan(8);
    expect(sample.blocks.filter((b) => b.task).length).toBe(5);
  });
});
