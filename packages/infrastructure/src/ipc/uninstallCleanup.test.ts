import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { removeExcept } from './uninstallCleanup.js';

describe('removeExcept', () => {
  let base: string;

  beforeEach(async () => {
    base = await mkdtemp(join(tmpdir(), 'doku-uninstall-'));
  });

  afterEach(async () => {
    await fs.rm(base, { recursive: true, force: true });
  });

  const exists = (path: string) => fs.access(path).then(() => true, () => false);

  it('removes the whole folder when no vault lives inside it', async () => {
    const data = join(base, 'Doku');
    await fs.mkdir(join(data, 'logs'), { recursive: true });
    expect(await removeExcept(data, [join(base, 'elsewhere')])).toEqual([]);
    expect(await exists(data)).toBe(false);
  });

  it('keeps a vault inside the data folder and deletes the app files around it', async () => {
    const data = join(base, 'Doku');
    const vault = join(data, 'Notes');
    await fs.mkdir(join(data, 'logs'), { recursive: true });
    await fs.writeFile(join(data, 'settings.json'), '{}');
    await fs.mkdir(vault, { recursive: true });
    await fs.writeFile(join(vault, 'note.md'), '# keep');

    expect(await removeExcept(data, [vault])).toEqual([vault]);
    expect(await exists(join(vault, 'note.md'))).toBe(true);
    expect(await exists(join(data, 'logs'))).toBe(false);
    expect(await exists(join(data, 'settings.json'))).toBe(false);
  });

  it('keeps everything when the data folder itself is the vault', async () => {
    const data = join(base, 'Doku');
    await fs.mkdir(data, { recursive: true });
    await fs.writeFile(join(data, 'note.md'), '# keep');
    expect(await removeExcept(data, [data])).toEqual([data]);
    expect(await exists(join(data, 'note.md'))).toBe(true);
  });
});
