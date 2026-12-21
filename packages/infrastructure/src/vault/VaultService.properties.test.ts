import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultService } from './VaultService.js';

/** Tags, tag page, property catalog and warnings (PRD V2.8.1, V2.8.2; PLAN K4). */
describe('VaultService tags and properties', () => {
  let root: string;
  let service: VaultService;

  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-props-'));
    await write('Piano.md', '---\ntags: [lavoro/clienti]\nstato: aperto\nDue Date: 2026-11-03\n---\n# Piano\n\nTesto.\n');
    await write(
      'Diario.md',
      '# Diario\n\n- Chiamata con Acme #lavoro/clienti/acme\n  stato:: chiuso\n- Spesa #casa\n- Riunione #lavoro\n',
    );
    await write('Rotta.md', '---\ntitle: [aperta\n---\nCorpo #lavoro\n');
    await write('Altro.md', '---\nstato: aperto\ndue_date: 2026-12-01T10:00\n---\nNiente tag.\n');
    service = new VaultService({ watch: false, useCache: false });
    await (
      await service.open(root)
    ).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('counts each tag with its ancestors, a note once per tag', () => {
    expect(service.tags()).toEqual([
      { name: 'casa', count: 1 },
      { name: 'lavoro', count: 3 },
      { name: 'lavoro/clienti', count: 2 },
      { name: 'lavoro/clienti/acme', count: 1 },
    ]);
  });

  it('lists the notes and blocks under a tag, children included', async () => {
    const page = await service.tagged('#Lavoro');
    expect(page.map((note) => [note.path, note.noteTagged, note.blocks.map((block) => block.text)])).toEqual([
      ['Diario.md', false, ['Chiamata con Acme #lavoro/clienti/acme', 'Riunione #lavoro']],
      ['Piano.md', true, []],
      ['Rotta.md', false, ['Corpo #lavoro']],
    ]);
    expect(page[0]!.blocks[0]!.line).toBe(2);
    expect(await service.tagged('lavoro/clienti/acme')).toHaveLength(1);
    expect(await service.tagged('nessuno')).toEqual([]);
  });

  it('infers one type per key over the vault, with common values', async () => {
    const catalog = await service.properties();
    const byId = Object.fromEntries(catalog.keys.map((key) => [key.id, key]));
    expect(byId.stato).toMatchObject({ key: 'stato', type: 'text', count: 3 });
    expect(byId.stato!.values).toEqual([
      { value: 'aperto', count: 2 },
      { value: 'chiuso', count: 1 },
    ]);
    expect(byId['due-date']).toMatchObject({ type: 'datetime', count: 2 });
    expect(byId.tags).toMatchObject({ type: 'list', count: 1 });
    expect(catalog.schema).toEqual([]);
    expect(catalog.schemaProblems).toEqual([]);
  });

  it('reads the schema from .doku/config.json on every call', async () => {
    await write(
      '.doku/config.json',
      JSON.stringify({ properties: { Stato: { type: 'text', values: ['aperto', 'chiuso'] }, peso: 'kg' } }),
    );
    const catalog = await service.properties();
    expect(catalog.schema).toEqual([{ id: 'stato', key: 'Stato', type: 'text', values: ['aperto', 'chiuso'] }]);
    expect(catalog.schemaProblems).toEqual([{ code: 'unknown-type', key: 'peso', type: 'kg' }]);
    await write('.doku/config.json', '{ broken');
    expect((await service.properties()).schemaProblems).toEqual([{ code: 'invalid-json' }]);
  });

  it('lists the notes indexed with a warning', () => {
    expect(service.warnings()).toEqual([
      { path: 'Rotta.md', title: 'Rotta', line: 1, code: 'frontmatter-malformed' },
    ]);
  });
});

describe('VaultService transclusions', () => {
  let root: string;
  let service: VaultService;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-embed-'));
    await fs.writeFile(
      join(root, 'Fonte.md'),
      '---\ntitle: Fonte\n---\n# Fonte\n\n## Piano\n\n- Obiettivo ^goal\n  - dettaglio\n\n## Altro\nFine.\n',
      'utf-8',
    );
    service = new VaultService({ watch: false, useCache: false });
    await (
      await service.open(root)
    ).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('returns a block with its children, a section or the body, null when gone', async () => {
    expect(await service.transclude('Fonte.md', { blockId: 'goal' })).toEqual({
      path: 'Fonte.md',
      title: 'Fonte',
      markdown: '- Obiettivo\n  - dettaglio',
    });
    expect((await service.transclude('Fonte.md', { heading: 'Piano' }))?.markdown).toBe(
      '## Piano\n\n- Obiettivo ^goal\n  - dettaglio',
    );
    expect((await service.transclude('Fonte.md'))?.markdown.startsWith('# Fonte')).toBe(true);
    expect(await service.transclude('Fonte.md', { blockId: 'gone' })).toBeNull();
    await expect(service.transclude('Assente.md')).rejects.toThrow();
  });
});
