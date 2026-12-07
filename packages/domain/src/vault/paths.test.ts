import { describe, expect, it } from 'vitest';
import {
  isMarkdownPath,
  joinVaultPath,
  normalizeVaultPath,
  noteTitleFromPath,
  vaultPathBasename,
  vaultPathDirname,
} from './paths';

describe('vault path policy', () => {
  it.each([
    ['notes/a.md', 'notes/a.md'],
    ['notes\\sub\\a.md', 'notes/sub/a.md'],
    ['./a//b/./c.md', 'a/b/c.md'],
    ['a/b/../c.md', 'a/c.md'],
    ['.', ''],
    ['', ''],
    ['Città/Àccénted 東京.md', 'Città/Àccénted 東京.md'],
  ])('normalizes %j to %j', (input, expected) => {
    expect(normalizeVaultPath(input)).toBe(expected);
  });

  it.each([
    ['../secret.md'],
    ['a/../../etc/passwd'],
    ['/etc/passwd'],
    ['\\\\server\\share\\x.md'],
    ['C:\\Windows\\x.md'],
    ['c:relative.md'],
    ['a/\0b.md'],
    ['..'],
    ['a\\..\\..\\b'],
  ])('rejects traversal or absolute path %j', (input) => {
    expect(normalizeVaultPath(input)).toBeNull();
  });

  it('joins and normalizes parts', () => {
    expect(joinVaultPath('notes', 'sub', 'a.md')).toBe('notes/sub/a.md');
    expect(joinVaultPath('notes/sub', '../b.md')).toBe('notes/b.md');
    expect(joinVaultPath('', 'a.md')).toBe('a.md');
    expect(joinVaultPath('notes', '../../x.md')).toBeNull();
    expect(joinVaultPath('notes', '/etc/passwd')).toBeNull();
    expect(joinVaultPath('notes', 'D:/x.md')).toBeNull();
    expect(joinVaultPath('notes', 'a\0')).toBeNull();
  });

  it('derives titles, basenames and directories', () => {
    expect(noteTitleFromPath('pages/Unicode Àccénted.md')).toBe('Unicode Àccénted');
    expect(noteTitleFromPath('a/Note.v2.md')).toBe('Note.v2');
    expect(noteTitleFromPath('a\\b\\Note.markdown')).toBe('Note');
    expect(noteTitleFromPath('.hidden')).toBe('.hidden');
    expect(noteTitleFromPath('README')).toBe('README');
    expect(vaultPathBasename('a/b/c.md')).toBe('c.md');
    expect(vaultPathDirname('a/b/c.md')).toBe('a/b');
    expect(vaultPathDirname('c.md')).toBe('');
  });

  it('recognizes markdown files', () => {
    expect(isMarkdownPath('a/b.md')).toBe(true);
    expect(isMarkdownPath('a/b.MD')).toBe(true);
    expect(isMarkdownPath('a/b.markdown')).toBe(true);
    expect(isMarkdownPath('a/b.canvas')).toBe(false);
    expect(isMarkdownPath('a/md')).toBe(false);
  });
});
