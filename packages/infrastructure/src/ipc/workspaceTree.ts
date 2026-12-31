import { promises as fs } from 'node:fs';
import { extname, join } from 'node:path';
import type { WorkspaceNode } from '@doku/schemas';

const MARKDOWN_EXTENSIONS = ['md', 'markdown', 'mdown'];
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp']);

export type WorkspaceTreeKind = 'directory' | 'markdown' | 'asset' | 'other';

export function classifyWorkspaceFile(fileName: string): WorkspaceTreeKind {
  const extension = extname(fileName).toLowerCase().replace('.', '');
  if (MARKDOWN_EXTENSIONS.includes(extension)) {
    return 'markdown';
  }
  if (IMAGE_EXTENSIONS.has(`.${extension}`)) {
    return 'asset';
  }
  return 'other';
}

export function compareWorkspaceEntries(
  left: { isDirectory(): boolean; name: string },
  right: { isDirectory(): boolean; name: string },
): number {
  if (left.isDirectory() !== right.isDirectory()) {
    return left.isDirectory() ? -1 : 1;
  }
  return left.name.localeCompare(right.name, undefined, { sensitivity: 'base' });
}

export const WORKSPACE_TREE_MAX_DEPTH = 4;

/** The folders and files under `directoryPath`, hidden ones left out. */
export async function readWorkspaceDirectory(directoryPath: string, depth: number): Promise<WorkspaceNode[]> {
  if (depth > WORKSPACE_TREE_MAX_DEPTH) {
    return [];
  }

  const entries = await fs.readdir(directoryPath, { withFileTypes: true });
  const visibleEntries = entries
    .filter((entry) => !entry.name.startsWith('.'))
    .sort(compareWorkspaceEntries);

  const nodes = await Promise.all(
    visibleEntries.map(async (entry) => {
      const entryPath = join(directoryPath, entry.name);
      if (entry.isDirectory()) {
        return {
          name: entry.name,
          path: entryPath,
          kind: 'directory' as const,
          children: await readWorkspaceDirectory(entryPath, depth + 1),
        };
      }

      return {
        name: entry.name,
        path: entryPath,
        kind: classifyWorkspaceFile(entry.name),
      };
    }),
  );

  return nodes;
}
