/**
 * Link resolution across a vault (PRD V2.5.1; PLAN K2.1).
 *
 * - `[[Nota]]`, `[[nota|testo]]`: by title (file name without extension) or
 *   alias, case-insensitive. A title beats an alias.
 * - `[[cartella/Nota]]`: the same, restricted to notes whose path ends with
 *   the written folders.
 * - `[testo](cartella/nota.md)`: a path relative to the linking note.
 * - `((id))`: the note that owns the block id.
 * - Several notes with the same name: the one nearest to the linking note
 *   wins; a tie is reported as ambiguous, never guessed.
 *
 * Pure: the vault is seen through `LinkCatalog`, built by the index (or by
 * `createLinkCatalog` from a list of notes).
 */
import type { Link } from '../vault/types';
import { joinVaultPath, noteTitleFromPath, vaultPathDirname } from '../vault/paths';

export interface LinkCatalog {
  /** Paths of notes whose title is `name` (lower case). */
  notesTitled(name: string): readonly string[];
  /** Paths of notes with alias `name` (lower case). */
  notesAliased(name: string): readonly string[];
  /** The indexed path equal to `path`, exactly or else ignoring case; null when none. */
  findPath(path: string): string | null;
  /** Note that owns block `id`. */
  noteWithBlock(id: string): string | undefined;
}

export type LinkResolution =
  | { status: 'resolved'; path: string }
  | { status: 'ambiguous'; candidates: string[] }
  | { status: 'missing' };

const NOTE_EXTENSION = /\.(md|markdown|mdown)$/i;
const ANY_EXTENSION = /\.[A-Za-z0-9]{1,8}$/;

/**
 * True when the link points at a note (and so can resolve, go missing or be
 * rewritten); false for attachments such as `![](img.png)` or `[a](doc.pdf)`.
 */
export function isNoteLink(link: Pick<Link, 'kind' | 'target'>): boolean {
  if (link.kind === 'blockRef' || link.kind === 'wiki') return true;
  const last = link.target.split('/').pop() ?? link.target;
  return NOTE_EXTENSION.test(last) || !ANY_EXTENSION.test(last);
}

/** Resolves `link`, written in the note at `fromPath`, against the vault. */
export function resolveLink(
  link: Pick<Link, 'kind' | 'target'> & Partial<Pick<Link, 'blockId'>>,
  fromPath: string,
  catalog: LinkCatalog,
): LinkResolution {
  if (link.kind === 'blockRef') return resolveBlock(link.target, catalog);
  if (!isNoteLink(link)) return { status: 'missing' };
  if (link.kind === 'markdown') return resolveRelative(link.target, fromPath, catalog);
  if (link.kind === 'wiki') return resolveByName(link.target, fromPath, catalog);
  // An embed is `![[Nota]]` or `![](nota.md)`: the parser keeps no syntax, so
  // try the name first, then the relative path.
  const byName = resolveByName(link.target, fromPath, catalog);
  if (byName.status !== 'missing') return byName;
  const byPath = resolveRelative(link.target, fromPath, catalog);
  // `{{embed ((id))}}` has the id as its target too.
  return byPath.status === 'missing' && link.blockId === link.target ? resolveBlock(link.target, catalog) : byPath;
}

function resolveBlock(id: string, catalog: LinkCatalog): LinkResolution {
  const owner = catalog.noteWithBlock(id);
  return owner ? { status: 'resolved', path: owner } : { status: 'missing' };
}

/** `[a](../b/c.md)`: relative to the linking note, `.md` optional. */
function resolveRelative(target: string, fromPath: string, catalog: LinkCatalog): LinkResolution {
  const joined = joinVaultPath(vaultPathDirname(fromPath), target);
  if (!joined) return { status: 'missing' };
  const candidates = NOTE_EXTENSION.test(joined) ? [joined] : [`${joined}.md`, `${joined}.markdown`];
  for (const candidate of candidates) {
    const found = catalog.findPath(candidate);
    if (found) return { status: 'resolved', path: found };
  }
  return { status: 'missing' };
}

/** `[[Nota]]`, `[[cartella/Nota]]`: by title or alias, nearest first. */
function resolveByName(target: string, fromPath: string, catalog: LinkCatalog): LinkResolution {
  const written = target.replace(/\\/g, '/').replace(/^\.?\//, '').replace(NOTE_EXTENSION, '');
  if (written === '') return { status: 'missing' };
  const segments = written.split('/').filter(Boolean);
  const name = (segments.pop() ?? '').toLowerCase();
  const folders = segments.join('/').toLowerCase();

  const byFolder = (paths: readonly string[]) =>
    folders === ''
      ? [...paths]
      : paths.filter((path) => {
          const dir = vaultPathDirname(path).toLowerCase();
          return dir === folders || dir.endsWith(`/${folders}`);
        });

  let candidates = byFolder(catalog.notesTitled(name));
  if (candidates.length === 0 && folders === '') candidates = byFolder(catalog.notesAliased(name));
  if (candidates.length === 0) return { status: 'missing' };
  if (candidates.length === 1) return { status: 'resolved', path: candidates[0]! };

  const fromDir = vaultPathDirname(fromPath);
  let best: string[] = [];
  let bestDistance = Infinity;
  for (const path of candidates) {
    const distance = folderDistance(fromDir, vaultPathDirname(path));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = [path];
    } else if (distance === bestDistance) best.push(path);
  }
  return best.length === 1
    ? { status: 'resolved', path: best[0]! }
    : { status: 'ambiguous', candidates: best.sort() };
}

/** Steps up from `from` to the common ancestor, then down to `to`. */
export function folderDistance(from: string, to: string): number {
  const a = from === '' ? [] : from.split('/');
  const b = to === '' ? [] : to.split('/');
  let common = 0;
  while (common < a.length && common < b.length && a[common] === b[common]) common += 1;
  return a.length - common + (b.length - common);
}

/** In-memory catalog from a list of notes (tests, small vaults, the renderer's snapshot). */
export function createLinkCatalog(
  notes: readonly { path: string; title?: string; aliases?: readonly string[]; blockIds?: readonly string[] }[],
): LinkCatalog {
  const titled = new Map<string, string[]>();
  const aliased = new Map<string, string[]>();
  const paths = new Map<string, string>();
  const lowerPaths = new Map<string, string>();
  const blocks = new Map<string, string>();
  const push = (map: Map<string, string[]>, key: string, path: string) => {
    const list = map.get(key);
    if (list) list.push(path);
    else map.set(key, [path]);
  };
  for (const note of notes) {
    push(titled, (note.title ?? noteTitleFromPath(note.path)).toLowerCase(), note.path);
    for (const alias of note.aliases ?? []) push(aliased, alias.toLowerCase(), note.path);
    for (const id of note.blockIds ?? []) blocks.set(id, note.path);
    paths.set(note.path, note.path);
    if (!lowerPaths.has(note.path.toLowerCase())) lowerPaths.set(note.path.toLowerCase(), note.path);
  }
  return {
    notesTitled: (name) => titled.get(name) ?? [],
    notesAliased: (name) => aliased.get(name) ?? [],
    findPath: (path) => paths.get(path) ?? lowerPaths.get(path.toLowerCase()) ?? null,
    noteWithBlock: (id) => blocks.get(id),
  };
}
