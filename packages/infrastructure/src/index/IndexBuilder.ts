/**
 * Builds and keeps the vault index current (PRD V2.4.1, V2.4.2; PLAN K1.2).
 *
 * Owns: the first pass (cache load + reconciliation, or a full scan), the
 * incremental updates fed by the watcher, and the debounced cache save.
 * Exposes: `build()`, `applyChanges(paths)`, `flush()`, and progress through
 * the `onProgress` callback.
 * Does not: watch the disk (VaultWatcher) or talk IPC (VaultService).
 */
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import type { VaultChange } from '@doku/application';
import { IndexStore } from './IndexStore.js';
import { buildNoteRecord, hashContent, type NoteRecord } from './noteRecord.js';
import { VaultIndex } from './VaultIndex.js';
import { DEFAULT_EXCLUDED_DIRS, isExcludedPath, isMarkdownFile, scanVault } from './vaultScanner.js';

export interface BuildProgress {
  indexedNotes: number;
  totalNotes: number;
}

export interface BuildResult {
  source: 'scan' | 'cache';
  durationMs: number;
  parsed: number;
  removed: number;
}

export interface IndexBuilderOptions {
  store?: IndexStore | null;
  excluded?: readonly string[];
  onProgress?: (progress: BuildProgress) => void;
  /** Delay before changed records are written to the cache. */
  saveDelayMs?: number;
}

const PROGRESS_EVERY = 100;
/** Parallel file reads during a pass. */
const CONCURRENCY = 32;

export class IndexBuilder {
  readonly index = new VaultIndex();
  private readonly store: IndexStore | null;
  private readonly excluded: readonly string[];
  private readonly onProgress: (progress: BuildProgress) => void;
  private readonly saveDelayMs: number;
  private readonly dirty = new Set<string>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private saving: Promise<void> = Promise.resolve();
  private fullSavePending = false;

  constructor(
    readonly root: string,
    options: IndexBuilderOptions = {},
  ) {
    this.store = options.store === undefined ? new IndexStore(root) : options.store;
    this.excluded = options.excluded ?? DEFAULT_EXCLUDED_DIRS;
    this.onProgress = options.onProgress ?? (() => undefined);
    this.saveDelayMs = options.saveDelayMs ?? 1000;
  }

  /** First pass: reuse a compatible cache, then reparse only what changed. */
  async build(): Promise<BuildResult> {
    const start = performance.now();
    const cached = this.store ? await this.store.load() : null;
    this.index.clear();
    if (cached) {
      for (const record of cached) this.index.upsert(record);
    }

    const files = await scanVault(this.root, this.excluded);
    const seen = new Set<string>();
    const toParse: typeof files = [];
    for (const file of files) {
      seen.add(file.path);
      const record = this.index.get(file.path);
      if (!record || record.mtimeMs !== file.mtimeMs || record.size !== file.size) {
        toParse.push(file);
      }
    }
    let removed = 0;
    for (const path of [...this.index.paths()]) {
      if (!seen.has(path)) {
        this.index.remove(path);
        removed += 1;
      }
    }

    const total = files.length;
    let done = total - toParse.length;
    this.onProgress({ indexedNotes: done, totalNotes: total });
    let parsed = 0;
    for (let i = 0; i < toParse.length; i += CONCURRENCY) {
      const batch = toParse.slice(i, i + CONCURRENCY);
      const records = await Promise.all(batch.map((file) => this.readRecord(file.path)));
      for (const record of records) {
        if (record) {
          this.index.upsert(record);
          parsed += 1;
        }
      }
      const before = done;
      done += batch.length;
      if (Math.floor(before / PROGRESS_EVERY) !== Math.floor(done / PROGRESS_EVERY) || done === total) {
        this.onProgress({ indexedNotes: done, totalNotes: total });
      }
      // Let IPC and timers run between batches: the process stays responsive.
      await new Promise((resolve) => setImmediate(resolve));
    }

    if (!cached || parsed > 0 || removed > 0) {
      this.fullSavePending = true;
      this.scheduleSave();
    }
    return {
      source: cached ? 'cache' : 'scan',
      durationMs: performance.now() - start,
      parsed,
      removed,
    };
  }

