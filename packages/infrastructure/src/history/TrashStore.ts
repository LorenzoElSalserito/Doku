/**
 * The vault's trash (PRD V2.16): a deleted file or folder moves to `.doku/trash/<id>/` with
 * `entry.json` saying where it came from and when; restoring moves it back (beside it, under a new
 * name, when its place has been taken meanwhile). Nothing leaves the vault until the trash is
 * emptied.
 */
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { normalizeVaultPath } from '@doku/domain';
import { assertOwnDokuFolder } from './dokuFolder.js';

export interface TrashEntry {
  id: string;
  /** Where it was, relative to the vault. */
  path: string;
  kind: 'file' | 'folder';
  /** When it was deleted (ms since the epoch). */
  deletedAt: number;
}

const ID = /^[0-9]{13}-[0-9a-f]{8}$/;

/**
 * Doku's own folder, in any case (`.Doku` is the same folder on Windows and macOS), and with the
 * trailing dots and spaces Windows drops from a name (`.doku.` is `.doku` there).
 */
export function isDokuPath(path: string): boolean {
  return path.split('/')[0]!.replace(/[. ]+$/, '').toLowerCase() === '.doku';
}

/** Where the versions of a trashed file wait, apart from a new file taking its path (no vault path starts with NUL). */
export function trashedVersionsKey(id: string, path: string): string {
  return `\0trash/${id}/${path}`;
}

export class TrashStore {
  private readonly base: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly rootPath: string,
    private readonly now: () => number = Date.now,
  ) {
    this.base = join(rootPath, '.doku', 'trash');
  }

  /** Moves `path` (relative to the vault) into the trash. */
  put(path: string): Promise<TrashEntry> {
    return this.serial(async () => {
      const source = this.hostPath(path);
      const stat = await fs.stat(source);
      const deletedAt = this.now();
      const id = `${String(deletedAt).padStart(13, '0')}-${randomUUID().slice(0, 8)}`;
      const folder = join(this.base, id);
      await fs.mkdir(folder, { recursive: true });
      const entry: TrashEntry = { id, path, kind: stat.isDirectory() ? 'folder' : 'file', deletedAt };
      await fs.writeFile(join(folder, 'entry.json'), JSON.stringify({ version: 1, ...entry }));
      try {
        await fs.rename(source, join(folder, 'item'));
      } catch (error) {
        await fs.rm(folder, { recursive: true, force: true });
        throw error;
      }
      return entry;
    });
  }

  /** What is in the trash, last deleted first. */
  list(): Promise<TrashEntry[]> {
    return this.serial(async () => {
      let ids: string[];
      try {
        ids = await fs.readdir(this.base);
      } catch {
        return [];
      }
      const entries = await Promise.all(ids.filter((id) => ID.test(id)).map((id) => this.entry(id)));
      return entries.filter((entry): entry is TrashEntry => entry !== null).sort((left, right) => right.deletedAt - left.deletedAt);
    });
  }

  /**
   * Moves an entry back; returns where it was and the path it got (its own, or a free one beside
   * it). `check` sees that path first and throws to refuse it.
   */
  restore(id: string, check: (path: string) => void = () => undefined): Promise<{ from: string; path: string }> {
    return this.serial(async () => {
      const entry = await this.entry(id);
      if (!entry) throw Object.assign(new Error('not in the trash'), { code: 'ENOENT' });
      const target = await this.freePath(entry.path);
      check(target);
      await fs.mkdir(dirname(this.hostPath(target)), { recursive: true });
      await fs.rename(join(this.base, id, 'item'), this.hostPath(target));
      await fs.rm(join(this.base, id), { recursive: true, force: true });
      return { from: entry.path, path: target };
    });
  }

  /** Deletes an entry for good (or every entry when `id` is null); returns the files that went, by entry and old path. */
  purge(id: string | null): Promise<{ id: string; path: string }[]> {
    return this.serial(async () => {
      const ids = id === null ? await this.ids() : ID.test(id) ? [id] : [];
      const gone: { id: string; path: string }[] = [];
      for (const each of ids) {
        const entry = await this.entry(each);
        if (entry) for (const path of await filesUnder(join(this.base, each, 'item'), entry.path)) gone.push({ id: each, path });
        await fs.rm(join(this.base, each), { recursive: true, force: true });
      }
      if (id === null) await fs.rm(this.base, { recursive: true, force: true });
      return gone;
    });
  }

  private async ids(): Promise<string[]> {
    try {
      return (await fs.readdir(this.base)).filter((id) => ID.test(id));
    } catch {
      return [];
    }
  }

  private async entry(id: string): Promise<TrashEntry | null> {
    if (!ID.test(id)) return null;
    try {
      const raw = JSON.parse(await fs.readFile(join(this.base, id, 'entry.json'), 'utf-8')) as Partial<TrashEntry>;
      await fs.lstat(join(this.base, id, 'item'));
      // Only a place inside the vault, outside Doku's folder: `entry.json` is a file anyone could edit.
      const path = typeof raw.path === 'string' ? normalizeVaultPath(raw.path) : null;
      if (!path || isDokuPath(path) || typeof raw.deletedAt !== 'number') return null;
      return { id, path, kind: raw.kind === 'folder' ? 'folder' : 'file', deletedAt: raw.deletedAt };
    } catch {
      return null;
    }
  }

  /** `path`, or `name (2).ext`, `name (3).ext`… beside it when something else took its place. */
  private async freePath(path: string): Promise<string> {
    const folder = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '';
    const name = basename(path);
    const ext = extname(name);
    const stem = ext ? name.slice(0, -ext.length) : name;
    for (let round = 1; ; round += 1) {
      const candidate = round === 1 ? path : `${folder}${stem} (${round})${ext}`;
      try {
        await fs.lstat(this.hostPath(candidate));
      } catch {
        return candidate;
      }
    }
  }

  private hostPath(path: string): string {
    return join(this.rootPath, ...path.split('/'));
  }

  private serial<T>(task: () => Promise<T>): Promise<T> {
    const guarded = () => assertOwnDokuFolder(this.rootPath, 'trash').then(task);
    const run = this.queue.then(guarded, guarded);
    this.queue = run.catch(() => undefined);
    return run;
  }
}

/** The files under `host` (itself when it is a file), named from `path`. */
async function filesUnder(host: string, path: string): Promise<string[]> {
  const stat = await fs.lstat(host).catch(() => null);
  if (!stat) return [];
  if (!stat.isDirectory()) return [path];
  const out: string[] = [];
  for (const entry of await fs.readdir(host)) out.push(...(await filesUnder(join(host, entry), `${path}/${entry}`)));
  return out;
}
