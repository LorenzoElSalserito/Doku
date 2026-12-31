import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { drawFormulas, readFormulas } from './formulas.js';

/** Formulas in tableWidths.lua, with the real pandoc when it is installed. */
const FILTER = fileURLToPath(new URL('./tableWidths.lua', import.meta.url));
const hasPandoc = spawnSync('pandoc', ['--version']).status === 0;
const folder = mkdtempSync(join(tmpdir(), 'doku-formulas-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

function convert(markdown: string, to: 'html5' | 'latex', env: NodeJS.ProcessEnv = {}, more: string[] = []): string {
  return execFileSync('pandoc', ['--from=gfm-raw_html', `--to=${to}`, '--wrap=none', `--lua-filter=${FILTER}`, ...more], {
    input: markdown,
    encoding: 'utf-8',
    env: { ...process.env, ...env },
  });
}

/** The file with the formulas LaTeX may draw. */
function listed(...sources: string[]): string {
  const file = join(folder, 'formulas');
  writeFileSync(file, sources.join('\x1e'));
  return file;
}

describe.skipIf(!hasPandoc)('formulas in the PDF filter', () => {
  it('leaves the TeX source of every formula for KaTeX, wherever it is', () => {
    const html = convert(
      '# Potenza $P$\n\nSe $a < b$ allora:\n\n$$\n\\frac{L}{t}\n$$\n\n| Formula |\n| --- |\n| $x_1 + x_2$ |\n\n> $\\sqrt{2}$\n',
      'html5',
    );
    expect(readFormulas(html).sources).toEqual(['$P$', '$a < b$', '$$\\frac{L}{t}$$', '$x_1 + x_2$', '$\\sqrt{2}$']);
    expect(html).toContain('<span class="doku-math" data-display="1">\\frac{L}{t}</span>');
    const drawn = drawFormulas(html, 'html');
    expect(drawn.match(/class="katex"/g)).toHaveLength(5);
    expect(drawn).not.toContain('doku-math"');
  });

  it('does not turn prices into formulas', () => {
    expect(readFormulas(convert('Costa $5 oppure $10.\n', 'html5')).sources).toEqual([]);
  });

  it('sizes a table column on what the formula reads like, not on its source', () => {
    const widths = (markdown: string) =>
      [...convert(markdown, 'html5').matchAll(/<col style="width: (\d+)%"/g)].map((match) => Number(match[1]));
    const words = 'Una descrizione lunga abbastanza da andare a capo nella sua colonna, con altre parole in coda.';
    const plain = widths(`| A | B |\n| --- | --- |\n| P = Lt | ${words} |\n`);
    const formula = widths(`| A | B |\n| --- | --- |\n| $\\mathrm{P} = \\mathbf{L}{t}$ | ${words} |\n`);
    expect(formula).toEqual(plain);
  });

  it('writes a display environment without wrapping it in another one', () => {
    const align = '\\begin{align}\na &= b \\\\\nc &= d\n\\end{align}';
    const latex = convert(`$$\n${align}\n$$\n\n$$\nx^2\n$$\n`, 'latex', { DOKU_LATEX_FORMULAS: listed(`$$${align}$$`, '$$x^2$$') });
    expect(latex).toContain('\\begin{align}');
    expect(latex).not.toMatch(/\\\[\s*\\begin\{align\}/);
    expect(latex).toMatch(/\\\[\s*x\^2\s*\\\]/);
  });

  it('gives LaTeX the formulas of its list only, the others as written', () => {
    const latex = convert('Acqua $\\ce{H2O}$ e $x$.\n', 'latex', { DOKU_LATEX_FORMULAS: listed('$x$', '$y$') });
    expect(latex).toContain('\\texttt{\\$\\textbackslash');
    expect(latex).toContain('\\(x\\)');
    expect(latex).not.toContain('\\(\\ce');
    expect(convert('$x$\n\n![$y$](missing.png)\n', 'latex')).not.toMatch(/\\\(|\\\[/);
  });

  it('reads the front matter with the same rule', () => {
    const note = '---\ntitle: Area $x^2$\nauthor: "$x$ and $y$"\n---\n\nText\n';
    const latex = convert(note, 'latex', { DOKU_LATEX_FORMULAS: listed('$x$') }, ['--standalone']);
    expect(latex).toContain('\\author{\\(x\\) and \\texttt{\\$y\\$}}');
    const page = convert(note, 'html5', {}, ['--standalone']);
    expect(page).toContain('<p class="author"><span class="doku-math" data-display="0">x</span>');
    expect(page).toContain('<title>Area x^2</title>');
  });

  it('leaves no blank line in a formula, where LaTeX would stop', () => {
    const block = '```math\na = b\n\n \nc = d\n```\n';
    const drawn = convert(block, 'latex', { DOKU_LATEX_FORMULAS: listed('$$a = b\n\n \nc = d$$') });
    expect(drawn).toContain('\\[a = b\nc = d\\]');
    expect(convert(block, 'latex').trim()).not.toMatch(/\n\s*\n/);
  });

  it('writes the empty set, which LaTeX has under another name', () => {
    const source = 'A \\cap B = \\empty';
    expect(convert(`$${source}$ e $\\emptyset$\n`, 'latex', { DOKU_LATEX_FORMULAS: listed(`$${source}$`, '$\\emptyset$') })).toContain(
      '\\(A \\cap B = \\emptyset\\) e \\(\\emptyset\\)',
    );
  });
});
