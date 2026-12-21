import { DEFAULT_EXCLUDED_DIRS, scanVault } from './vaultScanner.js';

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
    if (paths.some((path) => this.accept(path) || !/\.[^/]+$/.test(path))) this.stale = true;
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
