import MarkdownIt from 'markdown-it';
import { describe, expect, it } from 'vitest';
import { markdownItMath } from './markdownItMath.js';

const md = new MarkdownIt({ html: false }).use(markdownItMath);

function math(source: string): Array<{ type: string; content: string; display?: boolean }> {
  return md
    .parse(source, {})
    .flatMap((token) => [token, ...(token.children ?? [])])
    .filter((token) => token.type.startsWith('doku_math'))
    .map((token) => ({
      type: token.type.replace('doku_math_', ''),
      content: token.content,
      ...(token.meta ? { display: (token.meta as { display: boolean }).display } : {}),
    }));
}

describe('markdownItMath', () => {
  it('reads a formula in a line, backslashes and underscores included', () => {
    expect(math('Il valore $x_1 * y_1 \\lvert a \\rvert$ è *finito*.')).toEqual([
      { type: 'inline', content: 'x_1 * y_1 \\lvert a \\rvert', display: false },
    ]);
  });

  it('leaves prices and escaped dollars as text', () => {
    expect(math('Costa $5 oggi e $6 domani, oppure \\$a\\$ e $ b $.')).toEqual([]);
  });

  it('does not read formulas inside code', () => {
    expect(math('Usa `$HOME` e `$x$`.\n\n```sh\n$$\necho $PATH\n$$\n```')).toEqual([]);
  });

  it('reads a block over several lines, blank ones included, and one on a single line', () => {
    expect(math('Prima:\n$$\n\\begin{aligned}\na &= b \\\\\n\nc &= d\n\\end{aligned}\n$$\nDopo.\n\n$$E = mc^2$$')).toEqual([
      { type: 'block', content: '\\begin{aligned}\na &= b \\\\\n\nc &= d\n\\end{aligned}' },
      { type: 'block', content: 'E = mc^2' },
    ]);
  });

  it('reads blocks inside quotes and list items', () => {
    expect(math('> $$\n> a^2\n> $$\n\n- voce\n\n  $$\n  b^2\n  $$')).toEqual([
      { type: 'block', content: 'a^2' },
      { type: 'block', content: 'b^2' },
    ]);
  });

  it('keeps an unclosed block as text and the rest of the note readable', () => {
    const html = md.render('$$\na + b\n\n## Titolo');
    expect(html).toContain('<h2>Titolo</h2>');
    expect(html).toContain('$$');
  });

  it('reads formulas in table cells', () => {
    expect(math('| a | b |\n| - | - |\n| $x^2$ | $\\frac{1}{2}$ |').map((found) => found.content)).toEqual(['x^2', '\\frac{1}{2}']);
  });
});
