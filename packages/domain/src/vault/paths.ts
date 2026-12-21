/**
 * Pure vault path policy (PRD V2.23).
 *
 * A vault path is relative to the vault root, uses `/` as separator, has no
 * empty, `.` or `..` segments and never escapes the root. The empty string
 * denotes the root itself. Symbolic links are an infrastructure concern.
 */

/**
 * Normalizes a vault-relative path: `\` becomes `/`, empty and `.` segments
 * are dropped and `..` segments are resolved. Returns null when the path is
 * absolute (`/x`, `C:\x`, `\\server`), contains a NUL character or uses
 * `..` to leave the vault. Returns `''` for the root.
 */
export function normalizeVaultPath(rel: string): string | null {
  if (rel.includes('\0')) return null;
  const p = rel.replace(/\\/g, '/');
  if (p.startsWith('/')) return null;
  if (/^[A-Za-z]:/.test(p)) return null;
  const out: string[] = [];
  for (const seg of p.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      if (out.length === 0) return null;
      out.pop();
      continue;
    }
    out.push(seg);
  }
  return out.join('/');
}

/**
 * Joins vault path parts and normalizes the result (see `normalizeVaultPath`).
 * Every part is relative: an absolute later part is rejected, not used as a
 * new root. Returns null when the result would be invalid.
 */
export function joinVaultPath(...parts: string[]): string | null {
  for (const part of parts) {
    if (part.includes('\0')) return null;
    const p = part.replace(/\\/g, '/');
    if (p.startsWith('/') || /^[A-Za-z]:/.test(p)) return null;
  }
  return normalizeVaultPath(parts.filter((p) => p !== '').join('/'));
}

/** Directory part of a vault path (`''` for files at the root). */
export function vaultPathDirname(path: string): string {
  const p = path.replace(/\\/g, '/');
  const i = p.lastIndexOf('/');
  return i < 0 ? '' : p.slice(0, i);
}

/** Last segment of a vault path (`a/b/Note.md` → `Note.md`). */
export function vaultPathBasename(path: string): string {
  const p = path.replace(/\\/g, '/');
  return p.slice(p.lastIndexOf('/') + 1);
}

/**
 * Note title from its path: the file name without its last extension
 * (`a/Note.v2.md` → `Note.v2`). Dot-files keep their name (`.hidden`).
 */
export function noteTitleFromPath(path: string): string {
  const base = vaultPathBasename(path);
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(0, dot) : base;
}

/** True for the pictures a note can show (`.png`, `.jpg`, `.svg`…), case-insensitive. */
export function isPicturePath(path: string): boolean {
  return /\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i.test(path);
}

/** True for `.md`, `.markdown` and `.mdown` files, case-insensitive. */
export function isMarkdownPath(path: string): boolean {
  return /\.(md|markdown|mdown)$/i.test(path);
}
