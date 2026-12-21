import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VaultService } from './VaultService.js';

const symlinks = process.platform !== 'win32';

/** What vault scripts may reach on disk (PRD V2.17): their files, the notes they write, templates. */
describe('VaultService for scripts', () => {
  let root: string;
  let outside: string;
  let service: VaultService;
  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };
  const read = (path: string) => fs.readFile(join(root, path), 'utf-8');
  const exists = (path: string) => fs.lstat(path).then(() => true, () => false);
  const code = (promise: Promise<unknown>) => promise.then(() => 'ok', (error: { code?: string }) => error.code ?? 'thrown');

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-scripts-service-'));
    outside = await mkdtemp(join(tmpdir(), 'doku-scripts-outside-'));
    await write('Notes/A.md', '# A\n');
    await write('templates/Meeting.md', '---\ntopic: none\n---\n# {{title}}\n\nTopic: {{prop:topic}}\n');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
    await fs.rm(outside, { recursive: true, force: true });
  });

  it('lists the .js files of .doku/scripts, without the text of one too large, and nothing else', async () => {
    await write('.doku/scripts/b.js', '// B\n');
    await write('.doku/scripts/a.js', '// A\n');
    await write('.doku/scripts/notes.txt', 'not a script');
    await write('.doku/scripts/big.js', 'x'.repeat(256 * 1024 + 1));
    await fs.mkdir(join(root, '.doku/scripts/folder.js'));
    if (symlinks) {
      await fs.writeFile(join(outside, 'elsewhere.js'), '// outside');
      await fs.symlink(join(outside, 'elsewhere.js'), join(root, '.doku/scripts/linked.js'));
    }
    const scripts = await service.scripts();
    expect(scripts.map(({ file, source }) => [file, source])).toEqual([
      ['a.js', '// A\n'],
      ['b.js', '// B\n'],
      ['big.js', null],
    ]);
  });

  it('refuses a scripts folder that is a link (the app then runs none)', async () => {
    if (!symlinks) return;
    await fs.mkdir(join(root, '.doku'), { recursive: true });
    await fs.writeFile(join(outside, 'x.js'), '// outside');
    await fs.symlink(outside, join(root, '.doku/scripts'));
    expect(await code(service.scripts())).toBe('EPERM');
  });

  it('names the note a write would change, and refuses what may not be written', async () => {
    expect(await service.scriptTarget('Scratch/../Notes/A.md')).toEqual({ path: 'Notes/A.md', exists: true });
    expect(await service.scriptTarget('New/Deep/B.md')).toEqual({ path: 'New/Deep/B.md', exists: false });
    expect(await code(service.scriptTarget('../escape.md'))).not.toBe('ok');
    expect(await code(service.scriptTarget('.doku/x.md'))).toBe('invalid-request');
    expect(await code(service.scriptTarget('.DOKU/x.md'))).toBe('invalid-request');
    expect(await code(service.scriptTarget('Notes/A.txt'))).toBe('invalid-request');
    expect(await code(service.scriptTarget('Notes/‮gnp.md'))).toBe('invalid-request');
    expect(await code(service.scriptTarget('Notes/a\nb.md'))).toBe('invalid-request');
    // Nothing was made on the way.
    expect(await exists(join(root, 'New'))).toBe(false);
  });

  it('writes and creates notes, keeps versions before and after with the history on', async () => {
    expect(await service.scriptWrite('Notes/A.md', '# A\n\nchanged\n')).toEqual({ created: false });
    expect(await read('Notes/A.md')).toBe('# A\n\nchanged\n');
    expect(await service.scriptWrite('New/B.md', '# B\n')).toEqual({ created: true });
    expect(await read('New/B.md')).toBe('# B\n');

    await service.historyEnable(true);
    await service.scriptWrite('Notes/A.md', '# A\n\nagain\n');
    await vi.waitFor(async () => expect((await service.historyList('Notes/A.md')).versions).toHaveLength(2));
  });

  it('refuses writes into .doku, outside the vault, to other kinds of files or past the size limit', async () => {
    expect(await code(service.scriptWrite('.doku/config.md', 'x'))).toBe('invalid-request');
    expect(await code(service.scriptWrite('.Doku/x.md', 'x'))).toBe('invalid-request');
    expect(await code(service.scriptWrite('Notes/run.sh', 'x'))).toBe('invalid-request');
    expect(await code(service.scriptWrite('Notes/A.md', 'x'.repeat(5_000_001)))).toBe('invalid-request');
    expect(await code(service.scriptWrite('../escape.md', 'x'))).not.toBe('ok');
    expect(await exists(join(root, '..', 'escape.md'))).toBe(false);
    expect(await read('Notes/A.md')).toBe('# A\n');
  });

  it('never follows a link out of the vault or into .doku', async () => {
    if (!symlinks) return;
    // A folder of the vault that is a link to a folder elsewhere.
    await fs.symlink(outside, join(root, 'Linked'));
    expect(await code(service.scriptTarget('Linked/x.md'))).toBe('outside-vault');
    expect(await code(service.scriptWrite('Linked/x.md', 'x'))).toBe('outside-vault');
    expect(await code(service.scriptWrite('Linked/new/deeper/x.md', 'x'))).toBe('outside-vault');
    expect(await fs.readdir(outside)).toEqual([]);

    // A folder of the vault that is a link into its own .doku.
    await fs.mkdir(join(root, '.doku/history'), { recursive: true });
    await fs.symlink(join(root, '.doku/history'), join(root, 'Sneaky'));
    expect(await code(service.scriptWrite('Sneaky/x.md', 'x'))).toBe('invalid-request');
    expect(await fs.readdir(join(root, '.doku/history'))).toEqual([]);

    // A note that is a link: not a file Doku writes through.
    await fs.writeFile(join(outside, 'target.md'), 'outside');
    await fs.symlink(join(outside, 'target.md'), join(root, 'Notes/Link.md'));
    expect(await code(service.scriptTarget('Notes/Link.md'))).toBe('invalid-request');
    expect(await code(service.scriptWrite('Notes/Link.md', 'x'))).toBe('invalid-request');
    expect(await fs.readFile(join(outside, 'target.md'), 'utf-8')).toBe('outside');
  });

  it('fills a template of the templates folder with the values a script gives', async () => {
    const text = await service.templateRender('Meeting', { title: 'Weekly', topic: 'budget' }, 'en');
    expect(text).toContain('# Weekly');
    expect(text).toContain('Topic: budget');
    expect(await code(service.templateRender('Missing', {}, 'en'))).toBe('not-found');
  });
});
