/**
 * Bench adapter for the K1 index (bundled on the fly by scripts/bench-index.cjs).
 * Measures, on one vault: cold build (no cache), reopen from the shard cache,
 * full-text search latency and the heap held by the index (PRD V2.4.2).
 */
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { IndexBuilder } from '../../packages/infrastructure/src/index/IndexBuilder';

const QUERIES = ['project', 'research decision', 'vault ind', 'note', 'summary archive', 'tag'];

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function heapMb(): number {
  (globalThis as { gc?: () => void }).gc?.();
  return process.memoryUsage().heapUsed / 1024 / 1024;
}

export async function measure(rootDir: string) {
  await fs.rm(join(rootDir, '.doku'), { recursive: true, force: true });
  const heapBefore = heapMb();

  let start = performance.now();
  const cold = new IndexBuilder(rootDir, { saveDelayMs: 0 });
  await cold.build();
  const coldMs = performance.now() - start;
  await cold.flush();
  const notes = cold.index.size;
  const memoryMb = heapMb() - heapBefore;

  const searchTimes: number[] = [];
  for (let round = 0; round < 5; round += 1) {
    for (const query of QUERIES) {
      const t = performance.now();
      cold.index.search(query, 50);
      searchTimes.push(performance.now() - t);
    }
  }
  cold.dispose();

  start = performance.now();
  const reopen = new IndexBuilder(rootDir, { saveDelayMs: 60_000 });
  const result = await reopen.build();
  const reopenMs = performance.now() - start;
  reopen.dispose();
  if (result.source !== 'cache') throw new Error('Reopen did not use the shard cache');

  return {
    notes,
    coldMs: Math.round(coldMs),
    reopenMs: Math.round(reopenMs),
    searchMedianMs: Number(median(searchTimes).toFixed(2)),
    searchMaxMs: Number(Math.max(...searchTimes).toFixed(2)),
    memoryMb: Math.round(memoryMb),
  };
}
