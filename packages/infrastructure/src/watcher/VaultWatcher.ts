/**
 * File-system watcher of a vault (PRD V2.4.1; PLAN K1.2).
 *
 * Owns: the watch on the root and everything below it, the exclusion filter,
 * and a 150 ms debounce that coalesces every event of a burst into one batch
 * of unique vault-relative paths (a rename arrives as old + new path).
 * Exposes: `start()`, `close()`, the `onBatch` callback.
 * Does not: read files (IndexBuilder decides what each path means).
 */
import { lstatSync, readdirSync, watch, type FSWatcher } from 'node:fs';
import { basename, join } from 'node:path';
import { DEFAULT_EXCLUDED_DIRS, isExcludedPath } from '../index/vaultScanner.js';

const WATCH_DEBOUNCE_MS = 150;

/** The copy Doku writes before renaming it over the file: only the file itself is news. */
const OWN_TEMPORARY = /\.doku-tmp-\d+-\d+$/;

export class VaultWatcher {
  /** By vault-relative folder, `''` for the root: one per folder on Linux, elsewhere only the root. */
  private readonly watchers = new Map<string, FSWatcher>();
  private readonly pending = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly root: string,
    private readonly onBatch: (paths: string[]) => void,
    private readonly excluded: readonly string[] = DEFAULT_EXCLUDED_DIRS,
  ) {}

  start(): void {
    if (this.watchers.size > 0) return;
    // On Linux Node's own recursive watch follows each file: once another file takes its place (a
    // save through a temporary copy), it hears nothing more of that name. A folder hears them all.
    if (process.platform === 'linux') this.watchFolder('', false);
    else this.listen('', true, (_event, name) => this.push(name));
  }

  /** Queues one host-relative path from an event; exposed for tests. */
  push(relativeHostPath: string): void {
    const path = relativeHostPath.split('\\').join('/');
    if (!path || isExcludedPath(path, this.excluded) || OWN_TEMPORARY.test(path)) return;
    this.pending.add(path);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), WATCH_DEBOUNCE_MS);
  }

  close(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.pending.clear();
    for (const watcher of this.watchers.values()) watcher.close();
    this.watchers.clear();
  }

  private listen(folder: string, recursive: boolean, onEvent: (event: string, name: string) => void): void {
    const watcher = watch(join(this.root, folder), { recursive, persistent: false }, (event, name) => {
      if (name && this.watchers.get(folder) === watcher) onEvent(event, String(name));
    });
    // Without a listener an `error` event would crash the process.
    watcher.on('error', () => undefined);
    this.watchers.set(folder, watcher);
  }

  /**
   * Watches `folder` and the ones below it. Watched before it is read, so nothing falls in between.
   * What a folder that has just appeared (`isNew`) already holds is news too.
   */
  private watchFolder(folder: string, isNew: boolean): void {
    this.listen(folder, false, (event, name) => {
      // A folder also reports its own end, under its own name: the folder above says the same.
      if (folder && name === basename(folder) && !this.isFolder(folder)) return;
      const path = folder ? `${folder}/${name}` : name;
      if (event === 'rename') this.follow(path);
      this.push(path);
    });
    for (const entry of readdirSync(join(this.root, folder), { withFileTypes: true })) {
      const path = folder ? `${folder}/${entry.name}` : entry.name;
      if (isNew) this.push(path);
      if (entry.isDirectory()) this.watchBelow(path, isNew);
    }
  }

  /** Something appeared, moved or went away at `path`: drops what was watched there, watches the folder that is there now. */
  private follow(path: string): void {
    for (const [folder, watcher] of this.watchers) {
      if (folder !== path && !folder.startsWith(`${path}/`)) continue;
      watcher.close();
      this.watchers.delete(folder);
    }
    if (this.isFolder(path)) this.watchBelow(path, true);
  }

  private watchBelow(path: string, isNew: boolean): void {
    if (isExcludedPath(path, this.excluded) || this.excluded.includes(basename(path))) return;
    try {
      this.watchFolder(path, isNew);
    } catch {
      // Gone again, unreadable, or past the system's limit of watches: this folder is not live, the others are.
    }
  }

  /** As in the scan, a symbolic link is not followed: it could lead outside the vault. */
  private isFolder(path: string): boolean {
    return lstatSync(join(this.root, path), { throwIfNoEntry: false })?.isDirectory() ?? false;
  }

  private flush(): void {
    this.timer = null;
    if (this.pending.size === 0) return;
    const batch = [...this.pending].sort();
    this.pending.clear();
    this.onBatch(batch);
  }
}
