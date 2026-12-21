import { describe, expect, it } from 'vitest';
import { diffSequences, diffTexts, wordTokens } from './diff';

const apply = (a: string[], b: string[], ops: string[]) => {
  const out: string[] = [];
  let i = 0;
  let j = 0;
  for (const op of ops) {
    if (op === 'equal') {
      expect(a[i]).toBe(b[j]);
      out.push(a[i]!);
      i += 1;
      j += 1;
    } else if (op === 'delete') i += 1;
    else out.push(b[j++]!);
  }
  return out;
};

describe('history diff', () => {
  it('finds a shortest edit script that rebuilds the new sequence', () => {
    const a = 'ABCABBA'.split('');
    const b = 'CBABAC'.split('');
    const ops = diffSequences(a, b)!;
    expect(apply(a, b, ops)).toEqual(b);
    expect(ops.filter((op) => op !== 'equal')).toHaveLength(5);
    for (let round = 0; round < 50; round += 1) {
      const x = Array.from({ length: (round * 7) % 13 }, (_, i) => 'abc'[(i * round) % 3]!);
      const y = Array.from({ length: (round * 5) % 11 }, (_, i) => 'abc'[(i + round) % 3]!);
      expect(apply(x, y, diffSequences(x, y)!)).toEqual(y);
    }
  });

  it('gives up past the budget', () => {
    expect(diffSequences(['a', 'b', 'c'], ['x', 'y', 'z'], 2)).toBeNull();
  });

  it('marks the changed words of a changed line, and lone lines on their side', () => {
    const diff = diffTexts('# Title\nThe quick brown fox\nGone line\nSame', '# Title\nThe slow brown fox\nSame\nNew line');
    expect(diff.removed).toBe(2);
    expect(diff.added).toBe(2);
    const changed = diff.rows.find((row) => row.kind === 'changed')!;
    expect(changed.left).toEqual([
      { text: 'The ', changed: false },
      { text: 'quick', changed: true },
      { text: ' brown fox', changed: false },
    ]);
    expect(changed.right!.find((part) => part.changed)!.text).toBe('slow');
    expect(diff.rows.map((row) => row.kind)).toEqual(['same', 'changed', 'removed', 'same', 'added']);
    expect(diff.rows.at(-1)).toMatchObject({ leftLine: null, rightLine: 4 });
  });

  it('keeps accented, combined and emoji characters whole', () => {
    expect(wordTokens('perché café 👩‍💻 日本語')).toContain('perché');
    const diff = diffTexts('Caffè e̊ 👩‍💻 fine', 'Caffè é 👩‍💻 fine');
    const left = diff.rows[0]!.left!;
    expect(left.filter((part) => part.changed).map((part) => part.text).join('')).toBe('e̊');
    expect(left.map((part) => part.text).join('')).toBe('Caffè e̊ 👩‍💻 fine');
  });

  it('treats CRLF and LF the same', () => {
    expect(diffTexts('a\r\nb\r\n', 'a\nb\n')).toMatchObject({ removed: 0, added: 0 });
  });

  it('gives up past the work a long stretch with many edits would take', () => {
    const a = Array.from({ length: 40_000 }, (_, i) => `line ${i}`);
    const b = a.map((line, i) => (i % 80 === 0 ? `${line} changed` : line));
    expect(diffSequences(a, b, 1500)).not.toBeNull();
    expect(diffSequences(a, b, 1500, 20_000_000)).toBeNull();
    const started = Date.now();
    const shown = diffTexts(a.join('\n'), b.join('\n'));
    expect(shown.removed).toBe(40_000);
    expect(Date.now() - started).toBeLessThan(3000);
    // A few edits in a long note are still compared.
    const few = a.map((line, i) => (i === 20_000 ? 'edited' : line));
    expect(diffTexts(a.join('\n'), few.join('\n')).removed).toBe(1);
  });

  it('stays quick on long lines and large, unrelated notes', () => {
    const long = Array.from({ length: 30_000 }, (_, i) => `w${i}`).join(' ');
    const started = Date.now();
    const lineDiff = diffTexts(long, long.replace('w15000', 'changed'));
    expect(lineDiff.rows[0]!.left!.filter((part) => part.changed).map((part) => part.text)).toEqual(['w15000']);
    const a = Array.from({ length: 6000 }, (_, i) => `old ${i}`).join('\n');
    const b = Array.from({ length: 6000 }, (_, i) => `new ${i}`).join('\n');
    const whole = diffTexts(a, b);
    expect(whole.removed).toBe(6000);
    expect(whole.added).toBe(6000);
    // Rewritten rather than edited: whole lines, no word-by-word pass.
    expect(whole.rows[0]).toMatchObject({ kind: 'changed', left: [{ text: 'old 0', changed: true }], right: [{ text: 'new 0', changed: true }] });
    expect(Date.now() - started).toBeLessThan(3000);
  });
});
