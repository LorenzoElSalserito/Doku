import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import {
  canvasFilePaths,
  isCanvasPath,
  noteTitleFromPath,
  parseNote,
  resolveLink,
  type CanvasData,
  type Link,
  type LinkCatalog,
} from '@doku/domain';
import type { BacklinkHit } from '@doku/application';
import { readCanvasFile } from '@doku/schemas';
import { touchesFolder } from './vaultFileList.js';
import { DEFAULT_EXCLUDED_DIRS, scanVault } from './vaultScanner.js';

/** A canvas larger than this is not read for links. */
const MAX_CANVAS_BYTES = 20 * 1024 * 1024;

interface CanvasEntry {
  mtimeMs: number;
  size: number;
  title: string;
  /** File nodes: index of the node and the vault path it shows. */
  files: { node: number; path: string }[];
  /** Links written in text nodes, with the index of their node. */
  links: { node: number; kind: Link['kind']; target: string }[];
  texts: Map<number, string>;
}

/**
 * The links of the vault's `.canvas` files (PRD V2.14): a note shown on a canvas, or linked from one
 * of its text nodes, lists the canvas among its backlinks. Canvases are few; they are listed again
 * only after a change that can concern one (a canvas, a folder), and read again only when changed.
 * They are kept apart from the note index: they are not notes (no counts, tasks or properties).
 */
export class CanvasLinks {
  private readonly entries = new Map<string, CanvasEntry>();
  private stale = true;
  private refreshing: Promise<void> | null = null;

  constructor(
    private readonly root: string,
    private readonly excluded: readonly string[] = DEFAULT_EXCLUDED_DIRS,
  ) {}

  /** Paths reported by the watcher or after a write. */
  changed(paths: readonly string[]): void {
    if (this.stale) return;
    // A folder may hold canvases that moved with it.
    if (paths.some(isCanvasPath) || touchesFolder(paths, this.entries.keys())) this.stale = true;
  }

  async canvases(): Promise<string[]> {
    await this.refresh();
    return [...this.entries.keys()].sort();
  }

  async backlinks(path: string, catalog: LinkCatalog): Promise<BacklinkHit[]> {
    await this.refresh();
    const target = path.toLowerCase();
    const hits: BacklinkHit[] = [];
    for (const [canvasPath, entry] of [...this.entries].sort(([a], [b]) => (a < b ? -1 : 1))) {
      const nodes = new Set<number>();
      for (const file of entry.files) if (file.path.toLowerCase() === target) nodes.add(file.node);
      for (const link of entry.links) {
        if (nodes.has(link.node)) continue;
        const resolved = resolveLink(link, canvasPath, catalog);
        if (resolved.status === 'resolved' && resolved.path === path) nodes.add(link.node);
      }
      for (const node of [...nodes].sort((a, b) => a - b)) {
        const text = entry.texts.get(node);
        hits.push({ sourcePath: canvasPath, sourceTitle: entry.title, line: node, ...(text ? { context: text } : {}) });
      }
    }
    return hits;
  }

  /** Canvases with a file node showing `path` or, given the note catalog, a text node linking to it. */
  async showing(path: string, catalog?: LinkCatalog): Promise<string[]> {
    await this.refresh();
    const links = (canvasPath: string, entry: CanvasEntry) =>
      catalog !== undefined &&
      entry.links.some((link) => {
        const resolved = resolveLink(link, canvasPath, catalog);
        return resolved.status === 'resolved' && resolved.path === path;
      });
    return [...this.entries]
      .filter(([canvasPath, entry]) => entry.files.some((file) => file.path === path) || links(canvasPath, entry))
      .map(([canvasPath]) => canvasPath)
      .sort();
  }

  private refresh(): Promise<void> {
    if (!this.stale) return this.refreshing ?? Promise.resolve();
    this.stale = false;
    // After a load still running: the two never write the entries at the same time.
    const run = (this.refreshing ?? Promise.resolve()).then(() => this.load()).finally(() => {
      if (this.refreshing === run) this.refreshing = null;
    });
    this.refreshing = run;
    return run;
  }

  private async load(): Promise<void> {
    const files = await scanVault(this.root, this.excluded, isCanvasPath);
    const seen = new Set(files.map((file) => file.path));
    for (const path of [...this.entries.keys()]) if (!seen.has(path)) this.entries.delete(path);
    for (const file of files) {
      const known = this.entries.get(file.path);
      if (known && known.mtimeMs === file.mtimeMs && known.size === file.size) continue;
      const canvas = file.size <= MAX_CANVAS_BYTES ? await readCanvas(join(this.root, file.path)) : null;
      this.entries.set(file.path, entryOf(file.path, file, canvas));
    }
  }
}

async function readCanvas(hostPath: string): Promise<CanvasData | null> {
  try {
    return readCanvasFile(JSON.parse(await fs.readFile(hostPath, 'utf8'))) as unknown as CanvasData | null;
  } catch {
    return null; // unreadable or not JSON: no links, the canvas editor says why when it is opened
  }
}

function entryOf(path: string, stat: { mtimeMs: number; size: number }, canvas: CanvasData | null): CanvasEntry {
  const entry: CanvasEntry = {
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    title: noteTitleFromPath(path),
    files: [],
    links: [],
    texts: new Map(),
  };
  if (!canvas) return entry;
  const shown = new Set(canvasFilePaths(canvas));
  canvas.nodes.forEach((node, index) => {
    if (node.type === 'file' && shown.has(node.file)) {
      entry.files.push({ node: index, path: node.file });
    } else if (node.type === 'text') {
      const links = parseNote(path, node.text).links;
      if (links.length === 0) return;
      entry.texts.set(index, node.text.replace(/\s+/g, ' ').trim().slice(0, 240));
      for (const link of links) entry.links.push({ node: index, kind: link.kind, target: link.target });
    }
  });
  return entry;
}
