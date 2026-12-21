/**
 * Versions of the notes of a vault (PRD V2.16): `.doku/versions/<key>/<time>-<hash>.md`,
 * one folder a note (the key comes from its path; `note.json` says which note, and which versions a
 * restore replaced: those skip the thinning). A version is kept only when it differs from the newest
 * one, and every write prunes the folder with the history policy. Writes are atomic and run one
 * after the other.
 */
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { snapshotsToPrune, type HistoryLimits } from '@doku/domain';
import { assertOwnDokuFolder } from './dokuFolder.js';

export interface NoteVersion {
  id: string;
  /** When it was kept (ms since the epoch). */
  time: number;
  /** Size in bytes. */
  size: number;
}

/** Larger than any note Doku makes a version of (`MAX_NEW_NOTE_LENGTH` characters of UTF-8). */
const MAX_VERSION_BYTES = 80 * 1024 * 1024;
const VERSION_NAME = /^(\d{8}T\d{9}Z)-([0-9a-f]{12})\.md$/;

/** `20261219T031500123Z`: sortable, and safe in a file name on every system. */
function stampOf(time: number): string {
  return new Date(time).toISOString().replace(/[-:.]/g, '');
}

function timeOf(stamp: string): number {
  const iso = `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(9, 11)}:${stamp.slice(11, 13)}:${stamp.slice(13, 15)}.${stamp.slice(15, 18)}Z`;
  return Date.parse(iso);
}

function contentHash(content: string): string {
  return createHash('sha256').update(content).digest('hex').slice(0, 12);
}

