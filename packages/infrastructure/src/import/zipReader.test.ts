import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ZipError, ZipReader } from './zipReader.js';
import { buildZip } from './zipWriter.testkit.js';

describe('ZipReader', () => {
  let folder: string;
  const archive = async (entries: Parameters<typeof buildZip>[0]) => {
    const file = join(folder, `a${Math.random().toString(36).slice(2)}.zip`);
    await fs.writeFile(file, buildZip(entries));
    return file;
  };

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'doku-zip-'));
  });
  afterEach(async () => {
    await fs.rm(folder, { recursive: true, force: true });
  });

  it('reads stored and deflated entries, names in UTF-8 and in the old DOS code page', async () => {
    const text = 'Ünïcode text '.repeat(200);
    const file = await archive([
      { name: 'Notes/Hello.md', data: '# Hello\n' },
      { name: 'Notes/Größe.md', data: text, deflate: true },
      { name: Buffer.from([0x43, 0x61, 0x66, 0x82, 0x2e, 0x6d, 0x64]), data: 'café' },
      { name: 'Notes/', data: '' },
    ]);
    const zip = await ZipReader.open(file);
    try {
      expect(zip.entries.map((entry) => entry.path)).toEqual(['Notes/Hello.md', 'Notes/Größe.md', 'Café.md']);
      expect((await zip.read(zip.entries[0]!)).toString()).toBe('# Hello\n');
      expect((await zip.read(zip.entries[1]!)).toString()).toBe(text);
      const target = join(folder, 'copy.md');
      await zip.copyTo(zip.entries[1]!, target);
      expect(await fs.readFile(target, 'utf8')).toBe(text);
      // Never over a file that is there.
      await expect(zip.copyTo(zip.entries[0]!, target)).rejects.toThrow();
      expect(await fs.readFile(target, 'utf8')).toBe(text);
    } finally {
      await zip.close();
    }
  });

  it('leaves out names that leave the folder, links and encrypted entries', async () => {
    const file = await archive([
      { name: '../evil.md', data: 'x' },
      { name: '/etc/passwd', data: 'x' },
      { name: 'a/../../b.md', data: 'x' },
      { name: 'C:\\win.md', data: 'x' },
      { name: 'link.md', data: '/etc/passwd', mode: 0o120777 },
      { name: 'secret.md', data: 'x', encrypted: true },
      { name: 'ok.md', data: 'fine' },
    ]);
    const zip = await ZipReader.open(file);
    expect(zip.entries.map((entry) => entry.path)).toEqual(['ok.md']);
    expect(zip.skipped.map((skip) => skip.reason)).toEqual(['unsafe-name', 'unsafe-name', 'unsafe-name', 'unsafe-name', 'link', 'encrypted']);
    await zip.close();
  });

  it('refuses entries that unpack to more than they declare, or are corrupt, and archives too large', async () => {
    const big = Buffer.alloc(1_000_000, 0x61);
    const file = await archive([
      { name: 'bomb.txt', data: big, deflate: true, declaredSize: 100 },
      { name: 'small.md', data: 'ok' },
    ]);
    const zip = await ZipReader.open(file);
    await expect(zip.read(zip.entries[0]!)).rejects.toBeInstanceOf(ZipError);
    expect((await zip.read(zip.entries[1]!)).toString()).toBe('ok');
    await zip.close();

    const limited = await ZipReader.open(file, { maxEntries: 10, maxTotalBytes: 10, maxEntryBytes: 10 });
    expect(limited.entries.map((entry) => entry.path)).toEqual(['small.md']);
    expect(limited.skipped).toEqual([{ name: 'bomb.txt', reason: 'too-large' }]);
    await limited.close();
    await expect(ZipReader.open(file, { maxEntries: 1, maxTotalBytes: 1e9, maxEntryBytes: 1e9 })).rejects.toMatchObject({ code: 'too-large' });

    // A changed byte: the CRC no longer matches.
    const bytes = buildZip([{ name: 'a.md', data: 'hello world' }]);
    bytes[30 + 'a.md'.length] ^= 0xff;
    const corrupt = join(folder, 'corrupt.zip');
    await fs.writeFile(corrupt, bytes);
    const broken = await ZipReader.open(corrupt);
    await expect(broken.read(broken.entries[0]!)).rejects.toMatchObject({ code: 'corrupt' });
    await broken.close();
  });

  it('says when a file is not a ZIP', async () => {
    const file = join(folder, 'not.zip');
    await fs.writeFile(file, 'just text, long enough to have no end record at all......');
    await expect(ZipReader.open(file)).rejects.toMatchObject({ code: 'not-a-zip' });
  });
});
