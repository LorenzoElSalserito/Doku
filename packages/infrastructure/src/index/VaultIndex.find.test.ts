import { parseSearchQuery } from '@doku/domain';
import { describe, expect, it } from 'vitest';
import { buildNoteRecord } from './noteRecord.js';
import { VaultIndex } from './VaultIndex.js';

/** TR-SR-02: first results in under 50 ms on 10 000 notes. */
describe('VaultIndex.find on 10 000 notes', () => {
  const words = [
    'alfa',
    'beta',
    'gamma',
    'delta',
    'budget',
    'riunione',
    'progetto',
    'diario',
    'nota',
    'idea',
  ];
  const index = new VaultIndex();
  for (let i = 0; i < 10_000; i += 1) {
    // Six of the ten words per note, so exclusions leave something.
    const body = Array.from({ length: 120 }, (_, k) => words[(i + (k % 6)) % words.length]).join(
      ' ',
    );
    const tag = i % 10 === 0 ? '#lavoro' : '#casa';
    const source = `---\nstato: ${i % 3 === 0 ? 'aperto' : 'chiuso'}\n---\n# Nota ${i}\n\n${body} ${tag}\n- [ ] compito ${i}\n`;
    index.upsert(
      buildNoteRecord(`cartella${i % 50}/nota-${i}.md`, source, {
        mtimeMs: i,
        size: source.length,
      }),
    );
  }

  it.each([
    'budget',
    'budget riun',
    'progetto -diario',
    'tag:lavoro budget',
    'path:cartella7 prop:stato=aperto',
    'task:todo',
  ])('answers "%s" in under 50 ms', (raw) => {
    const query = parseSearchQuery(raw);
    // Median of five runs after a warm-up, so one GC pause does not decide.
    index.find(query, 50);
    const times: number[] = [];
    let hits = 0;
    for (let run = 0; run < 5; run += 1) {
      const start = performance.now();
      hits = index.find(query, 50).length;
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    expect(hits).toBeGreaterThan(0);
    expect(times[2]).toBeLessThan(50);
  });
});
