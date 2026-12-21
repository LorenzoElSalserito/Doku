import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultService } from './VaultService.js';

/** `![[map.png]]` shows a picture of the vault: the index finds it by name or by path. */
describe('VaultService picture embeds', () => {
  let root: string;
  let service: VaultService;
  const write = async (path: string, content: string) => {
    await fs.mkdir(join(root, path, '..'), { recursive: true });
    await fs.writeFile(join(root, path), content, 'utf-8');
  };

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-pictures-'));
    await write('Photos/coast.png', 'png');
    await write('Atlas/img/map.png', 'png');
    await write('Trip/img/map.png', 'png');
    await write('Atlas/Plan.md', '![[coast.png]] ![[img/map.png]]\n');
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('finds an embedded picture by name, by path, or nearest the note', async () => {
    const answers = await service.resolveLinksWithCanvases('Atlas/Plan.md', [
      { kind: 'embed', target: 'coast.png' },
      { kind: 'embed', target: 'Photos/coast.png' },
      { kind: 'embed', target: 'map.png' },
      { kind: 'embed', target: 'gone.png' },
    ]);
    expect(answers).toEqual([
      { status: 'resolved', path: 'Photos/coast.png' },
      { status: 'resolved', path: 'Photos/coast.png' },
      { status: 'resolved', path: 'Atlas/img/map.png' },
      { status: 'missing' },
    ]);
  });

  it('leaves a plain link to a picture as the notes resolve it', async () => {
    const [link] = await service.resolveLinksWithCanvases('Atlas/Plan.md', [{ kind: 'wiki', target: 'coast.png' }]);
    expect(link).toEqual({ status: 'missing' });
  });

  it('sees a picture added after the vault opened', async () => {
    await service.resolveLinksWithCanvases('Atlas/Plan.md', [{ kind: 'embed', target: 'new.png' }]);
    await write('Photos/new.png', 'png');
    await service.notifyChanged(['Photos/new.png']);
    const [found] = await service.resolveLinksWithCanvases('Atlas/Plan.md', [{ kind: 'embed', target: 'new.png' }]);
    expect(found).toEqual({ status: 'resolved', path: 'Photos/new.png' });
  });
});