export class HistoryStore {
  private readonly base: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly rootPath: string,
    private readonly limits: () => Promise<HistoryLimits>,
    private readonly now: () => number = Date.now,
  ) {
    // Apart from `.doku/history/`, which holds the copies taken before an operation rewrites files.
    this.base = join(rootPath, '.doku', 'versions');
  }

  /**
   * Keeps `content` as a version of `path` unless the newest version is the same; returns it, or
   * null. With `keep` (the text a restore replaces) that version also skips the thinning.
   */
  record(path: string, content: string, keep = false): Promise<NoteVersion | null> {
    return this.serial(async () => {
      const folder = await this.ownFolderOf(path);
      const versions = await this.versionsIn(folder);
      const kept = await this.keptIn(folder);
      const hash = contentHash(content);
      const same = versions[0]?.id.endsWith(`-${hash}`) ? versions[0] : null;
      if (same && (!keep || kept.has(same.id))) return null;
      let version = same;
      if (!version) {
        let time = this.now();
        if (versions[0] && time <= versions[0].time) time = versions[0].time + 1;
        const id = `${stampOf(time)}-${hash}`;
        await fs.mkdir(folder, { recursive: true });
        await this.writeAtomic(join(folder, `${id}.md`), content);
        version = { id, time, size: Buffer.byteLength(content) };
        versions.unshift(version);
      }
      if (keep) kept.add(version.id);
      const stamps = versions.map((item) => ({ ...item, kept: kept.has(item.id) }));
      const pruned = snapshotsToPrune(stamps, this.now(), await this.limits());
      await Promise.all(pruned.map((old) => fs.rm(join(folder, `${old}.md`), { force: true })));
      for (const old of pruned) kept.delete(old);
      await this.writeNote(folder, path, kept);
      return same ? null : version;
    });
  }

  /** The versions of `path`, newest first. */
  list(path: string): Promise<NoteVersion[]> {
    return this.serial(async () => this.versionsIn(await this.ownFolderOf(path)));
  }

  /** The text of one version; throws ENOENT when it is not there. */
  read(path: string, id: string): Promise<string> {
    const missing = () => Object.assign(new Error('no such version'), { code: 'ENOENT' });
    if (!VERSION_NAME.test(`${id}.md`)) return Promise.reject(missing());
    return assertOwnDokuFolder(this.rootPath, 'versions').then(async () => {
      const file = join(await this.ownFolderOf(path), `${id}.md`);
      const stat = await fs.lstat(file);
      if (!stat.isFile() || stat.size > MAX_VERSION_BYTES) throw missing();
      return fs.readFile(file, 'utf-8');
    });
  }

  /** Deletes every version of `path` (a note deleted for good). */
  forget(path: string): Promise<void> {
    return this.serial(() => fs.rm(this.folderOf(path), { recursive: true, force: true }));
  }

  /** The versions follow a note that was renamed or moved (merged when the new path has some). */
  moved(from: string, to: string): Promise<void> {
    return this.serial(async () => {
      const source = await this.ownFolderOf(from);
      if ((await this.versionsIn(source)).length === 0) return;
      const target = await this.ownFolderOf(to);
      const kept = new Set([...(await this.keptIn(source)), ...(await this.keptIn(target))]);
      await fs.mkdir(target, { recursive: true });
      for (const name of await fs.readdir(source)) {
        if (VERSION_NAME.test(name)) await fs.rename(join(source, name), join(target, name));
      }
      await this.writeNote(target, to, kept);
      await fs.rm(source, { recursive: true, force: true });
    });
  }

  /**
   * The folder of a note's versions, refused (EPERM) when something other than a folder sits there:
   * its name is easy to work out, and a vault could ship it as a link to a folder anywhere.
   */
  private async ownFolderOf(path: string): Promise<string> {
    const folder = this.folderOf(path);
    const stat = await fs.lstat(folder).catch(() => null);
    if (stat && (stat.isSymbolicLink() || !stat.isDirectory())) throw Object.assign(new Error(`${folder} is not a folder of this vault`), { code: 'EPERM' });
    return folder;
  }

  private folderOf(path: string): string {
    return join(this.base, createHash('sha256').update(path).digest('hex').slice(0, 16));
  }

  /** The versions a restore replaced, from `note.json`. */
  private async keptIn(folder: string): Promise<Set<string>> {
    try {
      const note = JSON.parse(await fs.readFile(join(folder, 'note.json'), 'utf-8')) as { kept?: unknown };
      return new Set(Array.isArray(note.kept) ? note.kept.filter((id): id is string => typeof id === 'string' && VERSION_NAME.test(`${id}.md`)) : []);
    } catch {
      return new Set();
    }
  }

  /** Writes `note.json`; the folder exists already (it holds a version). */
  private async writeNote(folder: string, path: string, kept: ReadonlySet<string>): Promise<void> {
    await this.writeAtomic(join(folder, 'note.json'), JSON.stringify({ version: 1, path, kept: [...kept].sort() }));
  }

  private async versionsIn(folder: string): Promise<NoteVersion[]> {
    let names: string[];
    try {
      names = await fs.readdir(folder);
    } catch {
      return [];
    }
    const versions = await Promise.all(
      names.flatMap((name) => {
        const match = VERSION_NAME.exec(name);
        if (!match) return [];
        // lstat: only files Doku wrote count, not a link planted in `.doku` (to /dev/zero, to a private file).
        return [
          fs.lstat(join(folder, name)).then(
            (stat) => (stat.isFile() && stat.size <= MAX_VERSION_BYTES ? { id: name.slice(0, -3), time: timeOf(match[1]!), size: stat.size } : null),
            () => null,
          ),
        ];
      }),
    );
    return versions.filter((version): version is NoteVersion => version !== null).sort((left, right) => right.time - left.time);
  }

  private async writeAtomic(file: string, content: string): Promise<void> {
    const temp = `${file}.${randomUUID()}.tmp`;
    const handle = await fs.open(temp, 'w');
    try {
      await handle.writeFile(content, 'utf-8');
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fs.rename(temp, file);
  }

  private serial<T>(task: () => Promise<T>): Promise<T> {
    const guarded = () => assertOwnDokuFolder(this.rootPath, 'versions').then(task);
    const run = this.queue.then(guarded, guarded);
    this.queue = run.catch(() => undefined);
    return run;
  }
}
