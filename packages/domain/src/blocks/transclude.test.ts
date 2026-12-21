import { describe, expect, it } from 'vitest';
import {
  blockRefText,
  expandTransclusions,
  extractTransclusion,
  matchEmbedLine,
  type TransclusionRef,
  type TransclusionSource,
} from './transclude';

const join = (...lines: string[]) => lines.join('\n');
const LABELS = { from: 'From {{title}}', loop: 'Embed loop stopped', missing: 'Embedded note not found' };

const NOTE = join(
  '---',
  'title: Source',
  '---',
  '# Intro',
  '',
  'Opening text.',
  '',
  '## Details',
  '',
  '- Goal ^goal1',
  '  id:: ignored',
  '  - sub point',
  '- Other',
  '',
  '# Next',
  'After.',
);

describe('extract', () => {
  it('takes a block with its children, without id lines or the ^id', () => {
    expect(extractTransclusion(NOTE, { blockId: 'goal1' })).toBe(join('- Goal', '  - sub point'));
  });

  it('takes a heading section up to the next heading of the same level', () => {
    expect(extractTransclusion(NOTE, { heading: 'Intro' })).toBe(
      join('# Intro', '', 'Opening text.', '', '## Details', '', '- Goal ^goal1', '  id:: ignored', '  - sub point', '- Other'),
    );
    expect(extractTransclusion(NOTE, { heading: 'details' })).toContain('## Details');
    expect(extractTransclusion(NOTE, { heading: 'Missing' })).toBeNull();
  });

  it('takes the whole body without front matter', () => {
    expect(extractTransclusion(NOTE, {})!.startsWith('# Intro')).toBe(true);
    expect(extractTransclusion(NOTE, { blockId: 'nope' })).toBeNull();
  });

  it('dedents a nested block', () => {
    expect(extractTransclusion(join('- a', '  - b ^bb', '    - c'), { blockId: 'bb' })).toBe(join('- b', '  - c'));
  });
});

describe('embed lines', () => {
  it('reads every embed syntax', () => {
    const cases: Array<[string, TransclusionRef]> = [
      ['{{embed ((abc))}}', { kind: 'block', id: 'abc' }],
      ['- {{embed [[Note]]}}', { kind: 'note', target: 'Note', heading: null, blockId: null }],
      ['![[Note]]', { kind: 'note', target: 'Note', heading: null, blockId: null }],
      ['  - ![[Folder/Note#Head]]', { kind: 'note', target: 'Folder/Note', heading: 'Head', blockId: null }],
      ['![[Note#^b1]]', { kind: 'note', target: 'Note', heading: null, blockId: 'b1' }],
    ];
    for (const [line, ref] of cases) expect(matchEmbedLine(line)?.ref).toEqual(ref);
    expect(matchEmbedLine('  - ![[Note]]')?.prefix).toBe('  - ');
    expect(matchEmbedLine('text ![[Note]]')).toBeNull();
    expect(matchEmbedLine('![[]]')).toBeNull();
  });
});

function resolver(sources: Record<string, TransclusionSource>) {
  const calls: string[] = [];
  const resolve = async (ref: TransclusionRef) => {
    const key = ref.kind === 'block' ? `((${ref.id}))` : `${ref.target}${ref.heading ? `#${ref.heading}` : ''}${ref.blockId ? `#^${ref.blockId}` : ''}`;
    calls.push(key);
    return sources[key] ?? null;
  };
  return { resolve, calls };
}

describe('export expansion', () => {
  it('expands an embed as a quote headed by its note, inside a list item too', async () => {
    const { resolve } = resolver({ Note: { path: 'Note.md', title: 'Note', markdown: join('Line one', '', '- item') } });
    expect(await expandTransclusions(join('Before', '- ![[Note]]', 'After'), resolve, LABELS)).toBe(
      join('Before', '- > **From Note**', '  >', '  > Line one', '  >', '  > - item', 'After'),
    );
  });

  it('replaces block references with their text and a footnote', async () => {
    const { resolve, calls } = resolver({
      '((g1))': { path: 'A.md', title: 'A', markdown: '- TODO Ship it' },
      'B#^g2': { path: 'B.md', title: 'B_x', markdown: 'Plain *text*' },
    });
    const out = await expandTransclusions('See ((g1)), [[B#^g2]] and ((g1)) but `((g1))` and ((none)).', resolve, LABELS);
    expect(out).toBe(
      join(
        'See Ship it[^doku-ref-1], Plain *text*[^doku-ref-2] and Ship it[^doku-ref-3] but `((g1))` and ((none)).',
        '',
        '[^doku-ref-1]: From A',
        '[^doku-ref-2]: From B\\_x',
        '[^doku-ref-3]: From A',
        '',
      ),
    );
    expect(calls.filter((c) => c === '((g1))')).toHaveLength(1);
  });

  it('expands nested embeds and stops loops', async () => {
    const { resolve } = resolver({
      A: { path: 'A.md', title: 'A', markdown: join('In A', '![[B]]') },
      B: { path: 'B.md', title: 'B', markdown: join('In B', '![[A]]') },
    });
    const out = await expandTransclusions('![[A]]', resolve, LABELS);
    expect(out).toBe(
      join('> **From A**', '>', '> In A', '> > **From B**', '> >', '> > In B', '> > > *Embed loop stopped*'),
    );
  });

  it('marks a missing embed and leaves code untouched', async () => {
    const { resolve } = resolver({});
    expect(await expandTransclusions(join('```', '![[X]]', '((a))', '```', '![[X]]'), resolve, LABELS)).toBe(
      join('```', '![[X]]', '((a))', '```', '> *Embedded note not found*'),
    );
  });

  it('returns the note unchanged when it has no references', async () => {
    const { resolve, calls } = resolver({});
    expect(await expandTransclusions('# Plain\n\ntext', resolve, LABELS)).toBe('# Plain\n\ntext');
    expect(calls).toEqual([]);
  });
});

describe('block reference text', () => {
  it('keeps the first line without marker, task keyword or id', () => {
    expect(blockRefText('- TODO Call Acme ^call1\n  - detail')).toBe('Call Acme');
    expect(blockRefText('3. Third point')).toBe('Third point');
    expect(blockRefText('Plain paragraph ^p1')).toBe('Plain paragraph');
    expect(blockRefText('')).toBe('');
  });
});

describe('export expansion of the note itself', () => {
  it('treats an embed of the whole note being printed as a loop', async () => {
    const self: TransclusionSource = { path: 'Self.md', title: 'Self', markdown: 'Body\n\n![[Self]]' };
    const resolve = async (ref: TransclusionRef) => (ref.kind === 'note' ? self : null);
    expect(await expandTransclusions('Body\n\n![[Self]]', resolve, LABELS, 'Self.md')).toBe(
      'Body\n\n> *Embed loop stopped*',
    );
  });
});
