import { describe, expect, it } from 'vitest';
import { joinFormulaLines } from './pandocInput.js';

describe('joinFormulaLines', () => {
  it.each([
    ['blank lines', 'Text\n\n$$\na\n\n \nb\n$$\n\nEnd\n', 'Text\n\n$$ a b $$\n\nEnd\n'],
    ['lines that look like a list, a quote or a heading', '$$\nf(x) = a\n+ b\n- c\n> d\n=\n$$', '$$ f(x) = a + b - c > d = $$'],
    ['comments', '$$ % one\na \\% b % two\n\\\\% three\nc % four\n$$', '$$ a \\% b \\\\ c $$'],
    ['an escaped dollar', '$$\n5\\$\n+ x\n$$', '$$ 5\\$ + x $$'],
    ['a quote', '> $$\n> a\n>\n> > b\n> $$\n', '> $$ a > b $$\n'],
    ['a list item', '- $$a\n\n  + b$$\n', '- $$ a + b $$\n'],
    ['a footnote', 'x[^1]\n\n[^1]: Text\n\n    $$\n    a\n    + b\n    $$\n', 'x[^1]\n\n[^1]: Text\n\n    $$ a + b $$\n'],
    ['a block after a footnote', 'x[^1]\n\n[^1]: $$\n    a\n    $$\n\n$$\nb\n$$\n', 'x[^1]\n\n[^1]: $$ a $$\n\n$$ b $$\n'],
    ['the text after the front matter', '---\nprice: $$\n---\n$$\na\n+ b\n$$\n', '---\nprice: $$\n---\n$$ a + b $$\n'],
    ['Windows line endings', 'Text\r\n\r\n$$\r\na\r\n+ b\r\n$$\r\n', 'Text\n\n$$ a + b $$\n'],
    ['an address', '$$\n\\href{a%20b}{x}\n+ b\n$$', '$$ \\href{a%20b}{x} + b $$'],
    ['a comment after an address', '$$\n\\href{a%20b}{x} % c\n+ b\n$$', '$$ \\href{a%20b}{x} + b $$'],
    ['a table right below', '$$\na\n$$\n| b |\n| - |\n', '$$ a $$\n\n| b |\n| - |\n'],
    ['a line right below, in a quote', '> $$a$$\n> ---\n', '> $$a$$\n>\n> ---\n'],
    ['text right below, outside the quote', '> $$a$$\nb\n', '> $$a$$\n\nb\n'],
    ['a formula right below, outside the quote', '> $$a$$\n$$b$$\n', '> $$a$$\n\n$$b$$\n'],
    ['a formula right below, outside the list', '- $$\n  a\n  $$\n$$\nb\n+ c\n$$\n', '- $$ a $$\n\n$$ b + c $$\n'],
    ['the address of a link right below', '[b]\n\n$$a$$\n[b]: https://c.d\n', '[b]\n\n$$a$$\n\n[b]: https://c.d\n'],
    ['the chapters of a book apart', '# A {#doku-note-1}\n\n$$ = fair\n\n# B {#doku-note-2}\n\n$$\nb\n+ c\n$$\n', '# A {#doku-note-1}\n\n$$ = fair\n\n# B {#doku-note-2}\n\n$$ b + c $$\n'],
    ['a line of a list item', '1. Text\n\n   $$\n   a\n   - b\n   $$\n', '1. Text\n\n   $$ a - b $$\n'],
    ['a line indented by hand', '  $$\na\n+ b\n$$\n', '  $$ a + b $$\n'],
    ['what follows a block of code', '```\ncode\n```\n$$\na\n\nb\n$$', '```\ncode\n```\n$$ a b $$'],
    ['what follows code in a line', '```npm i```\n\n$$\na\n\nb\n$$', '```npm i```\n\n$$ a b $$'],
  ])('puts a formula on one line: %s', (_name, note, joined) => {
    expect(joinFormulaLines(note)).toBe(joined);
  });

  it.each([
    'No formula\n\nhere\n',
    '$$x$$\n\n$$y$$\n',
    '- a\n  $$x$$\n  - b\n- c\n\n$$y$$\nwhere y is d\n',
    '```\n$$\n\na\n$$\n```\n',
    '~~~~ tex\n```\n$$\n\na\n$$\n~~~\n~~~~\n',
    'Code:\n\n    $$\n\n    a\n    $$\n',
    '$$\n\nnever closed\n',
    '$$\n\n$$\n',
    '$$\n% only a comment\n$$\n',
    'It costs $$\n\nand $$ more\n',
    '$$\na\n\n$$ and words\n',
    '- $ cheap\n- $$ fair\n- $$$ dear\n\nPlain text of the note.\n\nThe place on the corner: $$\n',
    '> $$ fair\n\nPlain text of the note.\n\nThe place on the corner: $$\n',
  ])('leaves %j as it is', (note) => {
    expect(joinFormulaLines(note)).toBe(note);
  });
});
