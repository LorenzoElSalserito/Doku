/**
 * History and trash of the open vault (PRD V2.16), for `VaultService`: versions of the notes as
 * they change on disk (while the history is on), Git commits when the system has Git, restoring a
 * version (the current text is kept first), the trash, and the optional automatic commit.
 */
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { parseHistorySettings } from '@doku/domain';
import { isMarkdownFile } from '../index/vaultScanner.js';
import { GitBridge, type GitCommit } from './gitBridge.js';
import { HistoryStore, type NoteVersion } from './HistoryStore.js';
import { isDokuPath, TrashStore, type TrashEntry } from './TrashStore.js';

export type { GitCommit, NoteVersion, TrashEntry };

export interface VersionRef {
  source: 'snapshot' | 'git';
  id: string;
}

const TICK = 60_000;

export class VaultHistory {
  readonly versions: HistoryStore;
  readonly trash: TrashStore;
  readonly git: GitBridge;
  private enabled = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private autoCommit = false;
  private lastCommit: number;
  private committing: Promise<void> | null = null;
  /** The versions asked for by changes on disk, written one batch after the other. */
  private work: Promise<void> = Promise.resolve();

  constructor(
    private readonly rootPath: string,
    private readonly readConfig: () => Promise<string | null>,
    private readonly now: () => number = Date.now,
  ) {
    this.versions = new HistoryStore(rootPath, async () => parseHistorySettings(await readConfig()).limits, now);
    this.trash = new TrashStore(rootPath, now);
    this.git = new GitBridge(rootPath);
    this.lastCommit = now();
  }

  /**
   * Turns the automatic versions on or off, and the automatic commit the vault config asks for:
   * that one runs only when `autoCommit` says this computer allows it for this vault (a config
   * file alone never runs Git).
   */
  setEnabled(enabled: boolean, autoCommit = false): void {
    this.enabled = enabled;
    this.autoCommit = enabled && autoCommit;
    if (enabled && !this.timer) {
      this.lastCommit = this.now();
      this.timer = setInterval(() => void this.tick(), TICK);
      this.timer.unref?.();
    } else if (!enabled) this.stopTimer();
  }

  /** Notes changed on disk: their new text becomes a version. */
  changed(paths: readonly string[]): Promise<void> {
    if (!this.enabled) return Promise.resolve();
    const run = this.work.then(async () => {
      for (const path of paths) {
        if (!isMarkdownFile(path) || isDokuPath(path)) continue;
        await this.record(path).catch(() => undefined);
      }
    });
    this.work = run;
    return run;
  }

  /** Keeps the text a note has now (when it is not the newest version already); `keep` spares it the thinning. */
  async record(path: string, keep = false): Promise<NoteVersion | null> {
    return this.versions.record(path, await fs.readFile(this.hostPath(path), 'utf-8'), keep);
  }

  /**
   * Versions and commits of a note, how often the vault config asks for an automatic commit (0:
   * never), and whether the repository keeps Doku from making it (`GitBridge.canCommit`).
   */
  async list(
    path: string,
  ): Promise<{ versions: NoteVersion[]; commits: GitCommit[]; git: boolean; autoCommitMinutes: number; autoCommitBlocked: boolean }> {
    const [versions, repository, config] = await Promise.all([this.versions.list(path), this.git.repository(), this.readConfig()]);
    const autoCommitMinutes = repository ? parseHistorySettings(config).autoCommitMinutes : 0;
    return {
      versions,
      commits: repository ? await this.git.log(path) : [],
      git: repository !== null,
      autoCommitMinutes,
      autoCommitBlocked: autoCommitMinutes > 0 && !(await this.git.canCommit()),
    };
  }

  /** The text of a version; throws ENOENT when it is gone. */
  async read(path: string, ref: VersionRef): Promise<string> {
    if (ref.source === 'snapshot') return this.versions.read(path, ref.id);
    const text = await this.git.show(ref.id, path);
    if (text === null) throw Object.assign(new Error('not in that commit'), { code: 'ENOENT' });
    return text;
  }

  /** The text to write back for a version; the current text is kept as a version first, for good. */
  async restore(path: string, ref: VersionRef): Promise<string> {
    const text = await this.read(path, ref);
    await this.record(path, true).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error; // a note deleted meanwhile has nothing to keep
    });
    return text;
  }

  /** Stops the history; resolves once the versions already asked for are written and a commit under way is done. */
  async dispose(): Promise<void> {
    this.enabled = false;
    this.autoCommit = false;
    this.stopTimer();
    await Promise.all([this.work, this.committing]);
  }

  /** Runs every minute while on; commits the vault when it is allowed here and the config's interval has passed. */
  async tick(): Promise<void> {
    if (this.committing || !this.autoCommit) return;
    // Held from the config read on: a close or a Stop meanwhile waits for it, and it checks again.
    this.committing = (async () => {
      const minutes = parseHistorySettings(await this.readConfig().catch(() => null)).autoCommitMinutes;
      if (!this.autoCommit || minutes === 0 || this.now() - this.lastCommit < minutes * 60_000) return;
      await this.git.commitVault('Doku: automatic commit').catch(() => false);
      this.lastCommit = this.now();
    })().finally(() => {
      this.committing = null;
    });
    await this.committing;
  }

  private stopTimer(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private hostPath(path: string): string {
    return join(this.rootPath, ...path.split('/'));
  }
}
