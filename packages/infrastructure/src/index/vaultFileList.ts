import { DEFAULT_EXCLUDED_DIRS, scanVault } from './vaultScanner.js';

/**
 * Whether one of `paths` may be a folder with files like the `known` ones: a name without an
 * extension, or a folder they are in ("Docs v1.2" is one only if they say so).
 */
export function touchesFolder(paths: readonly string[], known: Iterable<string>): boolean {
  if (paths.some((path) => !/\.[^/]+$/.test(path))) return true;
  const folders = new Set<string>();
  for (const file of known) {
    for (let end = file.lastIndexOf('/'); end > 0 && !folders.has(file.slice(0, end)); end = file.lastIndexOf('/', end - 1)) {
      folders.add(file.slice(0, end));
    }
  }
  return folders.size > 0 && paths.some((path) => folders.has(path));
}

/**
 * The vault paths of one kind of file that is not a note (PDFs), for links to them. Listed again
 * only after a change that can concern one (such a file, or a folder).
 */
export class VaultFileList {
  private paths: string[] = [];
  private stale = true;
  private listing: Promise<void> | null = null;

  constructor(
    private readonly root: string,
    private readonly accept: (name: string) => boolean,
    private readonly excluded: readonly string[] = DEFAULT_EXCLUDED_DIRS,
  ) {}

  changed(paths: readonly string[]): void {
    if (!this.stale && (paths.some(this.accept) || touchesFolder(paths, this.paths))) this.stale = true;
  }

  async list(): Promise<string[]> {
    if (this.stale) {
      this.stale = false;
      const run = (this.listing ?? Promise.resolve())
        .then(async () => {
          this.paths = (await scanVault(this.root, this.excluded, this.accept)).map((file) => file.path).sort();
        })
        .finally(() => {
          if (this.listing === run) this.listing = null;
        });
      this.listing = run;
    }
    await this.listing;
    return this.paths;
  }
}
