/**
 * File names an import can write on any system (PRD V2.19): no characters Windows refuses, no
 * reserved device names, no trailing dots or spaces, a bounded length; and one path per file,
 * apart from the others even where the file system ignores case.
 */

// Control characters are what Windows and most shells refuse in a name; `#`, `^`, `[` and `]`
// would end a wikilink's target, as in Obsidian.
// eslint-disable-next-line no-control-regex
const FORBIDDEN = /[<>:"\\|?*#^[\]\u0000-\u001f\u007f]/g;
const RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\..*)?$/i;
/** Bytes are what file systems limit; 180 UTF-16 units leave room for " (99)" and the extension. */
const MAX_SEGMENT = 180;

/** A single path segment made safe: `name` with forbidden characters replaced, never empty. */
export function safeSegment(name: string): string {
  let out = name.normalize('NFC').replace(FORBIDDEN, ' ').replace(/\s+/g, ' ').trim();
  out = out.replace(/[. ]+$/, '');
  if (out === '' || out === '.' || out === '..') out = 'Untitled';
  if (RESERVED.test(out)) out = `_${out}`;
  if (out.length > MAX_SEGMENT) {
    const dot = out.lastIndexOf('.');
    const extension = dot > 0 && out.length - dot <= 10 ? out.slice(dot) : '';
    out = `${out.slice(0, MAX_SEGMENT - extension.length).trimEnd()}${extension}`;
  }
  return out;
}

/** Every segment of a `/` path made safe. */
export function safePath(path: string): string {
  return path
    .split('/')
    .filter((segment) => segment !== '' && segment !== '.')
    .map(safeSegment)
    .join('/');
}

/**
 * Hands out the paths of the new vault: the wanted path when free, else the same with " (2)",
 * " (3)", … before the extension. Paths are compared without case, as on Windows and macOS,
 * and a folder and a file never share a path.
 */
export class PathAllocator {
  private readonly taken = new Set<string>();
  /** Folder path without case → as first written. */
  private readonly folders = new Map<string, string>();

  /** Marks a path as used (a file the import writes itself, like the bookmarks note). */
  reserve(path: string): void {
    this.mark(path);
  }

  /** A free path as close as possible to `wanted` (already safe); folders keep the case they were first given. */
  allocate(requested: string): string {
    const wanted = this.freeFolders(this.folderCase(requested));
    const slash = wanted.lastIndexOf('/');
    const folder = slash < 0 ? '' : wanted.slice(0, slash);
    const name = wanted.slice(slash + 1);
    const dot = name.lastIndexOf('.');
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : '';
    let path = wanted;
    for (let n = 2; this.clashes(path); n++) path = `${folder ? `${folder}/` : ''}${stem} (${n})${extension}`;
    this.mark(path);
    return path;
  }

  private clashes(path: string): boolean {
    const key = path.toLowerCase();
    return this.taken.has(key) || this.folders.has(key);
  }

  /** `wanted` with each folder that is already a file's path renamed (`Solo.md/x.md` → `Solo.md (2)/x.md`). */
  private freeFolders(wanted: string): string {
    const parts = wanted.split('/');
    for (let i = 0; i < parts.length - 1; i++) {
      const base = parts[i]!;
      for (let n = 2; this.taken.has(parts.slice(0, i + 1).join('/').toLowerCase()); n++) parts[i] = `${base} (${n})`;
    }
    return parts.join('/');
  }

  private mark(path: string): void {
    this.taken.add(path.toLowerCase());
    const parts = path.split('/');
    for (let i = 1; i < parts.length; i++) {
      const folder = parts.slice(0, i).join('/');
      if (!this.folders.has(folder.toLowerCase())) this.folders.set(folder.toLowerCase(), folder);
    }
  }

  /** `wanted` with each folder written as the first path that used it (`notes/b.md` after `Notes/a.md` → `Notes/b.md`). */
  private folderCase(wanted: string): string {
    const parts = wanted.split('/');
    for (let i = parts.length - 1; i >= 1; i--) {
      const known = this.folders.get(parts.slice(0, i).join('/').toLowerCase());
      if (known) return [known, ...parts.slice(i)].join('/');
    }
    return wanted;
  }
}
