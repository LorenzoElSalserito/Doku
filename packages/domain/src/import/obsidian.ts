import { isMarkdownPath, noteTitleFromPath, vaultPathBasename, vaultPathDirname } from '../vault/paths';
import { JOURNAL_FOLDER } from '../tasks/journal';
import { mapProseLines, rebaseMarkdownLinks, rewriteWikiTargets } from './links';
import { PathAllocator, safePath } from './names';
import { emptyReport, reportIssue, type ImportEntry, type ImportFile, type ImportPlan, isSystemFile } from './types';

/**
 * Obsidian vaults (PRD V2.19): a folder of Markdown Doku already reads. The import copies it,
 * leaves Obsidian's own settings out, turns the bookmarks into a note, and moves the daily
 * notes into `journals/` when their name format is one Doku knows. Dataview fields at the
 * start of a line (`key:: value`) are already properties in Doku.
 */

export interface ObsidianLabels {
  /** Title of the note made from the bookmarks. */
  bookmarks: string;
}

/** Folders of the source that hold an app's data, not notes. */
const APP_FOLDERS = ['.obsidian', '.trash', '.git', '.doku', '.github'];
/** Files of the operating system nobody wants in a vault. */

/** Moment.js daily note format → Doku's (`YYYY-MM-DD` → `yyyy-MM-dd`), or null when Doku has no such format. */
export function dokuJournalFormat(moment: string): string | null {
  const m = /^(YYYY|MM|DD)([-_.])(YYYY|MM|DD)\2(YYYY|MM|DD)$/.exec(moment.trim());
  if (!m || new Set([m[1], m[3], m[4]]).size !== 3) return null;
  const token = (part: string) => (part === 'YYYY' ? 'yyyy' : part === 'DD' ? 'dd' : 'MM');
  return `${token(m[1]!)}${m[2]}${token(m[3]!)}${m[2]}${token(m[4]!)}`;
}

/** Whether `name` (no extension) is a date written in the Moment format `moment` (one of those `dokuJournalFormat` accepts). */
function isDateName(name: string, moment: string): boolean {
  const pattern = moment.replace('YYYY', '(\\d{4})').replace('MM', '(\\d{2})').replace('DD', '(\\d{2})').replace(/[-_.]/g, (c) => `\\${c}`);
  return new RegExp(`^${pattern}$`).test(name);
}

function parseJson(text: string | undefined): unknown {
  if (text === undefined) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

interface DailyNotes {
  folder: string;
  moment: string;
}

/** Where Obsidian keeps the daily notes, when the core plugin is on and its format is one Doku knows. */
function dailyNotes(byPath: Map<string, ImportEntry>): DailyNotes | null {
  const plugins = parseJson(byPath.get('.obsidian/core-plugins.json')?.text);
  const enabled = Array.isArray(plugins) ? plugins.includes('daily-notes') : plugins && typeof plugins === 'object' ? (plugins as Record<string, unknown>)['daily-notes'] === true : false;
  const settings = parseJson(byPath.get('.obsidian/daily-notes.json')?.text);
  if (!enabled && !settings) return null;
  const record = settings && typeof settings === 'object' ? (settings as Record<string, unknown>) : {};
  const folder = typeof record.folder === 'string' ? record.folder.replace(/^\/+|\/+$/g, '') : '';
  const moment = typeof record.format === 'string' && record.format.trim() !== '' ? record.format.trim() : 'YYYY-MM-DD';
  return dokuJournalFormat(moment) ? { folder, moment } : null;
}

interface Bookmark {
  title: string;
  path?: string;
  subpath?: string;
  items?: Bookmark[];
}

function bookmarks(byPath: Map<string, ImportEntry>): Bookmark[] {
  const read = (raw: unknown): Bookmark[] => {
    if (!Array.isArray(raw)) return [];
    const out: Bookmark[] = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      const title = typeof record.title === 'string' ? record.title : '';
      if (record.type === 'group') out.push({ title: title || '…', items: read(record.items) });
      else if ((record.type === 'file' || record.type === 'heading' || record.type === 'block') && typeof record.path === 'string') {
        out.push({ title, path: record.path, subpath: typeof record.subpath === 'string' ? record.subpath : undefined });
      }
    }
    return out;
  };
  const current = parseJson(byPath.get('.obsidian/bookmarks.json')?.text) as { items?: unknown } | null;
  if (current?.items) return read(current.items);
  const legacy = parseJson(byPath.get('.obsidian/starred.json')?.text) as { items?: unknown } | null;
  return legacy?.items ? read(legacy.items) : [];
}

