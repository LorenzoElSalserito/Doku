import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { hostname, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LatexPdfExportService } from './latexPdfExportService.js';

/** The typographic PDF with the LaTeX the packages carry, where it has been prepared. */
const RUNTIME = fileURLToPath(new URL('../../../../build/export-runtime', import.meta.url));
const latex = join(RUNTIME, 'latex');
const ready =
  existsSync(join(latex, 'bin/lualatex')) &&
  existsSync(join(latex, 'bin/pandoc')) &&
  spawnSync('pdftotext', ['-v']).status === 0;

/** One formula for each group of commands that LaTeX itself does not know. */
const DRAWN = [
  '\\braket{\\psi} \\bra{a} \\ket{b} \\Set{x | x > 0}',
  '\\argmin_x f \\coloneqq \\llbracket y \\rrbracket',
  '\\sum_{\\mathclap{1 \\le i \\le n}} x_i \\xmapsto{f} B \\xLeftarrow{abc} C',
  '\\sout{x} \\notni \\R \\blue{y} \\TeX',
  'x^2 % a comment',
  'x % 5\\% of it',
  'y = b \\\\% note',
  '\\begin{dcases}\n  a & b \\\\\n  c & d < 1\n\\end{dcases}',
  '\\begin{pmatrix*}[r] 1 & 2 \\\\ 3 & 4 \\end{pmatrix*}',
];
const DIAGRAM = '\\begin{CD} A @>a>> B \\\\ @VbVV @VVcV \\\\ C @>>d> D \\end{CD}';
/** What the preview shows as written, the last ones because they read a file or never end. */
const READS_A_FILE = '\\text{\\@firstoftwo{x}{\\input{/etc/hostname}}}';
const WRITTEN = [READS_A_FILE, '\\ce{H2O}', '\\foo', '\\baz{x}', '\\qux', '\\quux + 1', '\\text{\\input{/etc/hostname}}', '\\def\\a{\\a}\\a'];

describe.skipIf(!ready)('formulas in the typographic PDF', () => {
  const service = new LatexPdfExportService({
    pandocPath: join(latex, 'bin/pandoc'),
    lualatexPath: join(latex, 'bin/lualatex'),
    latexRuntimeRoot: latex,
    nativeLibraryDir: existsSync(join(RUNTIME, 'lib')) ? join(RUNTIME, 'lib') : undefined,
  });

  it('draws what the preview draws, and prints the rest as written, however many they are', async () => {
    const output = join(tmpdir(), 'doku-formulas-latex-test.pdf');
    const elsewhere = [`![$${READS_A_FILE}$](missing.png)`, `\`\`\` math\n${READS_A_FILE}\n\`\`\``, `[^1]: $${READS_A_FILE}$`, 'Note[^1]', '``` math\na = b\n\nc = d\n```'];
    const frontMatter = `---\nauthor: '$${READS_A_FILE}$'\ndate: '$\\ce{H2O}$'\ntitle: 'Area $\\bra{t}$'\n---`;
    const content = [frontMatter, ...DRAWN.map((source) => `$${source}$`), `$$\n${DIAGRAM}\n$$`, '$$\nf(x) = a\n+ \\bra{b}\n\n- c % last\n$$', '$$\n\\begin{align}\n\\bra{a} &= b\n\\end{align} % end\n$$', ...WRITTEN.map((source) => `$${source}$`), ...elsewhere].join('\n\n');
    await service.exportPdf({ title: 'Formulas', content, engine: 'lualatex' }, output);
    expect(readFileSync(output).subarray(0, 5).toString()).toBe('%PDF-');

    const page = execFileSync('pdftotext', ['-layout', output, '-'], { encoding: 'utf-8' });
    for (const source of WRITTEN) expect(page).toContain(`$${source}$`);
    for (const name of ['\\braket', '\\argmin', '\\xmapsto', '\\sout', 'dcases', 'pmatrix', 'CD']) expect(page).not.toContain(name);
    expect(page).not.toContain(hostname());
    for (const comment of ['of it', 'note$']) expect(page).not.toContain(comment);
  }, 180_000);

  it('prints several authors, and says what is wrong with a front matter it cannot read', async () => {
    const output = join(tmpdir(), 'doku-authors-latex-test.pdf');
    await service.exportPdf({ title: 'Authors', content: '---\nauthor: [Ada, Bob]\n---\n\nText $x$', engine: 'lualatex' }, output);
    expect(execFileSync('pdftotext', ['-layout', output, '-'], { encoding: 'utf-8' })).toContain('Ada, Bob');
    await expect(
      service.exportPdf({ title: 'Broken', content: '---\ntitle: "a\n---\n\nText $x$', engine: 'lualatex' }, output),
    ).rejects.toThrow(/^PDF export failed\. (?!.*doku-latex-export)/s);
  }, 180_000);
});
