/**
 * Git, when the system has it (PRD V2.16): the commits that touched a note, the note as it was in
 * one of them, and an optional automatic commit of the vault folder. Doku never ships or requires
 * Git; without it (or outside a repository) every call answers "nothing".
 *
 * A vault may come from anywhere (a sync folder, an archive), and so may its `.git/config`: Git
 * is found on the PATH only, never in the vault (Windows would otherwise run a `git.exe` lying in
 * it), and every command runs without the repository's hooks, file-system monitor, signing or
 * signature checks, external diff or text conversion, and terminal prompts, with a timeout. An
 * automatic commit only takes what is inside the vault, never touches an index the user has staged
 * changes in, and is refused while the repository itself names filter commands (they would run on
 * every file added).
 */
import { execFile } from 'node:child_process';
import { constants, promises as fs } from 'node:fs';
import { devNull } from 'node:os';
import { basename, delimiter, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

export interface GitCommit {
  hash: string;
  author: string;
  /** Commit time (ms since the epoch). */
  time: number;
  subject: string;
}

const TIMEOUT = 15_000;
/** The vault folder, without Doku's own data (history, trash, indexes). */
const VAULT_PATHSPEC = ['.', ':(exclude).doku'];
const MAX_OUTPUT = 32 * 1024 * 1024;
const COMMIT_HASH = /^[0-9a-f]{40,64}$/;
/** Settings that would run code or open a prompt on Doku's behalf, pinned. */
const SAFE_CONFIG = [
  `core.hooksPath=${devNull}`,
  'core.fsmonitor=false',
  'core.pager=cat',
  'core.quotePath=false',
  'commit.gpgsign=false',
  'tag.gpgsign=false',
  'log.showSignature=false',
  `gpg.program=${devNull}`,
  `gpg.ssh.program=${devNull}`,
  `gpg.x509.program=${devNull}`,
  'diff.external=',
  // A commit may start automatic maintenance (gc), which runs commands the config names.
  'maintenance.auto=false',
  'gc.auto=0',
  'gc.autoPackLimit=0',
  // No network, ever (a missing object of a partial clone would otherwise be fetched).
  'protocol.allow=never',
  // A bare layout is used only when named (`--git-dir`), never found by walking up (Git 2.38+).
  'safe.bareRepository=explicit',
].flatMap((setting) => ['-c', setting]);
/**
 * The settings a repository's own config (local, worktree, and the files they include) may hold for
 * Doku to use it: the ordinary ones `git init`, `clone`, `remote`, `branch` and LFS write. Anything
 * else (a partial clone's promisor remote, filters, helpers, any other extension) turns Git off for
 * that vault: the config came with the vault, from anywhere, and each new setting Git learns is a
 * new way for it to run a command. The user's global and system settings are theirs and stay.
 */
const ORDINARY_SETTING = new RegExp(
  [
    // core.worktree: a submodule's; where it points is checked by `repositoryLayout`.
    '^core\\.(repositoryformatversion|filemode|bare|logallrefupdates|ignorecase|precomposeunicode|symlinks|autocrlf|eol|safecrlf|sparsecheckout|sparsecheckoutcone|worktree)$',
    '^extensions\\.(objectformat|worktreeconfig|refstorage)$',
    '^user\\.(name|email|signingkey)$',
    // Signing is pinned off for Doku's commands: the user's own choice for theirs is harmless here.
    '^(commit|tag)\\.gpgsign$',
    '^remote\\..+\\.(url|pushurl|fetch|push|tagopt|mirror|prune)$',
    '^branch\\..+\\.(remote|pushremote|merge|rebase|description)$',
    '^submodule\\..+\\.(url|active|branch)$',
    '^submodule\\.active$',
    '^index\\.sparse$',
    '^gpg\\.format$',
    '^(init\\.defaultbranch|pull\\.(rebase|ff)|push\\.(default|autosetupremote)|fetch\\.prune)$',
    '^lfs\\.(repositoryformatversion|.+\\.access)$',
    '^maintenance\\.(auto|strategy)$',
    // No include: a file it names could appear after this check and before the next command.
  ].join('|'),
);

/** Repository settings that name a command `git add` would run (filters); their scope comes first. */
const FILTER_COMMAND = /^(local|worktree|command)\tfilter\.[^\n]*\.(clean|smudge|process) /im;

const exists = (path: string) => fs.lstat(path).then(() => true, () => false);

/** Folders of a Git folder a commit never writes in (other repositories' data, large and not ours to check). */
const NOT_WRITTEN = new Set(['modules', 'worktrees', 'lfs']);

/**
 * No link (or junction) in the Git folder where Git reads or a commit writes: HEAD, index, refs,
 * logs (appended to), COMMIT_EDITMSG (written in place), packed-refs, `objects` with its packs. A
 * link there would show another repository's files as this one's, or make the commit write into
 * another repository or over another file.
 */
async function writesStayInside(gitDir: string): Promise<boolean> {
  let left = 50_000;
  // In `objects`: its own entries, and everything in `pack` and `info`; the loose-object folders'
  // files are left out (thousands of them, and a link there must already know a hash to matter).
  const walk = async (folder: string, depth: number, inObjects: boolean): Promise<boolean> => {
    const entries = await fs.readdir(folder, { withFileTypes: true }).catch(() => null);
    if (!entries) return false;
    for (const entry of entries) {
      left -= 1;
      if (left < 0 || entry.isSymbolicLink()) return false;
      if (!entry.isDirectory() || (depth === 0 && NOT_WRITTEN.has(entry.name))) continue;
      if (inObjects && depth === 1 && entry.name !== 'pack' && entry.name !== 'info') continue;
      if (!(await walk(join(folder, entry.name), depth + 1, inObjects || (depth === 0 && entry.name === 'objects')))) return false;
    }
    return true;
  };
  return walk(gitDir, 0, false);
}

/**
 * Whether the vault holds another repository (a `.git` folder or file below its top, other than
 * the repository's own); too many entries to look through counts as yes. `.doku` is Doku's.
 */
async function holdsNestedRepository(vault: string, ownGit: string): Promise<boolean> {
  let left = 200_000;
  const walk = async (folder: string, top: boolean): Promise<boolean> => {
    // Asked the way Git asks (a stat of `<folder>/.git`), so the file system's case folding
    // (`.GIT` on Windows and macOS) and unreadable folders count as Git would see them.
    const dotGit = join(folder, '.git');
    if (dotGit !== ownGit && (await exists(dotGit))) return true;
    const entries = await fs.readdir(folder, { withFileTypes: true }).catch(() => null);
    if (!entries) return true; // cannot look inside: Git may still find a repository there
    for (const entry of entries) {
      left -= 1;
      if (left < 0) return true;
      if (entry.name.toLowerCase() === '.git' || (top && entry.name.toLowerCase() === '.doku')) continue;
      if (entry.isDirectory() && !entry.isSymbolicLink() && (await walk(join(folder, entry.name), false))) return true;
    }
    return false;
  };
  return walk(vault, true);
}

/** A network path (`\\host\share`, `//host/share`, `\\?\…`): opening one could send the user's credentials. */
const NETWORK_PATH = /^\s*[\\/]{2}/;

/**
 * Before any Git command: at every level from the vault up (Git goes on up past a `.git` it cannot
 * use), the `.git` file or folder, a bare layout, `commondir`, and the configs they lead to, read
 * by Doku itself. A network path there is refused before Git follows it (on Windows that alone
 * would open a connection to the named host); so is any link on the way, which Doku would have to
 * follow to read it.
 */
async function pointsToNetwork(rootPath: string): Promise<boolean> {
  const isLink = async (path: string) => (await fs.lstat(path).catch(() => null))?.isSymbolicLink() === true;
  for (let folder = resolve(rootPath); ; folder = dirname(folder)) {
    const dotGit = join(folder, '.git');
    const stat = await fs.lstat(dotGit).catch(() => null);
    if (stat?.isSymbolicLink()) return true;
    let gitDir: string | null = null;
    if (stat?.isFile()) {
      const text = await fs.readFile(dotGit, 'utf-8').catch(() => '');
      const named = /^gitdir:\s*(.*)$/m.exec(text)?.[1]?.trim() ?? '';
      if (NETWORK_PATH.test(named)) return true;
      gitDir = resolve(folder, named);
    } else if (stat) {
      gitDir = dotGit;
    } else if ((await exists(join(folder, 'HEAD'))) && (await exists(join(folder, 'objects')))) {
      gitDir = folder; // a bare layout Git would find here (when it is allowed to)
    }
    if (gitDir) {
      if (await isLink(gitDir)) return true;
      const commondirFile = join(gitDir, 'commondir');
      if (await isLink(commondirFile)) return true;
      const commondir = (await fs.readFile(commondirFile, 'utf-8').catch(() => '')).trim();
      if (NETWORK_PATH.test(commondir)) return true;
      const folders = commondir ? [gitDir, resolve(gitDir, commondir)] : [gitDir];
      for (const named of folders) {
        if (await isLink(named)) return true;
        for (const file of ['config', 'config.worktree']) {
          const path = join(named, file);
          if (await isLink(path)) return true;
          if (configNamesNetwork(await fs.readFile(path, 'utf-8').catch(() => ''))) return true;
        }
      }
    }
    if (dirname(folder) === folder) return false;
  }
}

/**
 * Whether a config file's text could name a network place: any include (files this check does not
 * read), or two slashes of either kind anywhere once quotes and line continuations are taken out,
 * except right after a URL scheme's `:`. Strict on purpose: a false yes only turns Git off.
 */
function configNamesNetwork(text: string): boolean {
  if (/\[\s*include/i.test(text)) return true; // anywhere: a section header need not start its line
  const flat = text.replace(/\\\r?\n/g, '').replace(/"/g, '');
  return /(^|[^:])[\\/]{2}/m.test(flat);
}

/** Whether `child` is `parent` or inside it (real paths). */
function within(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

/** The absolute path of `git` on the PATH (absolute folders only, none inside `exclude`); null without Git. */
async function findGit(exclude: string): Promise<string | null> {
  exclude = await fs.realpath(exclude).catch(() => exclude);
  const names = process.platform === 'win32' ? ['git.exe', 'git.com'] : ['git'];
  const inside = (folder: string) => {
    const rel = relative(exclude, folder);
    return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
  };
  for (const folder of (process.env.PATH ?? '').split(delimiter)) {
    if (!folder || !isAbsolute(folder)) continue;
    // By the real place: a PATH folder that is a link into the vault is the vault.
    const real = await fs.realpath(folder).catch(() => null);
    if (!real || inside(resolve(folder)) || inside(real)) continue;
    for (const name of names) {
      const file = join(folder, name);
      try {
        await fs.access(file, process.platform === 'win32' ? constants.F_OK : constants.X_OK);
        if ((await fs.stat(file)).isFile()) return file;
      } catch {
        // not here
      }
    }
  }
  return null;
}

export class GitBridge {
  private executable: Promise<string | null> | null = null;

  constructor(private readonly rootPath: string) {}

  /**
   * The top folder of the repository holding the vault; null without Git, outside a repository,
   * when the repository's work tree does not hold the vault (a `core.worktree` pointing elsewhere
   * would make `.` mean files outside the vault), or when its Git data belongs to another work tree
   * (a `.git` file, or a `commondir`, naming some other project's repository).
   */
  async repository(): Promise<string | null> {
    return (await this.repositoryLayout())?.top ?? null;
  }

  /**
   * Whether Doku may commit here on its own: a plain repository (its Git folder inside the work
   * tree, all its own: no `commondir`, no links where a commit writes) whose config names no filter
   * command. Linked worktrees and submodules keep their history readable, not committed to.
   */
  async canCommit(): Promise<boolean> {
    return (await this.committable()) !== null;
  }

  /** The checked Git folder and work tree to commit in, or null when Doku may not (see `canCommit`). */
  private async committable(): Promise<{ realGit: string; realTop: string } | null> {
    const layout = await this.repositoryLayout();
    if (!layout?.plain || !(await writesStayInside(layout.realGit)) || (await this.namesFilters())) return null;
    // A repository inside this one has a config of its own that `git add` would obey (it checks
    // whether that one is dirty, running its filters): tracked (a gitlink) or about to be.
    const staged = await this.git(['ls-files', '-z', '--stage', '--', ':/']);
    if (!staged.ok || /(^|\0)160000 /.test(staged.stdout)) return null;
    const realRoot = await fs.realpath(this.rootPath).catch(() => null);
    if (!realRoot || (await holdsNestedRepository(realRoot, join(layout.realTop, '.git')))) return null;
    return { realGit: layout.realGit, realTop: layout.realTop };
  }

  /**
   * Checked again on every call, never kept: a synced folder can change under an open vault (a
   * `commondir` written, `.git` swapped for a link), and a `git init` after opening counts too.
   */
  private async repositoryLayout(): Promise<{ top: string; realTop: string; realGit: string; plain: boolean } | null> {
    const line = (result: { ok: boolean; stdout: string }) => (result.ok ? result.stdout.replace(/\r?\n$/, '') : '');
    if (await pointsToNetwork(this.rootPath)) return null;
    const [shown, dir, common] = await Promise.all([
      this.git(['rev-parse', '--show-toplevel']),
      this.git(['rev-parse', '--absolute-git-dir']),
      this.git(['rev-parse', '--git-common-dir']),
    ]);
    const top = line(shown);
    if (!top || !line(dir) || !line(common) || !(await this.ordinaryConfig())) return null;
    // --git-common-dir may answer relative to the working folder.
    const [realTop, realRoot, realGit, realCommon] = await Promise.all(
      [top, this.rootPath, line(dir), resolve(this.rootPath, line(common))].map((path) => fs.realpath(path).catch(() => null)),
    );
    if (!realTop || !realRoot || !realGit || !realCommon || !within(realTop, realRoot)) return null;
    // Objects borrowed from another store (`objects/info/alternates`) would be read from outside the vault.
    if (await exists(join(realCommon, 'objects', 'info', 'alternates'))) return null;
    // Links in the Git folder (objects, refs, packs…) would read another repository as this one.
    if (!(await writesStayInside(realCommon)) || (realGit !== realCommon && !(await writesStayInside(realGit)))) return null;
    const own = realCommon === realGit && !(await exists(join(realGit, 'commondir')));
    if (own && within(realTop, realGit)) {
      // Plain: `<top>/.git` is that very folder, not a link to it.
      const dotGit = await fs.lstat(join(realTop, '.git')).catch(() => null);
      const plain = dotGit !== null && dotGit.isDirectory() && !dotGit.isSymbolicLink() && realGit === join(realTop, '.git');
      return { top, realTop, realGit, plain };
    }
    if (own && (await this.submoduleOf(realGit, realTop))) return { top, realTop, realGit, plain: false };
    if (!own && (await this.worktreeOf(realGit, realCommon, realTop))) return { top, realTop, realGit, plain: false };
    return null;
  }

  /**
   * A linked worktree: its Git folder is `<common>/worktrees/<name>` and says (in `gitdir`) that it
   * belongs to `<top>/.git`. Both are written by `git worktree add`; a vault cannot plant them in
   * someone else's repository.
   */
  private async worktreeOf(realGit: string, realCommon: string, realTop: string): Promise<boolean> {
    const listed = await fs.realpath(join(realCommon, 'worktrees', basename(realGit))).catch(() => null);
    if (listed !== realGit) return false;
    const linked = await fs.readFile(join(realGit, 'gitdir'), 'utf-8').catch(() => null);
    if (linked === null) return false;
    const [back, own] = await Promise.all([fs.realpath(resolve(realGit, linked.trim())).catch(() => null), fs.realpath(join(realTop, '.git')).catch(() => null)]);
    return back !== null && back === own;
  }

  /** A submodule: its Git folder (in the superproject) says its `core.worktree` is `top`. */
  private async submoduleOf(realGit: string, realTop: string): Promise<boolean> {
    const worktree = await this.git(['config', '--file', join(realGit, 'config'), '--get', 'core.worktree']);
    if (!worktree.ok) return false;
    return (await fs.realpath(resolve(realGit, worktree.stdout.replace(/\r?\n$/, ''))).catch(() => null)) === realTop;
  }

  /** Commits that touched a note of the vault, newest first (following renames). */
  async log(path: string, limit = 50): Promise<GitCommit[]> {
    return (await this.history(path, limit)).map(({ commit }) => commit);
  }

  /** A note as it was in a commit (under the name it had then); null when the commit does not have it. */
  async show(hash: string, path: string): Promise<string | null> {
    const top = await this.repository();
    if (!top || !COMMIT_HASH.test(hash)) return null;
    const now = relative(top, `${this.rootPath}${sep}${path.split('/').join(sep)}`).split(sep).join('/');
    const then = (await this.history(path, 1000)).find(({ commit }) => commit.hash === hash)?.file ?? now;
    // cat-file: the stored bytes, without the text conversion or filters `show` could apply.
    const result = await this.git(['cat-file', 'blob', `${hash}:${then}`]);
    return result.ok ? result.stdout : null;
  }

  /**
   * Commits whatever changed inside the vault folder (nothing outside it, nor Doku's `.doku` data).
   * Returns false when there was nothing to commit, no Git, no repository, or changes the user has
   * staged (their index is left as it is); a commit that fails leaves nothing staged.
   */
  async commitVault(message: string): Promise<boolean> {
    const checked = await this.committable();
    if (!checked) return false;
    // The folders just checked, named outright, so `.git` cannot send the index and objects
    // elsewhere from now on. Refs still follow a `commondir` file (Git's files backend reads it
    // whatever GIT_COMMON_DIR says), so its absence is checked again right before the commit.
    const git = (args: string[]) =>
      this.git([`--git-dir=${checked.realGit}`, `--work-tree=${checked.realTop}`, ...args], { GIT_COMMON_DIR: checked.realGit });
    if (!(await git(['diff', '--cached', '--quiet', '--no-ext-diff', '--no-textconv'])).ok) return false; // the user's staged work
    if (!(await git(['add', '-A', '--', ...VAULT_PATHSPEC])).ok) {
      await git(['reset', '-q']);
      return false;
    }
    if ((await git(['diff', '--cached', '--quiet', '--no-ext-diff', '--no-textconv', '--', ...VAULT_PATHSPEC])).ok) return false; // nothing staged here
    const dotGit = await fs.lstat(join(checked.realTop, '.git')).catch(() => null);
    if (
      !dotGit?.isDirectory() ||
      dotGit.isSymbolicLink() ||
      (await exists(join(checked.realGit, 'commondir'))) ||
      (await exists(join(checked.realGit, 'objects', 'info', 'alternates')))
    ) {
      await git(['reset', '-q']);
      return false;
    }
    if ((await git(['commit', '-q', '--no-verify', '-m', message, '--', ...VAULT_PATHSPEC])).ok) return true;
    await git(['reset', '-q']);
    return false;
  }

  /**
   * Whether the repository's own config holds only ordinary settings (`ORDINARY_SETTING`). A Git
   * that cannot say where each setting comes from (before 2.26) cannot tell: no.
   */
  private async ordinaryConfig(): Promise<boolean> {
    const result = await this.git(['config', '--show-scope', '--includes', '--list', '-z']);
    if (!result.ok) return false;
    const tokens = result.stdout.split('\0');
    for (let index = 0; index + 1 < tokens.length; index += 2) {
      const scope = tokens[index]!;
      if (scope !== 'local' && scope !== 'worktree') continue; // global, system: the user's; command: Doku's own
      const entry = tokens[index + 1]!;
      const cut = entry.indexOf('\n');
      const key = (cut === -1 ? entry : entry.slice(0, cut)).toLowerCase();
      const value = cut === -1 ? '' : entry.slice(cut + 1);
      if (!ORDINARY_SETTING.test(key)) return false;
      if (key === 'core.repositoryformatversion' && value !== '0' && value !== '1') return false;
    }
    return true;
  }

  /**
   * Whether the repository's own config (or a file it includes, or the environment) names a filter
   * command. Filters of the user's global or system config (Git LFS, say) are theirs and stay.
   */
  async namesFilters(): Promise<boolean> {
    const result = await this.git(['config', '--show-scope', '--includes', '--get-regexp', '^filter\\.']);
    // 1: no filter at all; any other failure (a Git without --show-scope, before 2.26) cannot tell: refuse.
    if (!result.ok) return result.code !== 1;
    return FILTER_COMMAND.test(result.stdout);
  }

  /** The commits of a note with the file name it had in each (relative to the repository). */
  private async history(path: string, limit: number): Promise<{ commit: GitCommit; file: string | null }[]> {
    if (!(await this.repository())) return [];
    // Literal: names like `[Draft] Plan.md` are file names, not patterns.
    // -z: file names as they are (accents, quotes, new lines), each record `header\0\nfile\0`.
    const result = await this.git([
      '--literal-pathspecs',
      'log',
      '-z',
      '--follow',
      '--no-ext-diff',
      '--no-textconv',
      `-n${limit}`,
      '--name-only',
      '--format=%x1e%H%x1f%an%x1f%at%x1f%s',
      '--',
      path,
    ]);
    if (!result.ok) return [];
    return result.stdout
      .split('\x1e')
      .filter((record) => record.trim())
      .map((record) => {
        const [header = '', ...files] = record.split('\0');
        const [hash = '', author = '', at = '0', subject = ''] = header.split('\x1f');
        const file = files.map((name) => name.replace(/^\n/, '')).find((name) => name !== '') ?? null;
        return { commit: { hash, author, time: Number(at) * 1000, subject }, file };
      })
      .filter(({ commit }) => COMMIT_HASH.test(commit.hash));
  }

  private async git(args: string[], extra: Record<string, string> = {}): Promise<{ ok: boolean; code: number | null; stdout: string }> {
    this.executable ??= findGit(this.rootPath);
    const executable = await this.executable;
    if (!executable) return { ok: false, code: null, stdout: '' };
    return new Promise((done) => {
      execFile(
        executable,
        [...SAFE_CONFIG, ...args],
        { cwd: this.rootPath, timeout: TIMEOUT, maxBuffer: MAX_OUTPUT, windowsHide: true, env: { ...gitEnvironment(), ...extra } },
        (error, stdout) => done({ ok: !error, code: error ? (typeof error.code === 'number' ? error.code : null) : 0, stdout: String(stdout) }),
      );
    });
  }
}

/**
 * Doku's environment without the `GIT_*` variables it may have been started with (`GIT_DIR`,
 * `GIT_WORK_TREE`, `GIT_INDEX_FILE` would point the commands at another repository), plus its own.
 */
function gitEnvironment(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) if (!/^GIT_/i.test(key)) env[key] = value;
  // GIT_NO_LAZY_FETCH: never fetch a missing object (Git 2.44+). Older ones: the repository Doku
  // works in is kept off promisor setups by `ORDINARY_SETTING`, nested ones are never committed
  // around, and `protocol.allow=never` reaches any child Git.
  return { ...env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', GIT_NO_LAZY_FETCH: '1', LC_ALL: 'C' };
}
