import { promises as fs } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  importReads,
  normalizeVaultPath,
  planLogseqImport,
  planNotionImport,
  planObsidianImport,
  reportIssue,
  type ImportEntry,
  type ImportKind,
  type ImportPlan,
  type ImportReport,
} from '@doku/domain';
import { openFolderSource, openZipSource, type ImportSource } from './importSource.js';
import { checkEmptyDestination, DestinationError } from './destination.js';
import { progressTicker } from '../progress.js';

/**
 * Imports notes from Obsidian, Logseq and Notion (PRD V2.19; TRD TR-IE-01): reads the source,
 * makes the plan (pure, in `@doku/domain`), shows its report, and writes it into a new or empty
 * folder that then opens as a vault. The source is only ever read; nothing in the destination
 * is ever overwritten.
 */

export interface ImportRequest {
  kind: ImportKind;
  /** A folder, or for Notion a `.zip` archive (or the folder it was unpacked into). */
  source: string;
  /** Words of the notes the import writes itself, in the person's language. */
  labels: { bookmarks: string };
}

export interface ImportProgress {
  done: number;
  total: number;
}

export type ImportErrorCode = 'source-not-found' | 'not-a-zip' | 'too-large' | 'corrupt' | 'destination-not-empty' | 'destination-in-source' | 'write-failed';

export class ImportError extends Error {
  constructor(readonly code: ImportErrorCode) {
    super(code);
    this.name = 'ImportError';
  }
}

/** Text read into memory: one file, and all of them together. */
const MAX_TEXT_FILE_BYTES = 20 * 1024 * 1024;
const MAX_TEXT_BYTES = 1024 * 1024 * 1024;

export class ImportService {
  constructor(private readonly options: { tempDir: string }) {}

  /** What the import would write, without writing anything. */
  async preview(request: ImportRequest): Promise<ImportReport> {
    const { plan, source } = await this.plan(request);
    await source.close();
    return plan.report;
  }

  /** Writes the import into `destination` (created, or an empty folder) and returns the report. */
  async run(request: ImportRequest, destination: string, onProgress?: (progress: ImportProgress) => void): Promise<ImportReport> {
    const target = await this.checkDestination(request.source, destination);
    const { plan, source } = await this.plan(request);
    try {
      const byPath = new Map(source.files.map((file) => [file.path, file]));
      const files = plan.config ? [...plan.files, { path: '.doku/config.json', content: `${JSON.stringify(plan.config, null, 2)}\n` }] : plan.files;
      const tick = progressTicker(files.length, onProgress);
      await fs.mkdir(target, { recursive: true });
      for (const file of files) {
        const path = normalizeVaultPath(file.path);
        // The planner gives safe paths; checked again where they meet the disk.
        if (!path || path !== file.path) throw new ImportError('write-failed');
        const absolute = join(target, ...path.split('/'));
        await fs.mkdir(dirname(absolute), { recursive: true });
        if (file.content !== undefined) {
          await fs.writeFile(absolute, file.content, { encoding: 'utf8', flag: 'wx' }).catch(() => {
            throw new ImportError('write-failed');
          });
        } else if (!(await copyReadable(byPath.get(file.from), absolute))) {
          reportIssue(plan.report, 'skipped', { code: 'unreadable', path: file.from });
          plan.report.attachments--;
        }
        await tick();
      }
      return plan.report;
    } finally {
      await source.close();
    }
  }

  private async open(request: ImportRequest): Promise<ImportSource> {
    const stat = await fs.stat(request.source).catch(() => null);
    if (!stat) throw new ImportError('source-not-found');
    try {
      if (stat.isDirectory()) return await openFolderSource(request.source);
      if (request.kind === 'notion' && /\.zip$/i.test(request.source)) return await openZipSource(request.source, this.options.tempDir);
    } catch (error) {
      const code = (error as { code?: string }).code;
      // A full disk while unpacking a split Notion export is a failure to write, not a missing source.
      if (code === 'ENOSPC' || code === 'EDQUOT') throw new ImportError('write-failed');
      throw new ImportError(code && ['source-not-found', 'not-a-zip', 'too-large', 'corrupt'].includes(code) ? (code as ImportErrorCode) : 'source-not-found');
    }
    throw new ImportError(request.kind === 'notion' ? 'not-a-zip' : 'source-not-found');
  }

  private async plan(request: ImportRequest): Promise<{ plan: ImportPlan; source: ImportSource }> {
    const source = await this.open(request);
    try {
      const entries: ImportEntry[] = [];
      const unreadable: string[] = [];
      const tooLarge: string[] = [];
      let textBytes = 0;
      for (const [index, file] of source.files.entries()) {
        const entry: ImportEntry = { path: file.path, size: file.size };
        if (importReads(request.kind, file.path)) {
          if (file.size > MAX_TEXT_FILE_BYTES || textBytes + file.size > MAX_TEXT_BYTES) {
            tooLarge.push(file.path);
            continue;
          }
          const bytes = await file.read().catch(() => null);
          if (!bytes) {
            unreadable.push(file.path);
            continue;
          }
          textBytes += bytes.length;
          entry.text = bytes.toString('utf8');
        }
        entries.push(entry);
        if (index % 200 === 199) await new Promise((resolve) => setImmediate(resolve));
      }
      const plan =
        request.kind === 'obsidian' ? planObsidianImport(entries, request.labels) : request.kind === 'logseq' ? planLogseqImport(entries) : planNotionImport(entries);
      for (const skip of source.skipped) {
        reportIssue(plan.report, 'skipped', { code: skip.reason === 'link' ? 'link-skipped' : skip.reason === 'too-large' ? 'too-large' : 'unreadable', path: skip.path });
      }
      for (const path of unreadable) reportIssue(plan.report, 'skipped', { code: 'unreadable', path });
      for (const path of tooLarge) reportIssue(plan.report, 'skipped', { code: 'too-large', path });
      return { plan, source };
    } catch (error) {
      await source.close();
      throw error;
    }
  }

  /** The destination as an absolute path: a new folder, or an empty one, apart from the source. */
  private async checkDestination(source: string, destination: string): Promise<string> {
    try {
      return await checkEmptyDestination(source, destination);
    } catch (error) {
      if (!(error instanceof DestinationError)) throw error;
      throw new ImportError(
        error.problem === 'inside-source' ? 'destination-in-source' : error.problem === 'not-empty' ? 'destination-not-empty' : 'write-failed',
      );
    }
  }

}

/**
 * Copies a file of the source; false when it is missing or a damaged archive entry (left out
 * and reported). A disk that is full or refuses stops the import.
 */
async function copyReadable(from: { copyTo(path: string): Promise<void> } | undefined, absolute: string): Promise<boolean> {
  if (!from) return false;
  try {
    await from.copyTo(absolute);
    return true;
  } catch (error) {
    if ((error as { code?: string }).code !== 'corrupt') throw new ImportError('write-failed');
    await fs.rm(absolute, { force: true });
    return false;
  }
}
