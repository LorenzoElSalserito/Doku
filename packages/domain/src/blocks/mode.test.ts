import { describe, expect, it } from 'vitest';
import { isJournalPath, parseVaultDefaultMode, resolveNoteMode, writtenNoteMode } from './mode';

describe('note mode', () => {
  it('reads doku-mode from the front matter, case and spaces aside', () => {
    expect(writtenNoteMode('---\ndoku-mode: Outline\n---\n# A\n')).toBe('outline');
    expect(writtenNoteMode('---\ndoku-mode: document\n---\n')).toBe('document');
    expect(writtenNoteMode('---\ndoku-mode: slides\n---\n')).toBeNull();
    expect(writtenNoteMode('doku-mode: outline\n')).toBeNull();
  });

  it('reads defaultMode from the vault config and ignores anything else', () => {
    expect(parseVaultDefaultMode('{"defaultMode":"outline"}')).toBe('outline');
    expect(parseVaultDefaultMode('{"defaultMode":"OUTLINE","properties":{}}')).toBe('outline');
    expect(parseVaultDefaultMode('{"defaultMode":3}')).toBeNull();
    expect(parseVaultDefaultMode('[1]')).toBeNull();
    expect(parseVaultDefaultMode('{ not json')).toBeNull();
    expect(parseVaultDefaultMode(null)).toBeNull();
  });

  it('knows journal notes by their folder', () => {
    expect(isJournalPath('journals/2026-12-17.md')).toBe(true);
    expect(isJournalPath('Journals\\2026-12-17.md')).toBe(true);
    expect(isJournalPath('/journals/a.md')).toBe(true);
    expect(isJournalPath('notes/journals/a.md')).toBe(false);
    expect(isJournalPath('journals.md')).toBe(false);
  });

  it('lets the note decide first, then its folder, then the vault', () => {
    const outline = '---\ndoku-mode: outline\n---\n';
    const document = '---\ndoku-mode: document\n---\n';
    expect(resolveNoteMode(outline, 'a.md', 'document')).toBe('outline');
    expect(resolveNoteMode(document, 'journals/a.md', 'outline')).toBe('document');
    expect(resolveNoteMode('- a', 'journals/a.md', 'document')).toBe('outline');
    expect(resolveNoteMode('- a', 'a.md', 'outline')).toBe('outline');
    expect(resolveNoteMode('- a', 'a.md', null)).toBe('document');
  });
});
