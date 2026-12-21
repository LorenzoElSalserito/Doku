import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultService } from './VaultService.js';

/** Templates of daily notes and of folders (PRD V2.11). */
describe('VaultService templates', () => {
  let root: string;
  let service: VaultService;

  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };
  const read = (path: string) => fs.readFile(join(root, path), 'utf-8');

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-templates-'));
    await write('templates/Journal.md', '# {{date:dddd D MMMM YYYY}}\n\n- Yesterday: {{yesterday}}\n- {{cursor}}\n');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('fills the journal template with the day of the note, in the reader’s language', async () => {
    await service.openJournal('2026-03-02', 'it');
    expect(await read('journals/2026-03-02.md')).toBe('# lunedì 2 marzo 2026\n\n- Yesterday: [[2026-03-01]]\n- \n');
  });

  it('takes the journal template named in the vault config', async () => {
    await write('.doku/config.json', JSON.stringify({ templates: { journal: 'templates/Day.md' } }));
    await write('templates/Day.md', 'Day {{date}} in {{vault}} / {{folder}} / <% current page %>');
    await service.openJournal('2026-12-18', 'en');
    expect(await read('journals/2026-12-18.md')).toBe(`Day 2026-12-18 in ${basename(root)} / journals / 2026-12-18`);
  });

  it('copies the journal template as it is, and leaves new notes empty, while templates are off', async () => {
    await write('.doku/config.json', JSON.stringify({ templates: { byFolder: { '': 'templates/Note.md' } } }));
    await write('templates/Journal.md', '# {{date}}\n');
    await write('templates/Note.md', '# {{title}}\n');
    await service.openJournal('2026-12-18');
    await service.createEntry('', 'Plain', 'markdown');
    expect(await read('journals/2026-12-18.md')).toBe('# {{date}}\n');
    expect(await read('Plain.md')).toBe('');
  });

  it('gives a new note the template of its folder, unless it comes with text', async () => {
    await write(
      '.doku/config.json',
      JSON.stringify({ templates: { byFolder: { Projects: 'templates/Project.md', Missing: 'templates/None.md' } } }),
    );
    await write('templates/Project.md', '---\nstatus: active\n---\n# {{title}}\n\nOwner: {{prop:owner}}{{prop:status}}\n');
    await fs.mkdir(join(root, 'Projects', 'Alpha'), { recursive: true });
    await fs.mkdir(join(root, 'Missing'));

    await service.createEntry('Projects/Alpha', 'Launch', 'markdown', undefined, 'en');
    expect(await read('Projects/Alpha/Launch.md')).toBe('---\nstatus: active\n---\n# Launch\n\nOwner: active\n');

    await service.createEntry('Projects', 'Given', 'markdown', 'Mine', 'en');
    expect(await read('Projects/Given.md')).toBe('Mine');

    await service.createEntry('Missing', 'Plain', 'markdown', undefined, 'en');
    await service.createEntry('', 'Root', 'markdown', undefined, 'en');
    expect(await read('Missing/Plain.md')).toBe('');
    expect(await read('Root.md')).toBe('');
  });

  it('does not read a template outside the vault', async () => {
    const outside = join(root, '..', `${basename(root)}-outside.md`);
    await write('.doku/config.json', JSON.stringify({ templates: { byFolder: { '': `../${basename(outside)}` } } }));
    await fs.writeFile(outside, 'secret', 'utf-8');
    try {
      await service.createEntry('', 'Safe', 'markdown', undefined, 'en');
      expect(await read('Safe.md')).toBe('');
    } finally {
      await fs.rm(outside, { force: true });
    }
  });
});
