import { createReadStream, createWriteStream, promises as fs } from 'node:fs';
import type { FileHandle } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { Transform, Writable } from 'node:stream';
import { createInflateRaw, crc32 } from 'node:zlib';
import { normalizeVaultPath } from '@doku/domain';

/**
 * A small ZIP reader for imports (PRD V2.19), written here so the app needs no ZIP library: the
 * central directory (ZIP64 too), stored and deflated entries, CRC checked. Entries are read one
 * at a time, from disk; names that would leave the folder, links and encrypted entries are not
 * entries. Sizes are checked against what the archive declares, so a small archive cannot
 * unpack into a huge one.
 */

export interface ZipEntry {
  /** Path inside the archive, `/` separated, safe (no `..`, not absolute). */
  path: string;
  size: number;
  compressedSize: number;
  method: number;
  crc: number;
  /** Offset of the local header. */
  offset: number;
}

export interface ZipLimits {
  /** Entries the archive may have. */
  maxEntries: number;
  /** Bytes all entries may unpack to, together. */
  maxTotalBytes: number;
  /** Bytes one entry may unpack to. */
  maxEntryBytes: number;
}

export const DEFAULT_ZIP_LIMITS: ZipLimits = {
  maxEntries: 200_000,
  maxTotalBytes: 32 * 1024 ** 3,
  maxEntryBytes: 4 * 1024 ** 3,
};

export class ZipError extends Error {
  constructor(readonly code: 'not-a-zip' | 'too-large' | 'corrupt' | 'unsupported') {
    super(code);
    this.name = 'ZipError';
  }
}

/** What the archive held that is not an entry: unsafe names, links, encrypted or unsupported entries. */
export interface ZipSkipped {
  name: string;
  reason: 'unsafe-name' | 'link' | 'encrypted' | 'unsupported' | 'too-large';
}

const CP437 =
  'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ';

function decodeName(bytes: Buffer, utf8: boolean): string {
  if (utf8) return bytes.toString('utf8');
  try {
    // Many archives write UTF-8 without saying so.
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return [...bytes].map((byte) => (byte < 128 ? String.fromCharCode(byte) : CP437[byte - 128]!)).join('');
  }
}

async function readAt(handle: FileHandle, position: number, length: number): Promise<Buffer> {
  const buffer = Buffer.alloc(length);
  const { bytesRead } = await handle.read(buffer, 0, length, position);
  if (bytesRead !== length) throw new ZipError('corrupt');
  return buffer;
}

export class ZipReader {
  private constructor(
    readonly file: string,
    private readonly handle: FileHandle,
    readonly entries: ZipEntry[],
    readonly skipped: ZipSkipped[],
    private readonly limits: ZipLimits,
  ) {}

