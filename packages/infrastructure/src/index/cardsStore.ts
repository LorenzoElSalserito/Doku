/**
 * Review state of the flashcards (PRD V2.12): `.doku/cards.json` in the
 * vault, never the notes. Read with its schema; a file that does not pass
 * it is kept aside as `cards.json.bad-<time>` and only its valid entries are
 * kept (none when it is not JSON), so one broken entry never costs the
 * others. Writes are atomic (temp file, fsync, rename) and run one after the
 * other.
 */
import { promises as fs } from 'node:fs';
import { dirname, join } from 'node:path';
import { EMPTY_CARDS_STATE, type CardsState } from '@doku/domain';
import { CardsFileSchema } from '@doku/schemas';

/** The entries of a file that failed its schema which still pass it one by one: one bad card does not cost the others. */
function salvage(json: unknown): CardsState {
  const file = (json && typeof json === 'object' ? json : {}) as { cards?: unknown; archived?: unknown };
  type Check<T> = { safeParse: (value: unknown) => { success: true; data: T } | { success: false } };
  const keep = <T>(entries: unknown, schema: Check<T>): Record<string, T> => {
    const out: Record<string, T> = {};
    if (!entries || typeof entries !== 'object') return out;
    for (const [id, value] of Object.entries(entries)) {
      const entry = schema.safeParse(value);
      if (entry.success && CardsFileSchema.shape.cards.keySchema.safeParse(id).success) out[id] = entry.data;
    }
    return out;
  };
  return {
    version: 1,
    cards: keep(file.cards, CardsFileSchema.shape.cards.valueSchema),
    archived: keep(file.archived, CardsFileSchema.shape.archived.valueSchema),
  };
}

export class CardsStore {
  private readonly file: string;
  private queue: Promise<unknown> = Promise.resolve();
  /** Set by a file from a newer Doku (a later `version`): it is read as empty and never overwritten. */
  private foreign = false;

  constructor(rootPath: string) {
    this.file = join(rootPath, '.doku', 'cards.json');
  }

  /** The saved state; the empty state when there is no file or it could not be read. */
  read(): Promise<CardsState> {
    return this.serial(() => this.load());
  }

  /** Reads the state, lets `change` return a new one, and saves it unless it is the same object. */
  update(change: (state: CardsState) => CardsState): Promise<CardsState> {
    return this.serial(async () => {
      const current = await this.load();
      const next = change(current);
      if (next !== current) await this.save(next);
      return next;
    });
  }

  private serial<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async load(): Promise<CardsState> {
    this.foreign = false;
    let raw: string;
    try {
      raw = await fs.readFile(this.file, 'utf-8');
    } catch {
      return EMPTY_CARDS_STATE;
    }
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      json = null;
    }
    const parsed = CardsFileSchema.safeParse(json);
    if (parsed.success) return parsed.data;
    const version = (json as { version?: unknown } | null)?.version;
    if (typeof version === 'number' && version > 1) {
      this.foreign = true;
      return EMPTY_CARDS_STATE;
    }
    // A copy aside, then the kept entries over the file: if that write fails, the file stays as it was.
    await fs.copyFile(this.file, `${this.file}.bad-${new Date().toISOString().replace(/[:.]/g, '-')}`).catch(() => undefined);
    const kept = salvage(json);
    await this.save(kept).catch(() => undefined);
    return kept;
  }

  private async save(state: CardsState): Promise<void> {
    // Answers are refused, not lost in silence: the review says they could not be saved.
    if (this.foreign) throw new Error('cards.json was written by a newer version of Doku');
    await fs.mkdir(dirname(this.file), { recursive: true });
    const temp = `${this.file}.tmp-${process.pid}-${Date.now()}`;
    try {
      const handle = await fs.open(temp, 'w');
      try {
        await handle.writeFile(`${JSON.stringify(state, null, 2)}\n`, 'utf-8');
        await handle.sync();
      } finally {
        await handle.close();
      }
      await fs.rename(temp, this.file);
    } catch (error) {
      await fs.rm(temp, { force: true }).catch(() => undefined);
      throw error;
    }
  }
}
