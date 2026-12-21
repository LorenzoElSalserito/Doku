import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultService } from './VaultService.js';

const PDF = '%PDF-1.4\n% test bytes\n';
const AREA = { page: 2, kind: 'area' as const, color: 'blue' as const, rects: [[0.1, 0.2, 0.3, 0.1]] as [number, number, number, number][], text: '' };
const TEXT = { page: 1, kind: 'text' as const, color: 'yellow' as const, rects: [[0.1, 0.1, 0.5, 0.02]] as [number, number, number, number][], text: 'A key result' };

/** PDFs (PRD V2.15): bytes for the viewer, highlights as blocks, links to pages. */
describe('VaultService pdf', () => {
  let root: string;
  let service: VaultService;
  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };
  const read = (path: string) => fs.readFile(join(root, path), 'utf-8');

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-pdfs-'));
    await write('assets/Paper.pdf', PDF);
    await write('Reading.md', 'See [[Paper.pdf#page=3]] and [[assets/Paper.pdf]] and [[Missing.pdf]].\n');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('gives the bytes of a PDF of the vault, and nothing else', async () => {
    expect(Buffer.from(await service.readPdf('assets/Paper.pdf')).toString('utf-8')).toBe(PDF);
    await expect(service.readPdf('Reading.md')).rejects.toMatchObject({ code: 'invalid-request' });
    await expect(service.readPdf('../x.pdf')).rejects.toMatchObject({ code: 'outside-vault' });
    await expect(service.readPdf('Nope.pdf')).rejects.toMatchObject({ code: 'not-found' });
  });

  it('resolves links to PDFs by name or path', async () => {
    const answers = await service.resolveLinksWithCanvases('Reading.md', [
      { kind: 'wiki', target: 'Paper.pdf' },
      { kind: 'wiki', target: 'assets/Paper.pdf' },
      { kind: 'wiki', target: 'Missing.pdf' },
    ]);
    expect(answers).toEqual([
      { status: 'resolved', path: 'assets/Paper.pdf' },
      { status: 'resolved', path: 'assets/Paper.pdf' },
      { status: 'missing' },
    ]);
  });

  it('adds highlights as blocks of the annotations note, citable by their id', async () => {
    const first = await service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: TEXT, areaLabel: 'Area' });
    const second = await service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: AREA, areaLabel: 'Area on page 2' });
    expect(first.note).toBe('assets/Paper.annotations.md');
    expect(await read('assets/Paper.annotations.md')).toBe(
      `# Paper\n\n- A key result [[assets/Paper.pdf#page=1&hl=${first.id}]] ^${first.id}\n` +
        `- Area on page 2 [[assets/Paper.pdf#page=2&hl=${second.id}]] ^${second.id}\n`,
    );
    const { highlights, note } = await service.pdfHighlights('assets/Paper.pdf');
    expect(note).toBe('assets/Paper.annotations.md');
    expect(highlights).toEqual([{ ...TEXT, id: first.id }, { ...AREA, id: second.id }]);
    expect((await service.blocks(first.id, 5)).map((block) => block.id)).toContain(first.id);
  });

  it('forgets a highlight whose block was deleted from the note, and removes one with its block', async () => {
    const first = await service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: TEXT, areaLabel: 'Area' });
    const second = await service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: AREA, areaLabel: 'Area' });
    const note = await read('assets/Paper.annotations.md');
    await write('assets/Paper.annotations.md', note.split('\n').filter((line) => !line.includes(first.id)).join('\n'));
    expect((await service.pdfHighlights('assets/Paper.pdf')).highlights.map((item) => item.id)).toEqual([second.id]);
    await service.removePdfHighlight({ pdf: 'assets/Paper.pdf', id: second.id });
    expect(await read('assets/Paper.annotations.md')).toBe('# Paper\n\n');
    const saved = JSON.parse(await read('.doku/pdf-annotations.json'));
    expect(saved.pdfs['assets/Paper.pdf'].map((item: { id: string }) => item.id)).toEqual([first.id]);
  });

  it('keeps the valid highlights of a damaged file and sets the file aside', async () => {
    const good = { ...TEXT, id: 'good1234' };
    await write('.doku/pdf-annotations.json', JSON.stringify({ version: 1, pdfs: { 'assets/Paper.pdf': [good, { id: 'bad' }] } }));
    await write('assets/Paper.annotations.md', '- x [[assets/Paper.pdf#page=1&hl=good1234]] ^good1234\n');
    expect((await service.pdfHighlights('assets/Paper.pdf')).highlights).toEqual([good]);
    const names = await fs.readdir(join(root, '.doku'));
    expect(names.some((name) => name.startsWith('pdf-annotations.json.bad-'))).toBe(true);
  });

  it('refuses a highlight on a PDF that is not there', async () => {
    await expect(service.addPdfHighlight({ pdf: 'Gone.pdf', highlight: TEXT, areaLabel: 'Area' })).rejects.toMatchObject({ code: 'not-found' });
  });

  it('writes one change at a time: quick removals and additions never bring a block back', async () => {
    const ids: string[] = [];
    for (let index = 0; index < 4; index += 1) ids.push((await service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: TEXT, areaLabel: 'Area' })).id);
    await Promise.all([
      service.removePdfHighlight({ pdf: 'assets/Paper.pdf', id: ids[0]! }),
      service.removePdfHighlight({ pdf: 'assets/Paper.pdf', id: ids[1]! }),
      service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: AREA, areaLabel: 'Area on page 2' }),
      service.removePdfHighlight({ pdf: 'assets/Paper.pdf', id: ids[2]! }),
    ]);
    const note = await read('assets/Paper.annotations.md');
    expect(note.split('\n').filter((line) => line.startsWith('- '))).toHaveLength(2);
    for (const id of ids.slice(0, 3)) expect(note).not.toContain(`^${id}`);
    expect(note).toContain(`^${ids[3]}`);
    expect((await service.pdfHighlights('assets/Paper.pdf')).highlights.map((item) => item.kind).sort()).toEqual(['area', 'text']);
  });

  it('keeps a copy of the note before removing a block, and keeps the lines written under it', async () => {
    const { id } = await service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: TEXT, areaLabel: 'Area' });
    const note = await read('assets/Paper.annotations.md');
    await write('assets/Paper.annotations.md', `${note}  - my thought\n`);
    await service.removePdfHighlight({ pdf: 'assets/Paper.pdf', id });
    expect(await read('assets/Paper.annotations.md')).toBe('# Paper\n\n- my thought\n');
    const history = await fs.readdir(join(root, '.doku', 'history'));
    expect(history.some((name) => name.endsWith('-pdf-highlight'))).toBe(true);
  });

  it('stays within the per-PDF limit by dropping places the note no longer lists first', async () => {
    const full = Array.from({ length: 20_000 }, (_, index) => ({ ...AREA, id: `h${index}` }));
    await write('.doku/pdf-annotations.json', JSON.stringify({ version: 1, pdfs: { 'assets/Paper.pdf': full } }));
    await write('assets/Paper.annotations.md', '# Paper\n\n- Kept [[assets/Paper.pdf#page=2&hl=h0]] ^h0\n');
    const added = await service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: TEXT, areaLabel: 'Area' });
    const ids = JSON.parse(await read('.doku/pdf-annotations.json')).pdfs['assets/Paper.pdf'].map((item: { id: string }) => item.id);
    expect(ids).toHaveLength(20_000);
    expect(ids[0]).toBe('h0');
    expect(ids).not.toContain('h1');
    expect(ids.at(-1)).toBe(added.id);
    expect((await service.pdfHighlights('assets/Paper.pdf')).highlights.map((item) => item.id)).toEqual(['h0', added.id]);
  });

  it('keeps the places of highlights the note no longer lists, so they come back with their lines', async () => {
    const first = await service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: TEXT, areaLabel: 'Area' });
    const original = await read('assets/Paper.annotations.md');
    // The note is renamed away: a new highlight starts a new note, the old place stays.
    await fs.rename(join(root, 'assets', 'Paper.annotations.md'), join(root, 'assets', 'Reading notes.md'));
    const second = await service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: AREA, areaLabel: 'Area on page 2' });
    expect((await service.pdfHighlights('assets/Paper.pdf')).highlights.map((item) => item.id)).toEqual([second.id]);
    // Removing with the note gone again touches only that highlight.
    await fs.rm(join(root, 'assets', 'Paper.annotations.md'));
    await service.removePdfHighlight({ pdf: 'assets/Paper.pdf', id: second.id });
    const store = JSON.parse(await read('.doku/pdf-annotations.json'));
    expect(store.pdfs['assets/Paper.pdf'].map((item: { id: string }) => item.id)).toEqual([first.id]);
    // The old note back in place: its highlight is listed again.
    await fs.rename(join(root, 'assets', 'Reading notes.md'), join(root, 'assets', 'Paper.annotations.md'));
    expect(await read('assets/Paper.annotations.md')).toBe(original);
    expect((await service.pdfHighlights('assets/Paper.pdf')).highlights.map((item) => item.id)).toEqual([first.id]);
  });

  it('never replaces an annotations note it could not read', async () => {
    await service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: TEXT, areaLabel: 'Area' });
    const before = await read('assets/Paper.annotations.md');
    await fs.chmod(join(root, 'assets', 'Paper.annotations.md'), 0o000);
    try {
      if (process.getuid?.() === 0) return; // root reads everything
      await expect(service.addPdfHighlight({ pdf: 'assets/Paper.pdf', highlight: AREA, areaLabel: 'Area' })).rejects.toMatchObject({
        code: 'permission-denied',
      });
    } finally {
      await fs.chmod(join(root, 'assets', 'Paper.annotations.md'), 0o644);
    }
    expect(await read('assets/Paper.annotations.md')).toBe(before);
  });

  it('keeps only valid PDF paths when it salvages a damaged file', async () => {
    await write(
      '.doku/pdf-annotations.json',
      JSON.stringify({ version: 1, pdfs: { 'assets/Paper.pdf': [{ ...TEXT, id: 'ok1' }, { id: 'bad' }], ['x/'.repeat(3000) + 'a.pdf']: [{ ...TEXT, id: 'ok2' }] } }),
    );
    await write('assets/Paper.annotations.md', '# Paper\n\n- A key result [[assets/Paper.pdf#page=1&hl=ok1]] ^ok1\n');
    expect((await service.pdfHighlights('assets/Paper.pdf')).highlights.map((item) => item.id)).toEqual(['ok1']);
    const saved = JSON.parse(await read('.doku/pdf-annotations.json'));
    expect(Object.keys(saved.pdfs)).toEqual(['assets/Paper.pdf']);
    const copies = (await fs.readdir(join(root, '.doku'))).filter((name) => name.includes('.bad-'));
    await service.pdfHighlights('assets/Paper.pdf');
    expect((await fs.readdir(join(root, '.doku'))).filter((name) => name.includes('.bad-'))).toEqual(copies);
  });
});
