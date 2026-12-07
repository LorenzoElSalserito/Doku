import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  documentLines,
  dominantLineEnding,
  parseDocument,
  serializeDocument,
  splitLines,
} from './serialize';
import { parseNote } from './parse';

const FIXTURES = fileURLToPath(new URL('../../../../tests/e2e/fixtures', import.meta.url));

function markdownFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...markdownFiles(full));
    else if (name.endsWith('.md')) out.push(full);
  }
  return out;
}

const fixtureFiles = ['vault-small', 'vault-logseq', 'vault-obsidian'].flatMap((v) =>
  markdownFiles(join(FIXTURES, v)),
);

describe('lossless round-trip', () => {
  it('finds the fixture notes', () => {
    expect(fixtureFiles.length).toBeGreaterThan(30);
  });

  it.each(fixtureFiles.map((f) => [f.slice(FIXTURES.length + 1), f]))(
    'round-trips %s byte for byte',
    (_name, file) => {
      const bytes = readFileSync(file);
      const text = bytes.toString('utf8');
      const out = serializeDocument(parseDocument(text));
      expect(Buffer.from(out, 'utf8').equals(bytes)).toBe(true);
      // Parsing never throws on real notes either.
      expect(() => parseNote(_name, text)).not.toThrow();
    },
  );

  const samples: Array<[string, string]> = [
    ['empty', ''],
    ['single newline', '\n'],
    ['no final newline', '# Title\n\nbody'],
    ['CRLF', '---\r\ntitle: x\r\n---\r\n\r\n- a\r\n- b\r\n'],
    ['lone CR', 'a\rb\rc'],
    ['mixed endings', 'a\r\nb\nc\rd\r\n'],
    ['BOM', '\uFEFF# Title\n'],
    ['BOM only', '\uFEFF'],
    ['trailing blank lines', 'text\n\n\n\n'],
    ['tabs and trailing spaces', '-\titem  \n\t- child\t\n'],
    ['CR at end', 'x\r'],
    ['CRLF then CR', '\r\n\r'],
    ['unicode', 'Città 🚀 東京 Straße\n'],
    ['lone surrogate', 'a\uD800b\n'],
  ];
  it.each(samples)('round-trips %s', (_name, source) => {
    expect(serializeDocument(parseDocument(source))).toBe(source);
  });

  it('keeps line endings per line and the BOM flag', () => {
    const doc = parseDocument('\uFEFFa\r\nb\nc');
    expect(doc.bom).toBe(true);
    expect(doc.lines).toEqual([
      { text: 'a', eol: '\r\n' },
      { text: 'b', eol: '\n' },
      { text: 'c', eol: '' },
    ]);
    expect(documentLines(doc)).toEqual(['a', 'b', 'c']);
  });

  it('ends with an empty line when the source ends with a newline', () => {
    expect(parseDocument('a\n').lines).toEqual([
      { text: 'a', eol: '\n' },
      { text: '', eol: '' },
    ]);
  });

  it('reports the dominant line ending', () => {
    expect(dominantLineEnding(parseDocument('a\r\nb\r\nc\n'))).toBe('\r\n');
    expect(dominantLineEnding(parseDocument('a\nb\n'))).toBe('\n');
    expect(dominantLineEnding(parseDocument('a\rb\rc\n'))).toBe('\r');
    expect(dominantLineEnding(parseDocument('single'))).toBe('\n');
  });

  it('survives a pseudo-random fuzz of markdown characters', () => {
    const alphabet = [
      '\n',
      '\r',
      '\r\n',
      '-',
      ' ',
      '\t',
      '#',
      '[',
      ']',
      '(',
      ')',
      '`',
      '~',
      '>',
      '|',
      ':',
      'a',
      'é',
      '🚀',
      '\uFEFF',
      '^',
      '!',
    ];
    let seed = 42;
    const rand = (): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    for (let n = 0; n < 300; n++) {
      let s = '';
      const len = Math.floor(rand() * 120);
      for (let i = 0; i < len; i++) s += alphabet[Math.floor(rand() * alphabet.length)];
      expect(serializeDocument(parseDocument(s))).toBe(s);
      expect(splitLines(s)).toEqual(documentLines(parseDocument(s)));
      expect(() => parseNote('fuzz.md', s)).not.toThrow();
    }
  });
});
