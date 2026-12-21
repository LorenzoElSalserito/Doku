/**
 * Where the PDF highlights sit on their pages (PRD V2.15): `.doku/pdf-annotations.json` in the
 * vault, by PDF path. Read with its schema; a file that does not pass it is kept aside as
 * `pdf-annotations.json.bad-<time>` and only the highlights that still pass are kept, so one bad
 * entry never costs the others. Writes are atomic (temp file, fsync, rename) and run one after the
 * other. A file from a newer Doku is read as empty and never overwritten.
 */
import { promises as fs } from 'node:fs';
import { dirname, join } from 'node:path';
import { PdfAnnotationsFileSchema, PdfHighlightSchema, VaultRelativePathSchema, type PdfAnnotationsFile } from '@doku/schemas';

const EMPTY: PdfAnnotationsFile = { version: 1, pdfs: {} };
/** As many as the file schema takes for one PDF. */
/** The schema's limit of highlights kept for one PDF. */
export const MAX_HIGHLIGHTS_PER_PDF = 20_000;

function salvage(json: unknown): PdfAnnotationsFile {
  const pdfs = (json && typeof json === 'object' ? (json as { pdfs?: unknown }).pdfs : null) ?? {};
  const out: PdfAnnotationsFile = { version: 1, pdfs: {} };
  if (typeof pdfs !== 'object') return out;
  for (const [path, list] of Object.entries(pdfs as Record<string, unknown>)) {
    if (!Array.isArray(list) || !VaultRelativePathSchema.safeParse(path).success) continue;
    const kept = list.flatMap((entry) => {
      const parsed = PdfHighlightSchema.safeParse(entry);
      return parsed.success ? [parsed.data] : [];
    });
    if (kept.length > 0) out.pdfs[path] = kept.slice(-MAX_HIGHLIGHTS_PER_PDF);
  }
  return out;
}

export class PdfAnnotationsStore {
  private readonly file: string;
  private queue: Promise<unknown> = Promise.resolve();
  private foreign = false;

  constructor(rootPath: string) {
    this.file = join(rootPath, '.doku', 'pdf-annotations.json');
  }

  read(): Promise<PdfAnnotationsFile> {
    return this.serial(() => this.load());
  }

  /** Reads the file, lets `change` return a new state, and saves it unless it is the same object. */
  update(change: (state: PdfAnnotationsFile) => PdfAnnotationsFile): Promise<PdfAnnotationsFile> {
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

  private async load(): Promise<PdfAnnotationsFile> {
    this.foreign = false;
    let raw: string;
    try {
      raw = await fs.readFile(this.file, 'utf-8');
    } catch {
      return EMPTY;
    }
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      json = null;
    }
    const parsed = PdfAnnotationsFileSchema.safeParse(json);
    if (parsed.success) return parsed.data;
    const version = (json as { version?: unknown } | null)?.version;
    if (typeof version === 'number' && version > 1) {
      this.foreign = true;
      return EMPTY;
    }
    await fs.copyFile(this.file, `${this.file}.bad-${new Date().toISOString().replace(/[:.]/g, '-')}`).catch(() => undefined);
    const kept = salvage(json);
    await this.save(kept).catch(() => undefined);
    return kept;
  }

  private async save(state: PdfAnnotationsFile): Promise<void> {
    if (this.foreign) throw new Error('pdf-annotations.json was written by a newer version of Doku');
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
