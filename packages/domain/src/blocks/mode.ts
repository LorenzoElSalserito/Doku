/**
 * How a note opens: as a document or as an outline of blocks (PRD V2.6.1).
 * The note decides first (`doku-mode` in its front matter), then the vault:
 * notes in `journals/` are outlines, then `defaultMode` in
 * `.doku/config.json`, then document.
 */
import { parseFrontmatter } from '../markdown/frontmatter';

export type NoteMode = 'outline' | 'document';

const MODES: readonly NoteMode[] = ['outline', 'document'];

function asMode(value: unknown): NoteMode | null {
  if (typeof value !== 'string') return null;
  const mode = value.trim().toLowerCase();
  return (MODES as readonly string[]).includes(mode) ? (mode as NoteMode) : null;
}

/** `defaultMode` of a vault config; null when missing, invalid or unreadable. */
export function parseVaultDefaultMode(configText: string | null): NoteMode | null {
  if (!configText) return null;
  try {
    const config: unknown = JSON.parse(configText);
    if (typeof config !== 'object' || config === null || Array.isArray(config)) return null;
    return asMode((config as Record<string, unknown>).defaultMode);
  } catch {
    return null;
  }
}

/** The mode written in the note's own front matter (`doku-mode`), if any. */
export function writtenNoteMode(markdown: string): NoteMode | null {
  const frontmatter = parseFrontmatter(markdown);
  if (!frontmatter.present) return null;
  const property = frontmatter.properties.find((item) => item.key.trim().toLowerCase() === 'doku-mode');
  return property ? asMode(property.value) : null;
}

/** Whether `relativePath` (vault-relative, `/` or `\` separators) is in `journals/`. */
export function isJournalPath(relativePath: string): boolean {
  return /^journals[\\/]/i.test(relativePath.replace(/^[\\/]+/, ''));
}

export function resolveNoteMode(
  markdown: string,
  relativePath: string,
  vaultDefault: NoteMode | null,
): NoteMode {
  return writtenNoteMode(markdown) ?? (isJournalPath(relativePath) ? 'outline' : null) ?? vaultDefault ?? 'document';
}