  /**
   * Re-reads the given vault-relative paths (files or folders) after a disk
   * event and updates the index. Returns what actually changed.
   */
  async applyChanges(paths: Iterable<string>): Promise<VaultChange> {
    const change: VaultChange = { added: [], changed: [], removed: [] };
    for (const path of new Set(paths)) {
      if (!path || isExcludedPath(path, this.excluded)) continue;
      let stat;
      try {
        // As in the scan, a symbolic link is not followed: it could lead outside the vault.
        stat = await fs.lstat(join(this.root, path));
      } catch {
        stat = null;
      }
      if (stat?.isDirectory()) {
        await this.reconcileFolder(path, change);
        continue;
      }
      if (!stat || !stat.isFile() || !isMarkdownFile(path)) {
        // Gone, or a folder that disappeared: drop the note and anything below it.
        const prefix = `${path}/`;
        for (const known of [...this.index.paths()]) {
          if (known === path || known.startsWith(prefix)) {
            this.index.remove(known);
            this.dirty.add(known);
            change.removed.push(known);
          }
        }
        continue;
      }
      const existing = this.index.get(path);
      if (existing && existing.mtimeMs === stat.mtimeMs && existing.size === stat.size) continue;
      const record = await this.readRecord(path, existing);
      if (!record) continue;
      this.index.upsert(record);
      // Touched but identical content only refreshes the stat: not a change.
      if (record.hash !== existing?.hash) (existing ? change.changed : change.added).push(path);
      this.dirty.add(path);
    }
    if (this.dirty.size > 0) this.scheduleSave();
    return change;
  }

  /** Writes pending cache changes now (on close). */
  async flush(): Promise<void> {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    await this.save();
  }

  dispose(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
  }

  private async reconcileFolder(folder: string, change: VaultChange): Promise<void> {
    const files = await scanVault(join(this.root, folder), this.excluded);
    const present = new Set(files.map((file) => `${folder}/${file.path}`));
    const prefix = `${folder}/`;
    for (const known of [...this.index.paths()]) {
      if (known.startsWith(prefix) && !present.has(known)) {
        this.index.remove(known);
        this.dirty.add(known);
        change.removed.push(known);
      }
    }
    for (const path of present) {
      const sub = await this.applyChanges([path]);
      change.added.push(...sub.added);
      change.changed.push(...sub.changed);
    }
  }

  private async readRecord(path: string, existing?: NoteRecord): Promise<NoteRecord | null> {
    const hostPath = join(this.root, path);
    try {
      const [content, stat] = await Promise.all([fs.readFile(hostPath, 'utf-8'), fs.stat(hostPath)]);
      if (existing && existing.hash === hashContent(content)) {
        return { ...existing, mtimeMs: stat.mtimeMs, size: stat.size };
      }
      return buildNoteRecord(path, content, { mtimeMs: stat.mtimeMs, size: stat.size });
    } catch {
      return null; // vanished or unreadable between scan and read
    }
  }

  private scheduleSave(): void {
    if (!this.store) return;
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.save();
    }, this.saveDelayMs);
  }

  private save(): Promise<void> {
    const store = this.store;
    if (!store) return Promise.resolve();
    this.saving = this.saving.then(async () => {
      const full = this.fullSavePending;
      if (!full && this.dirty.size === 0) return;
      const dirty = full ? null : [...this.dirty];
      this.fullSavePending = false;
      this.dirty.clear();
      try {
        await store.save(this.index.values(), dirty);
      } catch {
        // Read-only vault or full disk: the index still works from memory.
      }
    });
    return this.saving;
  }
}
