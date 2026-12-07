import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Links between notes in both PDF profiles (PRD V2.5.2): tableWidths.lua
 * prints `[[...]]`, `![[...]]` and relative links to `.md` files as their
 * visible text, without a URL, and hides the `^id` that ends a block. Runs
 * the real pandoc when it is installed.
 */
const FILTER = fileURLToPath(new URL('./tableWidths.lua', import.meta.url));
const FORMAT = '--from=gfm+wikilinks_title_after_pipe-raw_html-implicit_figures';
const hasPandoc = spawnSync('pandoc', ['--version']).status === 0;

function convert(markdown: string, to: 'html5' | 'latex', noteLinks = true): string {
  const format = noteLinks ? FORMAT : '--from=gfm-raw_html-implicit_figures';
  return execFileSync('pandoc', [format, `--to=${to}`, `--lua-filter=${FILTER}`], {
    input: markdown,
    encoding: 'utf-8',
    env: { ...process.env, DOKU_NOTE_LINKS: noteLinks ? '1' : '0' },
  });
}

describe.skipIf(!hasPandoc)('note links in the PDF filter', () => {
  it('prints wikilinks, embeds and links to notes as text with the preview label', () => {
    const html = convert(
      'Vedi [[Nota#Titolo]], [[Nota#^id]], [[Nuova idea]], [[Nota|Alias]], ![[Embed]] e [il diario](Diario.md#Oggi).\n',
      'html5',
    ).replace(/\s+/g, ' ');
    expect(html).toContain('<span class="doku-note-link">Nota › Titolo</span>');
    expect(html).toContain('<span class="doku-note-link">Nota</span>,');
    expect(html).toContain('<span class="doku-note-link">Nuova idea</span>');
    expect(html).toContain('<span class="doku-note-link">Alias</span>');
    expect(html).toContain(', <span class="doku-note-link">Embed</span> e');
    expect(html).toContain('<span class="doku-note-link">il diario</span>');
    expect(html).not.toContain('href="Diario.md');
    expect(html).not.toContain('[[');
  });

  it('keeps web links, anchors and links to other files', () => {
    const html = convert('[web](https://example.org), [su](#t), [foto](img/a.png)\n', 'html5').replace(/\s+/g, ' ');
    expect(html).toContain('<a href="https://example.org">web</a>');
    expect(html).toContain('<a href="#t">su</a>');
    expect(html).toContain('<a href="img/a.png">foto</a>');
  });

  it('hides the block id that ends a paragraph or a list item', () => {
    const html = convert('Un paragrafo ^para\n\n- Obiettivo ^goal\n- costo 2^10\n', 'html5');
    expect(html).not.toContain('^para');
    expect(html).not.toContain('^goal');
    expect(html).toContain('costo 2^10');
    expect(convert('Obiettivo ^goal\n', 'latex')).not.toContain('goal');
  });

  it('keeps links as written when the preview does (no vault)', () => {
    const html = convert('Vedi [[Nota]] e [x](a.md), fine ^id\n', 'html5', false).replace(/\s+/g, ' ');
    expect(html).toContain('[[Nota]]');
    expect(html).toContain('<a href="a.md">x</a>');
    expect(html).toContain('^id');
  });

  it('leaves plain text in the book PDF', () => {
    const latex = convert('Vedi [[Nota|il piano]] e [x](a.md).\n', 'latex');
    expect(latex).not.toContain('\\href');
    expect(latex).toContain('il piano');
  });
});
