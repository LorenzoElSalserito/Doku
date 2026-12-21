import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultService } from './VaultService.js';

/** Vault search with operators, phrases and matching lines (PRD V2.9, PLAN K3.2). */
describe('VaultService.searchNotes', () => {
  let root: string;
  let service: VaultService;

  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };
  const paths = async (query: string) =>
    (await service.searchNotes(query, 50)).map((hit) => hit.path);

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-search-'));
    await write(
      'Riunione.md',
      '---\ntags: [lavoro]\nstato: aperto\n---\n# Riunione\n\nOrdine del giorno: budget.\n- [ ] preparare slide\n',
    );
    await write('Progetti/Budget.md', '# Budget\n\nIl budget del giorno dopo.\n- [x] approvato\n');
    await write(
      'Diario.md',
      '# Diario\n\nOggi ho pensato al budget e alla [[Riunione]]. #personale\n',
    );
    await write('Lungo.md', `# Lungo\n\n${'parola '.repeat(60)}budget ${'altro '.repeat(60)}\n`);
    service = new VaultService({ watch: false, useCache: false });
    await (
      await service.open(root)
    ).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('ranks a title match first and returns the matching lines', async () => {
    const results = await service.searchNotes('budget', 50);
    expect(results[0]!.path).toBe('Progetti/Budget.md');
    expect(results.map((hit) => hit.path).sort()).toEqual([
      'Diario.md',
      'Lungo.md',
      'Progetti/Budget.md',
      'Riunione.md',
    ]);
    const riunione = results.find((hit) => hit.path === 'Riunione.md')!;
    expect(riunione.matches).toEqual([
      { line: 6, text: 'Ordine del giorno: budget.', ranges: [[19, 25]] },
    ]);
    expect(riunione.matchCount).toBe(1);
  });

  it('cuts a long line around the match and keeps the highlight on it', async () => {
    const [match] = (await service.searchNotes('budget', 50)).find(
      (hit) => hit.path === 'Lungo.md',
    )!.matches;
    expect(match!.text.startsWith('…')).toBe(true);
    expect(match!.text.length).toBeLessThanOrEqual(202);
    const [start, end] = match!.ranges[0]!;
    expect(match!.text.slice(start, end)).toBe('budget');
  });

  it('keeps only notes with the exact phrase', async () => {
    expect(await paths('"ordine del giorno"')).toEqual(['Riunione.md']);
    expect(await paths('"del giorno"')).toEqual(
      expect.arrayContaining(['Riunione.md', 'Progetti/Budget.md']),
    );
  });

  it('drops excluded words and phrases', async () => {
    expect((await paths('budget -slide')).sort()).toEqual([
      'Diario.md',
      'Lungo.md',
      'Progetti/Budget.md',
    ]);
    expect(await paths('budget -"giorno dopo"')).not.toContain('Progetti/Budget.md');
  });

  it('filters by tag, path, property and tasks', async () => {
    expect(await paths('tag:lavoro')).toEqual(['Riunione.md']);
    expect(await paths('budget -tag:lavoro')).not.toContain('Riunione.md');
    expect(await paths('path:progetti')).toEqual(['Progetti/Budget.md']);
    expect(await paths('prop:stato=Aperto')).toEqual(['Riunione.md']);
    expect(await paths('prop:stato=chiuso')).toEqual([]);
    expect(await paths('task:todo')).toEqual(['Riunione.md']);
    expect(await paths('task:done')).toEqual(['Progetti/Budget.md']);
    expect(await paths('has:link')).toEqual(['Diario.md']);
  });

  it('answers nothing for an empty query', async () => {
    expect(await service.searchNotes('   ', 50)).toEqual([]);
  });
});

/** Replace in the vault with a preview and a copy first (PLAN K3.4). */
describe('VaultService replace', () => {
  let root: string;
  let service: VaultService;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-replace-'));
    await fs.writeFile(
      join(root, 'A.md'),
      '---\ntitle: budget\n---\n# A\n\nIl budget e il budgeting. Budget!\n',
      'utf-8',
    );
    await fs.writeFile(join(root, 'B.md'), '# B\n\nNessun budget qui.\n', 'utf-8');
    await fs.writeFile(join(root, 'C.md'), '# C\n\nAltro testo.\n', 'utf-8');
    service = new VaultService({ watch: false, useCache: false });
    await (
      await service.open(root)
    ).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('previews whole-word changes per note, front matter excluded, writing nothing', async () => {
    const plan = await service.planReplace('budget', 'bilancio');
    const a = plan.files.find((file) => file.path === 'A.md')!;
    expect(a.count).toBe(2);
    expect(a.changes).toEqual([
      {
        line: 5,
        before: 'Il budget e il budgeting. Budget!',
        after: 'Il bilancio e il budgeting. bilancio!',
      },
    ]);
    expect(plan.files.map((file) => file.path).sort()).toEqual(['A.md', 'B.md']);
    expect(await fs.readFile(join(root, 'B.md'), 'utf-8')).toContain('budget');
  });

  it('replaces only in the kept notes, after copying them to .doku/history', async () => {
    const result = await service.replace('budget', 'bilancio', ['B.md']);
    expect(result).toMatchObject({ updated: ['B.md'], count: 1 });
    expect(await fs.readFile(join(root, 'B.md'), 'utf-8')).toBe('# B\n\nNessun bilancio qui.\n');
    expect(await fs.readFile(join(root, 'A.md'), 'utf-8')).toContain('Il budget');
    const copy = join(root, ...result.snapshot!.split('/'), 'B.md');
    expect(await fs.readFile(copy, 'utf-8')).toContain('Nessun budget');
    expect((await service.searchNotes('bilancio', 10)).map((hit) => hit.path)).toEqual(['B.md']);
  });

  it('leaves links alone: renaming a note is the job of rename', async () => {
    await fs.writeFile(
      join(root, 'D.md'),
      '# D\n\nIl budget in [[budget]], ![[budget]], [[A|il budget]], ((budget)) e [qui](budget.md).\n',
      'utf-8',
    );
    await service.close();
    service = new VaultService({ watch: false, useCache: false });
    await (
      await service.open(root)
    ).ready;
    const plan = await service.planReplace('budget', 'bilancio');
    expect(plan.files.find((file) => file.path === 'D.md')).toMatchObject({
      count: 1,
      changes: [
        {
          line: 2,
          after: 'Il bilancio in [[budget]], ![[budget]], [[A|il budget]], ((budget)) e [qui](budget.md).',
        },
      ],
    });
  });

  it('replaces a phrase and refuses a query without words', async () => {
    const result = await service.replace('"il budgeting"', 'la pianificazione', null);
    expect(result.count).toBe(1);
    expect(await fs.readFile(join(root, 'A.md'), 'utf-8')).toContain(
      'Il budget e la pianificazione. Budget!',
    );
    await expect(service.planReplace('tag:x', 'y')).rejects.toMatchObject({
      code: 'invalid-request',
    });
  });
});
