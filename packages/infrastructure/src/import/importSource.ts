import { constants, promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { ZipReader, type ZipLimits, DEFAULT_ZIP_LIMITS } from './zipReader.js';

/**
 * What an import reads (PRD V2.19): the files of a folder, or of a ZIP archive (with the
 * archives Notion splits a large export into, inside it). Never written to; links are not
 * followed.
 */

export interface SourceFile {
  /** Path inside the source, `/` separated. */
  path: string;
  size: number;
  read(): Promise<Buffer>;
  /** Copies the file to `target`, a new file. */
  copyTo(target: string): Promise<void>;
}

export interface SourceSkip {
  path: string;
  reason: 'link' | 'unreadable' | 'too-large';
}

export interface ImportSource {
  files: SourceFile[];
  skipped: SourceSkip[];
  close(): Promise<void>;
}

export const MAX_SOURCE_FILES = 200_000;

export class ImportSourceError extends Error {
  constructor(readonly code: 'source-not-found' | 'not-a-zip' | 'too-large' | 'corrupt') {
    super(code);
    this.name = 'ImportSourceError';
  }
}

/** The files under `root`, by path; links and what cannot be read are listed as skipped. */
export async function openFolderSource(root: string): Promise<ImportSource> {
  const stat = await fs.stat(root).catch(() => null);
  if (!stat?.isDirectory()) throw new ImportSourceError('source-not-found');
  const files: SourceFile[] = [];
  const skipped: SourceSkip[] = [];
  const walk = async (folder: string): Promise<void> => {
    const names = await fs.readdir(folder, { withFileTypes: true }).catch(() => null);
    if (!names) {
      skipped.push({ path: relative(root, folder).split(sep).join('/'), reason: 'unreadable' });
      return;
    }
    for (const entry of names.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const absolute = join(folder, entry.name);
      const path = relative(root, absolute).split(sep).join('/');
      if (entry.isSymbolicLink()) {
        skipped.push({ path, reason: 'link' });
        continue;
      }
      if (entry.isDirectory()) {
        await walk(absolute);
        continue;
      }
      if (!entry.isFile()) continue;
      if (files.length >= MAX_SOURCE_FILES) {
        skipped.push({ path, reason: 'too-large' });
        continue;
      }
      const info = await fs.lstat(absolute).catch(() => null);
      if (!info?.isFile()) {
        skipped.push({ path, reason: 'unreadable' });
        continue;
      }
      files.push({
        path,
        size: info.size,
        read: () => fs.readFile(absolute),
        copyTo: (target) => fs.copyFile(absolute, target, constants.COPYFILE_EXCL),
      });
    }
  };
  await walk(root);
  return { files, skipped, close: async () => {} };
}

/**
 * The files of the ZIP archive `file`. An archive that holds archives (`…Part-1.zip`) is
 * opened through them: they are unpacked one by one into `tempDir`, removed on close.
 */
export async function openZipSource(file: string, tempDir: string, limits: ZipLimits = DEFAULT_ZIP_LIMITS): Promise<ImportSource> {
  const stat = await fs.stat(file).catch(() => null);
  if (!stat?.isFile()) throw new ImportSourceError('source-not-found');
  const readers: ZipReader[] = [];
  let scratch: string | null = null;
  const close = async () => {
    for (const reader of readers) await reader.close().catch(() => undefined);
    if (scratch) await fs.rm(scratch, { recursive: true, force: true });
  };
  try {
    const outer = await ZipReader.open(file, limits).catch((error: { code?: string }) => {
      throw new ImportSourceError(error.code === 'too-large' ? 'too-large' : error.code === 'corrupt' ? 'corrupt' : 'not-a-zip');
    });
    readers.push(outer);
    const files: SourceFile[] = [];
    const skipped: SourceSkip[] = outer.skipped.map((skip) => ({ path: skip.name, reason: skip.reason === 'link' ? 'link' : skip.reason === 'too-large' ? 'too-large' : 'unreadable' }));
    const parts = outer.entries.filter((entry) => /\.zip$/i.test(entry.path));
    const nested = parts.length > 0 && outer.entries.every((entry) => /\.zip$/i.test(entry.path) || !/\.(md|csv)$/i.test(entry.path));
    const add = (reader: ZipReader) => {
      for (const entry of reader.entries) {
        if (nested && reader === outer && /\.zip$/i.test(entry.path)) continue;
        if (files.length >= MAX_SOURCE_FILES) {
          skipped.push({ path: entry.path, reason: 'too-large' });
          continue;
        }
        files.push({ path: entry.path, size: entry.size, read: () => reader.read(entry), copyTo: (target) => reader.copyTo(entry, target) });
      }
    };
    add(outer);
    if (nested) {
      await fs.mkdir(tempDir, { recursive: true });
      scratch = await mkdtemp(join(tempDir, 'doku-import-'));
      for (const [index, part] of parts.entries()) {
        const partFile = join(scratch, `part-${index}.zip`);
        await outer.copyTo(part, partFile);
        const inner = await ZipReader.open(partFile, limits).catch(() => null);
        if (!inner) {
          skipped.push({ path: part.path, reason: 'unreadable' });
          continue;
        }
        readers.push(inner);
        skipped.push(...inner.skipped.map((skip) => ({ path: `${part.path}/${skip.name}`, reason: skip.reason === 'link' ? ('link' as const) : ('unreadable' as const) })));
        add(inner);
      }
    }
    return { files, skipped, close };
  } catch (error) {
    await close();
    throw error;
  }
}
