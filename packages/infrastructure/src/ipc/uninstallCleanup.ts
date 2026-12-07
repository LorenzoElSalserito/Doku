/**
 * Folder removal for "prepare for uninstall", with protected folders.
 *
 * A vault may live inside the app data folder (PRD V2.3.1 allows
 * `Documents/Doku`): removing that folder wholesale would delete the user's
 * notes. `removeExcept` deletes `dir` but keeps every protected folder and
 * the path that leads to it. Doku only removes its own data, never notes.
 */
import { promises as fs } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';

function isInsideOrEqual(child: string, parent: string): boolean {
  const rel = relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

/** Removes `dir` except the `protectedPaths` inside it; returns what it kept. */
export async function removeExcept(dir: string, protectedPaths: readonly string[]): Promise<string[]> {
  const root = resolve(dir);
  const inside = protectedPaths.map((path) => resolve(path)).filter((path) => isInsideOrEqual(path, root));
  if (inside.length === 0) {
    await fs.rm(root, { recursive: true, force: true });
    return [];
  }
  if (inside.some((path) => path === root)) return [root];

  const kept: string[] = [];
  let entries;
  try {
    entries = await fs.readdir(root, { withFileTypes: true });
  } catch {
    return kept;
  }
  for (const entry of entries) {
    const child = join(root, entry.name);
    const below = inside.filter((path) => isInsideOrEqual(path, child));
    if (below.length === 0) {
      await fs.rm(child, { recursive: true, force: true });
    } else if (entry.isDirectory() && !entry.isSymbolicLink()) {
      kept.push(...(await removeExcept(child, below)));
    } else {
      kept.push(child);
    }
  }
  return kept;
}
