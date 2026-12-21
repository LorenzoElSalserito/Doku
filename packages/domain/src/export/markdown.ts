/**
 * Markdown export of a vault (PRD V2.18): the same notes, with every link
 * between notes written in one style, so another app reads them.
 *
 * - `wiki`: `[text](folder/note.md)` becomes `[[note|text]]` (the vault
 *   path when the title alone would not reach it), as Obsidian writes them.
 * - `relative`: `[[note]]` becomes `[note](folder/note.md)`, `![[img.png]]`
 *   becomes `![](img.png)`: plain Markdown that any editor follows.
 *
 * Links that do not reach a note (or a file) are left exactly as written.
 * Pure: the vault is seen through a `LinkCatalog` and a `FileCatalog`.
 */
import { writeDestination } from '../links/destination';
import { applyTextEdits, relativeVaultPath, wikiTarget, type TextEdit } from '../links/rename';
import { folderDistance, resolveLink, type LinkCatalog } from '../links/resolve';
import { linkSpanAt } from '../links/spans';
import { parseNote, slugify } from '../markdown/parse';
import { joinVaultPath, noteTitleFromPath, vaultPathDirname } from '../vault/paths';

export type MarkdownLinkStyle = 'wiki' | 'relative';

/** The files of the vault that are not notes (pictures, PDFs, canvases). */
export interface FileCatalog {
  /** The file `name` written in `fromPath`: a relative path first, else by file name, nearest first. */
  find(name: string, fromPath: string): string | null;
  /** Whether the vault has the file at `path`. */
  has(path: string): boolean;
}

export function createFileCatalog(paths: readonly string[]): FileCatalog {
  const all = new Set(paths);
  const byName = new Map<string, string[]>();
  for (const path of paths) {
    const name = path.split('/').pop()!.toLowerCase();
    const list = byName.get(name);
    if (list) list.push(path);
    else byName.set(name, [path]);
  }
  return {
    has: (path) => all.has(path),
    find(name, fromPath) {
      const relative = joinVaultPath(vaultPathDirname(fromPath), name);
      if (relative && all.has(relative)) return relative;
      if (all.has(name)) return name;
      const candidates = byName.get(name.split('/').pop()!.toLowerCase()) ?? [];
      const suffix = name.includes('/') ? `/${name.toLowerCase()}` : null;
      const fitting = suffix ? candidates.filter((path) => `/${path.toLowerCase()}`.endsWith(suffix)) : candidates;
      const from = vaultPathDirname(fromPath);
      return [...fitting].sort((a, b) => folderDistance(from, vaultPathDirname(a)) - folderDistance(from, vaultPathDirname(b)) || a.localeCompare(b))[0] ?? null;
    },
  };
}

export interface NormalizeOptions {
  style: MarkdownLinkStyle;
  catalog: LinkCatalog;
  files: FileCatalog;
}

/** The note at `path` with its links written in `options.style`. */
export function normalizeNoteLinks(path: string, content: string, options: NormalizeOptions): string {
  const lines = content.split('\n');
  const edits: TextEdit[] = [];
  const from = vaultPathDirname(path);
  for (const link of parseNote(path, content).links) {
    if (link.kind === 'blockRef') continue;
    const lineText = lines[link.line] ?? '';
    const span = linkSpanAt(lineText, link);
    if (!span || span.syntax === 'ref') continue;
    const embed = lineText[span.start] === '!';
    const resolved = resolveLink(link, path, options.catalog);
    const note = resolved.status === 'resolved' ? resolved.path : null;
    let text: string | null = null;
    if (options.style === 'relative' && span.syntax === 'wiki') {
      if (note) {
        const label = link.alias?.trim() || (link.heading ? `${noteTitleFromPath(note)} › ${link.heading}` : noteTitleFromPath(note));
        const fragment = link.heading && !link.blockId ? slugify(link.heading) : null;
        text = `${embed ? '!' : ''}[${escapeLabel(label)}](${writeDestination(relativeVaultPath(from, note), fragment)})`;
      } else if (embed) {
        const file = options.files.find(link.target, path);
        if (file) text = `![${escapeLabel(pictureAlt(link.alias))}](${writeDestination(relativeVaultPath(from, file), null)})`;
      }
    } else if (options.style === 'wiki' && span.syntax === 'paren' && note) {
      const target = wikiTarget(note, path, options.catalog);
      const written = link.alias?.trim() ?? '';
      const fragment = link.blockId ? `#^${link.blockId}` : link.heading ? `#${link.heading}` : '';
      const label = written && written !== noteTitleFromPath(note) && !embed ? `|${written.replace(/\|/g, '\\|')}` : '';
      text = `${embed ? '!' : ''}[[${target}${fragment}${label}]]`;
    }
    if (text !== null) edits.push({ line: link.line, start: span.start, end: span.end, text });
  }
  return applyTextEdits(content, edits);
}

function escapeLabel(text: string): string {
  return text.replace(/([\\[\]])/g, '\\$1');
}

/** The text of a picture embed: `![[a.png|300]]` and `|300x200` give its size, not its words. */
export function pictureAlt(alias: string | null | undefined): string {
  return alias && !/^\d+(x\d+)?$/.test(alias.trim()) ? alias : '';
}
