import { promises as fs } from 'node:fs';
import { join } from 'node:path';

/**
 * Refuses to work in `<vault>/.doku/<folder>` when it (or `.doku`) is a link or a junction: a vault
 * from an archive or a sync folder could point it anywhere, and the trash and the versions move,
 * write and delete there. A folder that does not exist yet is fine (it gets created as a folder).
 */
export async function assertOwnDokuFolder(rootPath: string, folder: string): Promise<void> {
  let path = rootPath;
  for (const segment of ['.doku', folder]) {
    path = join(path, segment);
    const stat = await fs.lstat(path).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (!stat) return;
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw Object.assign(new Error(`${path} is not a folder of this vault`), { code: 'EPERM' });
    }
  }
}
