/**
 * Owns: the formulas of the exported pages. `tableWidths.lua` leaves each one
 *   as a placeholder with its TeX source; KaTeX, the same version the preview
 *   uses, draws it here.
 * Exposes: `drawFormulas`, `readFormulas`, `undrawableFormulas`.
 * Does not: run pandoc or read files.
 */
import katex from 'katex';
import { escapeHtml, unescapeHtml } from './htmlText.js';

const PLACEHOLDER_RE = /<span class="doku-math" data-display="([01])">([^<]*)<\/span>/g;

function render(source: string, display: boolean, output: 'html' | 'mathml'): string | null {
  try {
    return katex.renderToString(source, { displayMode: display, output, throwOnError: true, strict: false, trust: false });
  } catch {
    return null;
  }
}

/**
 * Draws every formula of a page: `html` needs the KaTeX stylesheet (the
 * web/print PDF), `mathml` is drawn by the browser itself (the website). One
 * KaTeX cannot read stays as it was written, in the look of code, like in the
 * preview.
 */
export function drawFormulas(html: string, output: 'html' | 'mathml'): string {
  return html.replace(PLACEHOLDER_RE, (_placeholder, display: string, escaped: string) => {
    const source = unescapeHtml(escaped);
    return render(source, display === '1', output) ?? `<code class="doku-math-source">${escapeHtml(written(source, display))}</code>`;
  });
}

/** A formula with its dollars, as it is written in a note. */
function written(source: string, display: string): string {
  const marker = display === '1' ? '$$' : '$';
  return `${marker}${source}${marker}`;
}

/**
 * Every formula of a page, dollars included, and which of them are `unreadable`:
 * KaTeX cannot draw them where they stand, so the preview shows them as written,
 * or LaTeX could do more with them than draw. LaTeX never gets those: it could
 * read and write files of the computer.
 */
export function readFormulas(html: string): { sources: string[]; unreadable: string[] } {
  const sources = new Set<string>();
  const unreadable = new Set<string>();
  for (const [, display, escaped] of html.matchAll(PLACEHOLDER_RE)) {
    const source = unescapeHtml(escaped!);
    const formula = written(source, display!);
    sources.add(formula);
    if (!isReadable(source, display === '1')) unreadable.add(formula);
  }
  return { sources: [...sources], unreadable: [...unreadable] };
}

/**
 * What KaTeX and LaTeX do not read alike: commands that give another meaning to a name, text KaTeX does
 * not look into (`\verb`, `\TextOrMath`), `\@` and `^^`.
 */
const NOT_ONLY_DRAWING_RE =
  /\\(?:[egx]?def|let|futurelet|(?:new|renew|provide)command|verb|TextOrMath)(?![a-zA-Z])|\\[a-zA-Z]*@|\^\^/;

const names = new Map<string, boolean>();

/** Whether KaTeX knows the command (`\frac`) or the environment (`matrix`) `name`, whatever it needs after it. */
function isKnown(name: string): boolean {
  let known = names.get(name);
  if (known === undefined) {
    // Some commands exist only in text, some only in a table.
    const uses = name.startsWith('\\') ? [name, `\\text{${name}}`, `\\begin{matrix}x${name} x\\end{matrix}`] : [`\\begin{${name}}x\\end{${name}}`];
    known = uses.some((use) => {
      try {
        katex.renderToString(use, { displayMode: true, output: 'mathml', throwOnError: true, strict: false });
        return true;
      } catch (error: unknown) {
        return !/Undefined control sequence|No such environment/.test(String(error));
      }
    });
    names.set(name, known);
  }
  return known;
}

/** The names a formula uses, those of its environments without a backslash: LaTeX runs them as commands too. */
function namesIn(source: string): string[] {
  return [
    ...(source.match(/\\[a-zA-Z]+/g) ?? []),
    ...[...source.matchAll(/\\(?:begin|end)(?![a-zA-Z])\s*(?:\{([a-zA-Z]+\*?)\})?/g)].map(([, name]) => name ?? ''),
  ];
}

function isReadable(source: string, displayMode: boolean): boolean {
  const withoutLineBreaks = source.replace(/\\\\/g, ' ');
  if (NOT_ONLY_DRAWING_RE.test(withoutLineBreaks)) return false;
  // Also where KaTeX does not look, such as an argument it drops.
  if (!namesIn(withoutLineBreaks).every(isKnown)) return false;
  const trust = () => {
    throw new Error('names a file or an address');
  };
  try {
    katex.renderToString(source, { displayMode, output: 'mathml', throwOnError: true, strict: false, trust });
    return true;
  } catch {
    return false;
  }
}

/**
 * The formulas to print as written after LuaLaTeX stopped: those the error
 * points at. LaTeX quotes the line up to where it stopped
 * (`l.58 text \(x + \ce`): a formula is behind it when it holds the words
 * after the last `\(` or `\[`, or uses that last command.
 */
export function undrawableFormulas(sources: readonly string[], latexError: string): string[] {
  const line = /^l\.\d+ (.*)$/m.exec(latexError)?.[1]?.trim() ?? '';
  const read = line.split(/\\[([]/).pop()!.replace(/^\.\.\./, '').replace(/\\[)\]].*$/, '').trim();
  const command = /\\[a-zA-Z]+$/.exec(read)?.[0];
  const uses = command ? new RegExp(`\\${command}(?![a-zA-Z])`) : null;
  return sources.filter((source) => uses?.test(source) || (read.length > 1 && read !== command && source.includes(read)));
}