  static async open(file: string, limits: ZipLimits = DEFAULT_ZIP_LIMITS): Promise<ZipReader> {
    const handle = await fs.open(file, 'r');
    try {
      const { size } = await handle.stat();
      const tail = Math.min(size, 22 + 0xffff);
      if (tail < 22) throw new ZipError('not-a-zip');
      const end = await readAt(handle, size - tail, tail);
      let eocd = -1;
      for (let i = end.length - 22; i >= 0; i--) {
        if (end.readUInt32LE(i) === 0x06054b50) {
          eocd = i;
          break;
        }
      }
      if (eocd < 0) throw new ZipError('not-a-zip');
      let count = end.readUInt16LE(eocd + 10);
      let directorySize = end.readUInt32LE(eocd + 12);
      let directoryOffset = end.readUInt32LE(eocd + 16);
      if (count === 0xffff || directorySize === 0xffffffff || directoryOffset === 0xffffffff) {
        const locator = eocd - 20;
        if (locator < 0 || end.readUInt32LE(locator) !== 0x07064b50) throw new ZipError('corrupt');
        const record = await readAt(handle, Number(end.readBigUInt64LE(locator + 8)), 56);
        if (record.readUInt32LE(0) !== 0x06064b50) throw new ZipError('corrupt');
        count = Number(record.readBigUInt64LE(32));
        directorySize = Number(record.readBigUInt64LE(40));
        directoryOffset = Number(record.readBigUInt64LE(48));
      }
      if (count > limits.maxEntries) throw new ZipError('too-large');
      if (directoryOffset + directorySize > size || directorySize > 512 * 1024 * 1024) throw new ZipError('corrupt');
      const directory = await readAt(handle, directoryOffset, directorySize);
      const entries: ZipEntry[] = [];
      const skipped: ZipSkipped[] = [];
      let total = 0;
      let at = 0;
      for (let n = 0; n < count; n++) {
        if (at + 46 > directory.length || directory.readUInt32LE(at) !== 0x02014b50) throw new ZipError('corrupt');
        const flags = directory.readUInt16LE(at + 8);
        const method = directory.readUInt16LE(at + 10);
        const crc = directory.readUInt32LE(at + 16);
        let compressedSize = directory.readUInt32LE(at + 20);
        let entrySize = directory.readUInt32LE(at + 24);
        const nameLength = directory.readUInt16LE(at + 28);
        const extraLength = directory.readUInt16LE(at + 30);
        const commentLength = directory.readUInt16LE(at + 32);
        const madeBy = directory.readUInt16LE(at + 4) >> 8;
        const external = directory.readUInt32LE(at + 38);
        let offset = directory.readUInt32LE(at + 42);
        const name = decodeName(directory.subarray(at + 46, at + 46 + nameLength), (flags & 0x800) !== 0);
        const extra = directory.subarray(at + 46 + nameLength, at + 46 + nameLength + extraLength);
        for (let e = 0; e + 4 <= extra.length; ) {
          const id = extra.readUInt16LE(e);
          const length = extra.readUInt16LE(e + 2);
          if (id === 0x0001) {
            let field = e + 4;
            const next = () => {
              const value = Number(extra.readBigUInt64LE(field));
              field += 8;
              return value;
            };
            if (entrySize === 0xffffffff) entrySize = next();
            if (compressedSize === 0xffffffff) compressedSize = next();
            if (offset === 0xffffffff) offset = next();
          }
          e += 4 + length;
        }
        at += 46 + nameLength + extraLength + commentLength;
        if (name.endsWith('/')) continue;
        const path = normalizeVaultPath(name);
        // `..` anywhere is refused, even when it would stay inside: a name means one place.
        if (!path || name.split(/[\\/]/).includes('..')) {
          skipped.push({ name, reason: 'unsafe-name' });
          continue;
        }
        // Unix mode in the high bits, when written on Unix: a link is not a file.
        if (madeBy === 3 && ((external >>> 16) & 0o170000) === 0o120000) {
          skipped.push({ name, reason: 'link' });
          continue;
        }
        if (flags & 0x1) {
          skipped.push({ name, reason: 'encrypted' });
          continue;
        }
        if (method !== 0 && method !== 8) {
          skipped.push({ name, reason: 'unsupported' });
          continue;
        }
        if (entrySize > limits.maxEntryBytes || (total += entrySize) > limits.maxTotalBytes) {
          skipped.push({ name, reason: 'too-large' });
          continue;
        }
        entries.push({ path, size: entrySize, compressedSize, method, crc, offset });
      }
      return new ZipReader(file, handle, entries, skipped, limits);
    } catch (error) {
      await handle.close();
      throw error;
    }
  }

  /** Where the data of `entry` starts, after its local header. */
  private async dataStart(entry: ZipEntry): Promise<number> {
    const header = await readAt(this.handle, entry.offset, 30);
    if (header.readUInt32LE(0) !== 0x04034b50) throw new ZipError('corrupt');
    return entry.offset + 30 + header.readUInt16LE(26) + header.readUInt16LE(28);
  }

  /**
   * Streams the unpacked bytes of `entry` into the sink `open` makes, checking its size and CRC
   * (more bytes than declared stop it at once). The sink is opened only once the entry's header
   * is known good, so a damaged entry never leaves a file open behind it.
   */
  private async unpack(entry: ZipEntry, open: () => NodeJS.WritableStream): Promise<void> {
    if (entry.size > this.limits.maxEntryBytes) throw new ZipError('too-large');
    const start = await this.dataStart(entry);
    let written = 0;
    let crc = 0;
    const check = new Transform({
      transform(chunk: Buffer, _encoding, done) {
        written += chunk.length;
        if (written > entry.size) return done(new ZipError('corrupt'));
        crc = crc32(chunk, crc);
        done(null, chunk);
      },
      flush(done) {
        done(written === entry.size && crc >>> 0 === entry.crc >>> 0 ? null : new ZipError('corrupt'));
      },
    });
    // Its own stream (and descriptor): a failed write closes it, never the archive.
    const source = createReadStream(this.file, { start, end: start + Math.max(entry.compressedSize, 1) - 1 });
    if (entry.compressedSize === 0) {
      source.destroy();
      if (entry.size !== 0) throw new ZipError('corrupt');
      await pipeline(async function* () {}, check, open());
      return;
    }
    if (entry.method === 0) await pipeline(source, check, open());
    else await pipeline(source, createInflateRaw(), check, open());
  }

  /** The unpacked bytes of `entry` (for text files; larger files are copied with `copyTo`). */
  async read(entry: ZipEntry): Promise<Buffer> {
    const chunks: Buffer[] = [];
    await this.unpack(
      entry,
      () =>
        new Writable({
          write(chunk: Buffer, _encoding, done) {
            chunks.push(chunk);
            done();
          },
        }),
    );
    return Buffer.concat(chunks);
  }

  /** Writes `entry` to a new file at `target` (never over an existing one). */
  async copyTo(entry: ZipEntry, target: string): Promise<void> {
    await this.unpack(entry, () => createWriteStream(target, { flags: 'wx' }));
  }

  async close(): Promise<void> {
    await this.handle.close();
  }
}