export function planObsidianImport(entries: readonly ImportEntry[], labels: ObsidianLabels): ImportPlan {
  const report = emptyReport('obsidian');
  const byPath = new Map(entries.map((entry) => [entry.path, entry]));
  const daily = dailyNotes(byPath);
  const journalFormat = daily ? dokuJournalFormat(daily.moment) : null;
  const allocator = new PathAllocator();

  // Where every file goes.
  const moves = new Map<string, string>();
  const skippedFolders = new Set<string>();
  const kept: ImportEntry[] = [];
  for (const entry of entries) {
    const top = entry.path.split('/')[0]!;
    if (APP_FOLDERS.includes(top)) {
      if (!skippedFolders.has(top)) reportIssue(report, 'skipped', { code: 'app-file-skipped', path: top });
      skippedFolders.add(top);
      continue;
    }
    if (isSystemFile(entry.path)) continue;
    kept.push(entry);
  }
  const isDaily = (path: string) =>
    daily !== null && isMarkdownPath(path) && vaultPathDirname(path) === daily.folder && isDateName(noteTitleFromPath(path), daily.moment) && daily.folder !== JOURNAL_FOLDER;
  // Daily notes first, so `journals/` names stay as they were.
  const ordered = [...kept.filter((entry) => isDaily(entry.path)), ...kept.filter((entry) => !isDaily(entry.path))];
  for (const entry of ordered) {
    const wanted = isDaily(entry.path) ? `${JOURNAL_FOLDER}/${vaultPathBasename(entry.path)}` : entry.path;
    const path = allocator.allocate(safePath(wanted));
    if (path !== wanted) reportIssue(report, 'warnings', { code: 'renamed', path: entry.path, detail: path });
    moves.set(entry.path, path);
  }

  // Path-qualified wikilinks to files that moved (`[[Daily/2024-01-02]]`); titles stay the same.
  const byOldTarget = new Map<string, string>();
  // Titles that changed (a name made safe, or apart from another): links by title follow.
  const byOldTitle = new Map<string, string>();
  for (const [from, to] of moves) {
    if (from === to) continue;
    byOldTarget.set(from.toLowerCase(), to);
    if (!isMarkdownPath(from)) continue;
    byOldTarget.set(from.replace(/\.(md|markdown|mdown)$/i, '').toLowerCase(), to.replace(/\.(md|markdown|mdown)$/i, ''));
    if (noteTitleFromPath(to) !== noteTitleFromPath(from)) byOldTitle.set(noteTitleFromPath(from).toLowerCase(), noteTitleFromPath(to));
  }
  const renameWiki = (target: string) => (target.includes('/') ? byOldTarget : byOldTitle).get(target.toLowerCase()) ?? null;

  const files: ImportFile[] = [];
  for (const entry of ordered) {
    const path = moves.get(entry.path)!;
    if (!isMarkdownPath(entry.path)) {
      files.push({ path, from: entry.path });
      report.attachments++;
      continue;
    }
    if (entry.text === undefined) {
      reportIssue(report, 'skipped', { code: 'unreadable', path: entry.path });
      continue;
    }
    let text = rebaseMarkdownLinks(entry.text, entry.path, path, (source) => moves.get(source) ?? null);
    text = rewriteWikiTargets(text, renameWiki);
    let inline = 0;
    mapProseLines(text, (line) => {
      inline += (line.match(/[[(][\p{L}\p{N}_][\p{L}\p{N}\p{M}_\-./?! ]*::[ \t][^\])]*[\])]/gu) ?? []).length;
      return line;
    });
    if (inline > 0) reportIssue(report, 'warnings', { code: 'inline-field-kept', path: entry.path, detail: String(inline) });
    files.push({ path, content: text });
    report.notes++;
    if (path.startsWith(`${JOURNAL_FOLDER}/`)) report.journals++;
  }

  const marks = bookmarks(byPath);
  if (marks.length > 0) {
    const path = allocator.allocate(safePath(`${labels.bookmarks}.md`));
    const lines: string[] = [`# ${labels.bookmarks}`, ''];
    const write = (items: Bookmark[], depth: number) => {
      for (const item of items) {
        const indent = '  '.repeat(depth);
        if (item.items) {
          lines.push(`${indent}- ${item.title}`);
          write(item.items, depth + 1);
          continue;
        }
        const target = moves.get(item.path!);
        if (!target) {
          reportIssue(report, 'warnings', { code: 'link-not-found', path: '.obsidian/bookmarks.json', detail: item.path });
          continue;
        }
        const name = isMarkdownPath(target) ? target.replace(/\.(md|markdown|mdown)$/i, '') : target;
        const sub = item.subpath ? item.subpath : '';
        // `|`, brackets and line ends would end the link early.
        const title = item.title?.replace(/[[\]|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
        lines.push(`${indent}- [[${name}${sub}${title ? `|${title}` : ''}]]`);
      }
    };
    write(marks, 0);
    files.push({ path, content: `${lines.join('\n')}\n` });
    report.notes++;
  }

  return { files, report, ...(journalFormat && journalFormat !== 'yyyy-MM-dd' ? { config: { journal: { format: journalFormat } } } : {}) };
}
