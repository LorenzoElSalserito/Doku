/**
 * Shard cache of the index in `<vault>/.doku/index/` (PRD V2.3.1, V2.4.1).
 *
 * Owns: reading and writing `manifest.json` and `shard-XX.json`.
 * Exposes: `load()` (records of a compatible cache, or null) and
 * `save(records, dirtyPaths)` which rewrites only the shards that changed.
 * Does not: decide what is stale (IndexBuilder compares mtime/size/hash).
 * The cache is never the source of truth: a missing, corrupt or older cache
 * is ignored and rebuilt from the notes.
 */
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import type { NoteRecord } from './noteRecord.js';

/** Bump when `NoteRecord` or the parser output changes shape or meaning. */
/** 2: records keep their open tasks (Agenda). 3: saved views (`queryOnly`). */
export const INDEX_SCHEMA_VERSION = 3;
const SHARD_COUNT = 16;

interface Manifest {
  schemaVersion: number;
  shardCount: number;
  savedAt: string;
}

interface Shard {
  schemaVersion: number;
  records: NoteRecord[];
}

function shardOf(path: string): number {
  // FNV-1a, stable across runs and platforms.
  let hash = 0x811c9dc5;
  for (let i = 0; i < path.length; i += 1) {
    hash ^= path.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % SHARD_COUNT;
}

export class IndexStore {
  readonly dir: string;

  constructor(
    vaultRoot: string,
    /** Another process owns the cache: it is read, never written. */
    private readonly readOnly = false,
  ) {
    this.dir = join(vaultRoot, '.doku', 'index');
  }

  /** Records of a cache written by this schema version, or null. */
  async load(): Promise<NoteRecord[] | null> {
    const manifest = await readJson<Manifest>(join(this.dir, 'manifest.json'));
    if (
      !manifest ||
      manifest.schemaVersion !== INDEX_SCHEMA_VERSION ||
      manifest.shardCount !== SHARD_COUNT
    ) {
      return null;
    }
    const shards = await Promise.all(
      Array.from({ length: SHARD_COUNT }, (_, i) => readJson<Shard>(this.shardPath(i))),
    );
    const records: NoteRecord[] = [];
    for (const shard of shards) {
      if (!shard) continue;
      if (shard.schemaVersion !== INDEX_SCHEMA_VERSION || !Array.isArray(shard.records)) {
        return null;
      }
      records.push(...shard.records);
    }
    return records;
  }

  /**
   * Writes the shards holding any of `dirtyPaths` (all shards when null) and
   * the manifest. Each file goes through a temp file and a rename.
   */
  async save(records: Iterable<NoteRecord>, dirtyPaths: Iterable<string> | null): Promise<void> {
    if (this.readOnly) return;
    const dirty = new Set<number>();
    if (dirtyPaths === null) {
      for (let i = 0; i < SHARD_COUNT; i += 1) dirty.add(i);
    } else {
      for (const path of dirtyPaths) dirty.add(shardOf(path));
    }
    if (dirty.size === 0) return;

    const buckets = new Map<number, NoteRecord[]>();
    for (const index of dirty) buckets.set(index, []);
    for (const record of records) buckets.get(shardOf(record.path))?.push(record);

    await fs.mkdir(this.dir, { recursive: true });
    for (const [index, bucket] of buckets) {
      await writeAtomic(this.shardPath(index), {
        schemaVersion: INDEX_SCHEMA_VERSION,
        records: bucket,
      } satisfies Shard);
    }
    await writeAtomic(join(this.dir, 'manifest.json'), {
      schemaVersion: INDEX_SCHEMA_VERSION,
      shardCount: SHARD_COUNT,
      savedAt: new Date().toISOString(),
    } satisfies Manifest);
  }

  private shardPath(index: number): string {
    return join(this.dir, `shard-${String(index).padStart(2, '0')}.json`);
  }
}

async function readJson<T>(path: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(path, 'utf-8')) as T;
  } catch {
    return null;
  }
}

async function writeAtomic(path: string, value: unknown): Promise<void> {
  const temp = `${path}.tmp-${process.pid}`;
  await fs.writeFile(temp, JSON.stringify(value), 'utf-8');
  await fs.rename(temp, path);
}
