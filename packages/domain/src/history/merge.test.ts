import { describe, expect, it } from 'vitest';
import { mergeTexts } from './merge.js';

const BASE = '# Plan\n\nFirst line\nSecond line\nThird line\n';

describe('mergeTexts', () => {
  it('takes the side that changed when the other did not', () => {
    expect(mergeTexts(BASE, `${BASE}mine\n`, BASE)).toBe(`${BASE}mine\n`);
    expect(mergeTexts(BASE, BASE, `${BASE}theirs\n`)).toBe(`${BASE}theirs\n`);
    expect(mergeTexts(BASE, 'same\n', 'same\n')).toBe('same\n');
  });

  it('joins edits of different lines', () => {
    const mine = BASE.replace('First line', 'First line, typed');
    const theirs = `---\ntags: [work]\n---\n${BASE}Added by an assistant\n`;
    expect(mergeTexts(BASE, mine, theirs)).toBe(
      '---\ntags: [work]\n---\n# Plan\n\nFirst line, typed\nSecond line\nThird line\nAdded by an assistant\n',
    );
  });

  it('keeps both when text is typed at the end while something else is added there', () => {
    expect(mergeTexts(BASE, `${BASE}typed`, `${BASE}added\n`)).toBe(`${BASE}added\ntyped`);
    expect(mergeTexts(BASE, `${BASE}typed\n`, `${BASE}added\n`)).toBe(`${BASE}typed\nadded\n`);
  });

  it('joins edits of neighbouring lines', () => {
    expect(mergeTexts(BASE, BASE.replace('Second', '2nd'), BASE.replace('Third', '3rd'))).toBe('# Plan\n\nFirst line\n2nd line\n3rd line\n');
  });

  it('counts an edit both made once', () => {
    const both = BASE.replace('Second line', 'Second line ^a1b2');
    expect(mergeTexts(BASE, `${both}typed\n`, both)).toBe(`${both}typed\n`);
  });

  it('gives up when both changed the same line, or one wrote inside what the other removed', () => {
    expect(mergeTexts(BASE, BASE.replace('Second', 'My'), BASE.replace('Second', 'Their'))).toBeNull();
    expect(mergeTexts(BASE, BASE.replace('First line\nSecond line\n', ''), BASE.replace('First line\n', 'First line\nnew\n'))).toBeNull();
  });

  it('keeps Windows line ends', () => {
    const base = BASE.replace(/\n/g, '\r\n');
    expect(mergeTexts(base, base.replace('First', '1st'), `${base}added\r\n`)).toBe(`${base.replace('First', '1st')}added\r\n`);
  });

  it('gives up when both wrote in the same place, except at the end', () => {
    expect(mergeTexts(BASE, `---\ntags: [a]\n---\n${BASE}`, `---\ntags: [b]\n---\n${BASE}`)).toBeNull();
  });

  it('never loses a line either side added, whatever the places', () => {
    const lines = BASE.split('\n');
    for (let mineAt = 0; mineAt <= lines.length; mineAt += 1) {
      for (let theirsAt = 0; theirsAt <= lines.length; theirsAt += 1) {
        const insert = (at: number, text: string) => [...lines.slice(0, at), text, ...lines.slice(at)].join('\n');
        const text = mergeTexts(BASE, insert(mineAt, 'MINE'), insert(theirsAt, 'THEIRS'));
        if (mineAt === theirsAt && mineAt < lines.length - 1) {
          expect(text).toBeNull();
          continue;
        }
        const merged = text!.split('\n');
        expect(merged).toContain('MINE');
        expect(merged).toContain('THEIRS');
        expect(merged.filter((line) => line !== 'MINE' && line !== 'THEIRS')).toEqual(lines);
      }
    }
  });
});
