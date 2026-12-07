/**
 * Host ↔ vault path conversion in the renderer. The index speaks
 * vault-relative paths with `/`; tabs hold absolute host paths.
 */

function separatorOf(root: string): string {
  return root.includes('\\') && !root.includes('/') ? '\\' : '/';
}

/** Vault-relative path of `hostPath`, or null when it is outside `root`. */
export function toVaultPath(hostPath: string | null | undefined, root: string | null | undefined): string | null {
  if (!hostPath || !root) return null;
  const normalize = (value: string) => value.replace(/\\/g, '/').replace(/\/+$/, '');
  const file = normalize(hostPath);
  const base = normalize(root);
  const insensitive = /^[A-Za-z]:/.test(base);
  const prefix = `${base}/`;
  const matches = insensitive ? file.toLowerCase().startsWith(prefix.toLowerCase()) : file.startsWith(prefix);
  return matches ? file.slice(prefix.length) : null;
}

/** Absolute host path of a vault-relative `path`. */
export function toHostPath(path: string, root: string): string {
  const sep = separatorOf(root);
  const base = root.replace(/[\\/]+$/, '');
  return `${base}${sep}${path.split('/').join(sep)}`;
}

/** Folder part of a vault path (`''` at the root). */
export function vaultFolder(path: string): string {
  const index = path.lastIndexOf('/');
  return index < 0 ? '' : path.slice(0, index);
}

/** File name without its Markdown extension. */
export function vaultTitle(path: string): string {
  const name = path.slice(path.lastIndexOf('/') + 1);
  return name.replace(/\.(md|markdown|mdown)$/i, '');
}
