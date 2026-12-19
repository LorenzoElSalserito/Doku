/**
 * Recursive scan of a vault folder (PRD V2.3.1; PLAN K1.2).
 *
 * Owns: walking the tree, skipping excluded folders and symbolic links that
 * leave the vault, and turning host paths into vault-relative `/` paths.
 * Exposes: `scanVault(root)` -> Markdown files with size and mtime.
 * Does not: read file contents.
 */
import { promises as fs } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Folders never indexed, at any depth. */
export const DEFAULT_EXCLUDED_DIRS: readonly string[] = [
  '.doku',
  '.obsidian',
  '.logseq',
  '.git',
  '.trash',
  'node_modules',
];

const MARKDOWN_EXTENSION = /\.(md|markdown|mdown)$/i;

export interface ScannedFile {
  /** Vault-relative path with `/` separators. */
  path: string;
  mtimeMs: number;
  size: number;
}

export function isMarkdownFile(name: string): boolean {
  return MARKDOWN_EXTENSION.test(name);
}

/** True when a vault-relative path sits under an excluded folder. */
export function isExcludedPath(path: string, excluded: readonly string[] = DEFAULT_EXCLUDED_DIRS): boolean {
  return path.split('/').some((part, index, parts) => index < parts.length - 1 && excluded.includes(part))
    || excluded.includes(path);
}

export function toVaultPath(root: string, hostPath: string): string {
  return relative(root, hostPath).split(sep).join('/');
}

/** Lists every Markdown note (or, with `accept`, every file it takes by name) under `root`, sorted by path. */
export async function scanVault(
  root: string,
  excluded: readonly string[] = DEFAULT_EXCLUDED_DIRS,
  accept: (name: string) => boolean = isMarkdownFile,
): Promise<ScannedFile[]> {
  const files: ScannedFile[] = [];
  const pending: string[] = [root];
  while (pending.length > 0) {
    const dir = pending.pop()!;
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      continue; // unreadable folder: skipped, the rest of the vault still indexes
    }
    const stats: Promise<void>[] = [];
    for (const entry of entries) {
      const hostPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!excluded.includes(entry.name)) pending.push(hostPath);
        continue;
      }
      // Symbolic links are not followed: a link could point outside the vault (PRD V2.23).
      if (!entry.isFile() || !accept(entry.name)) continue;
      stats.push(
        fs.stat(hostPath).then(
          (stat) => {
            files.push({ path: toVaultPath(root, hostPath), mtimeMs: stat.mtimeMs, size: stat.size });
          },
          () => undefined,
        ),
      );
    }
    await Promise.all(stats);
  }
  return files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}
