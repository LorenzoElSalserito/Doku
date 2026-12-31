import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { drawFormulas, readFormulas, undrawableFormulas } from './formulas.js';
import { buildWeasyPaletteCss } from './pdfTypography.js';

const placeholder = (source: string, display = false) =>
  `<span class="doku-math" data-display="${display ? 1 : 0}">${source}</span>`;

describe('drawFormulas', () => {
  it('draws a formula with KaTeX for the PDF and with MathML for the website', () => {
    const page = `<p>Lavoro ${placeholder('\\frac{L}{t}')}.</p>`;

    const pdf = drawFormulas(page, 'html');
    expect(pdf).toContain('class="katex"');
    expect(pdf).not.toContain('doku-math"');
    expect(pdf).toMatch(/^<p>Lavoro .*\.<\/p>$/s);

    const site = drawFormulas(page, 'mathml');
    expect(site).toContain('<mfrac>');
    expect(site).not.toContain('katex-html');
  });

  it('marks a formula on its own line as a display one', () => {
    expect(drawFormulas(placeholder('x^2', true), 'html')).toContain('katex-display');
    expect(drawFormulas(placeholder('x^2', true), 'mathml')).toContain('display="block"');
  });

  it('reads the source back from HTML and shows one KaTeX cannot read as written', () => {
    expect(drawFormulas(placeholder('a &lt; b \\&amp; c'), 'mathml')).toContain('<mo>&lt;</mo>');
    expect(drawFormulas(placeholder('\\frac{a &lt; b'), 'html')).toBe(
      '<code class="doku-math-source">$\\frac{a &lt; b$</code>',
    );
    expect(drawFormulas(placeholder('\\nonesiste{x}', true), 'html')).toBe(
      '<code class="doku-math-source">$$\\nonesiste{x}$$</code>',
    );
  });

  it('leaves a page without formulas untouched and never runs what a formula asks for', () => {
    expect(drawFormulas('<p>Costa $5.</p>', 'html')).toBe('<p>Costa $5.</p>');
    expect(drawFormulas(placeholder('\\href{javascript:alert(1)}{x}'), 'html')).not.toContain('href="javascript');
  });
});

describe('undrawableFormulas', () => {
  const sources = ['\\frac{a}{b}', '\\ce{H2O} + 1', 'x + \\ce{CO2}', '\\cest{x}'];

  it('finds the formulas that use the command LaTeX stopped at', () => {
    const error = 'Error producing PDF.\n! Undefined control sequence.\nl.58 Testo \\(\\frac{a}{b}\\) e \\(\\ce\n\n';
    expect(undrawableFormulas(sources, error)).toEqual(['\\ce{H2O} + 1', 'x + \\ce{CO2}']);
  });

  it('blames no formula for an error elsewhere', () => {
    expect(undrawableFormulas(['z^2'], '! LaTeX Error: File `x.png\' not found.\nl.12 ...\\includegraphics{x.png}\n')).toEqual([]);
  });
});

describe('readFormulas', () => {
  it('lists each source once', () => {
    const { sources } = readFormulas(`${placeholder('x')} ${placeholder('a &amp; b', true)} ${placeholder('x')}`);
    expect(sources).toEqual(['$x$', '$$a & b$$']);
  });

  it('finds what the preview cannot draw, and what names files or addresses', () => {
    const drawn = [
      '\\text{25 \\textdegree C, Stra\\ss e}',
      '\\begin{matrix} a \\cr b \\end{matrix}',
      '5\\% % half',
      '\\ket{x}', '\\sout{x}', '\\left( \\Gamma \\right)', '\\sum\\limits_0^1 x', '\\begin{matrix} a \\\\ \\hline b \\end{matrix}'];
    const written = [
      '\\ce{H2O}',
      '\\text{\\input{/etc/hostname}}',
      '\\includegraphics{/home/person/photo.png}',
      '\\href{file:///etc/passwd}{x}',
      // Never ends.
      '\\def\\a{\\a}\\a',
      // Another meaning for a name, and spellings LaTeX reads in its own way.
      '\\def\\half{\\frac12}\\half',
      '\\frac{\\let\\input\\text}{x}',
      '\\text{\\@firstoftwo{x}{\\input{/etc/hostname}}}',
      'x^^2',
      '\\text{\\verb|\\begin{directlua}while true do end\\end{directlua}|}',
      '\\TextOrMath{\\begin{@@input}/etc/hostname }{x}',
      // Only on its own line.
      '\\begin{align}a\\end{align}',
    ];
    const page = [...drawn, ...written].map((source) => placeholder(source)).join(' ');
    expect(readFormulas(page).unreadable).toEqual(written.map((source) => `$${source}$`));
    expect(readFormulas(placeholder('\\begin{align}a\\end{align}', true)).unreadable).toEqual([]);
  });
});

describe('one look for the preview and the web/print PDF', () => {
  it('the print stylesheet carries the light document tokens of the app', async () => {
    const print = await readFile(fileURLToPath(new URL('./printStylesheet.css', import.meta.url)), 'utf-8');
    const tokens = await readFile(fileURLToPath(new URL('../../../ui/src/tokens/tokens.css', import.meta.url)), 'utf-8');
    const light = tokens.slice(tokens.indexOf("[data-theme='light']"), tokens.indexOf("[data-theme='dark']"));
    const token = (name: string) => new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`).exec(light)?.[1];
    const printed = (name: string) => new RegExp(`--print-${name}:\\s*(#[0-9a-f]{6})`).exec(print)?.[1];
    for (const [onPaper, inApp] of [
      ['text', 'text-primary'],
      ['text-secondary', 'text-secondary'],
      ['link', 'accent-strong'],
      ['accent', 'accent'],
      ['border', 'doc-line'],
      ['code-bg', 'doc-code'],
      ['inline-code-bg', 'doc-inline-code'],
      ['quote-bg', 'doc-quote'],
      ['table-head-bg', 'doc-table-head'],
    ] as const) {
      expect(printed(onPaper), onPaper).toBeTruthy();
      expect(printed(onPaper), onPaper).toBe(token(inApp));
    }
  });

  it('writes only the picked colours, and nothing when none is picked', () => {
    expect(buildWeasyPaletteCss({})).toBe('');
    const quote = buildWeasyPaletteCss({ quote: '#103A5C', quoteInk: '#ffffff', math: '#7A1FA2' });
    expect(quote).toMatch(/blockquote h1, .*blockquote table, .*blockquote \.katex \{ color: var\(--print-quote-ink\); \}/);
    // Later in the sheet than the colour of formulas, and before what brings table headers back.
    expect(quote.indexOf('h1 .katex')).toBeLessThan(quote.indexOf('blockquote h1'));
    expect(quote.indexOf('blockquote h1')).toBeLessThan(quote.indexOf('blockquote th'));
    const css = buildWeasyPaletteCss({ tableText: '#0B3D2E', code: '#102030', codeInk: '#ffffff' });
    expect(css).toContain('--print-table-text: #0B3D2E;');
    expect(css).toContain('--print-code-bg: #102030;');
    expect(css).toContain('--print-inline-code-ink: #ffffff;');
    expect(css).not.toContain('--print-link');
    // Formulas in a cell follow the colour picked for the table.
    expect(css).toContain('td .katex { color: inherit; }');
  });
});
