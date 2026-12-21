import type { NoteSummary } from '@doku/application';

/** Most notes the index lists at once. */
const PAGE = 10_000;

/** Every note of the index, asked for a page at a time. */
export async function listAllNotes(): Promise<NoteSummary[]> {
  const notes: NoteSummary[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const batch = await window.doku.index.listNotes({ limit: PAGE, offset });
    notes.push(...batch);
    if (batch.length < PAGE) return notes;
  }
}
