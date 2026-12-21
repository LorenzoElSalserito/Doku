import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mapLimited } from '../concurrency.js';
import { VaultService } from './VaultService.js';

describe('mapLimited', () => {
  it('keeps the order of the items and never runs more than the limit at once', async () => {
    let running = 0;
    let peak = 0;
    const out = await mapLimited([5, 1, 4, 2, 3, 0], 2, async (value) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, value));
      running -= 1;
      return value * 10;
    });
    expect(out).toEqual([50, 10, 40, 20, 30, 0]);
    expect(peak).toBe(2);
    expect(await mapLimited([], 4, async () => 1)).toEqual([]);
  });
});

/** Queries asked together on a vault whose notes are not parsed yet. */
describe('VaultService queries on a cold vault', () => {
  let root: string;
  let service: VaultService;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'doku-query-cold-'));
    for (let index = 0; index < 120; index += 1) {
      await fs.writeFile(join(root, `Note ${index}.md`), `---\nstatus: ${index % 2 ? 'open' : 'closed'}\nrank: ${index}\n---\n# Note ${index}\n`, 'utf-8');
    }
    service = new VaultService({ watch: false, useCache: false });
    await (await service.open(root)).ready;
  });

  afterEach(async () => {
    await service.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('reads each note once for all of them, and answers each in order', async () => {
    const reads = vi.spyOn(service as unknown as { readNote: (path: string) => Promise<string> }, 'readNote');
    const ask = (status: string) =>
      service.query({ syntax: 'doku', text: `where: status = ${status}\nsort: [rank asc]\nview: table`, weekStart: 1 });
    const [open, closed, again] = await Promise.all([ask('open'), ask('closed'), ask('open')]);
    expect(reads).toHaveBeenCalledTimes(120);
    const ranks = (response: typeof open) => (response.ok ? response.rows.map((row) => row.values.rank) : null);
    expect(ranks(open)).toEqual(Array.from({ length: 60 }, (_, index) => index * 2 + 1));
    expect(ranks(closed)).toEqual(Array.from({ length: 60 }, (_, index) => index * 2));
    expect(ranks(again)).toEqual(ranks(open));
  });
});
