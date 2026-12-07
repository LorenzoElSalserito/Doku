/**
 * File-system watcher of a vault (PRD V2.4.1; PLAN K1.2).
 *
 * Owns: one recursive `fs.watch` on the root, the exclusion filter, and a
 * 150 ms debounce that coalesces every event of a burst into one batch of
 * unique vault-relative paths (a rename arrives as old + new path).
 * Exposes: `start()`, `close()`, the `onBatch` callback.
 * Does not: stat or read files (IndexBuilder decides what each path means).
 */
import { watch, type FSWatcher } from 'node:fs';
import { DEFAULT_EXCLUDED_DIRS, isExcludedPath } from '../index/vaultScanner.js';

const WATCH_DEBOUNCE_MS = 150;

export class VaultWatcher {
  private watcher: FSWatcher | null = null;
  private readonly pending = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly root: string,
    private readonly onBatch: (paths: string[]) => void,
    private readonly excluded: readonly string[] = DEFAULT_EXCLUDED_DIRS,
  ) {}

  start(): void {
    if (this.watcher) return;
    this.watcher = watch(this.root, { recursive: true, persistent: false }, (_event, name) => {
      if (name) this.push(String(name));
    });
    // Without a listener an `error` event would crash the process.
    this.watcher.on('error', () => undefined);
  }

  /** Queues one host-relative path from an event; exposed for tests. */
  push(relativeHostPath: string): void {
    const path = relativeHostPath.split('\\').join('/');
    if (!path || isExcludedPath(path, this.excluded)) return;
    this.pending.add(path);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), WATCH_DEBOUNCE_MS);
  }

  close(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.pending.clear();
    this.watcher?.close();
    this.watcher = null;
  }

  private flush(): void {
    this.timer = null;
    if (this.pending.size === 0) return;
    const batch = [...this.pending].sort();
    this.pending.clear();
    this.onBatch(batch);
  }
}
