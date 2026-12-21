import { isMarkdownPath, noteTitleFromPath } from '../vault/paths';
import { JOURNAL_FOLDER } from '../tasks/journal';
import { rebaseMarkdownLinks, rewriteWikiTargets } from './links';
import { PathAllocator, safePath, safeSegment } from './names';
import { emptyReport, reportIssue, type ImportEntry, type ImportFile, type ImportPlan, isSystemFile } from './types';

/**
 * Logseq graphs (PRD V2.19): `pages/` become the notes of the vault (namespaces `a/b` as
 * folders), `journals/` stay the daily notes, `key:: value` properties and `id::` block ids are
 * kept as Doku reads them, `{{query}}` runs as it is. Advanced queries are kept as code; Org-mode
 * pages and whiteboards are not converted, and the report says so.
 */

/** The few settings of `logseq/config.edn` the import uses. */
export interface LogseqConfig {
  /** How journal pages are titled (and linked): `MMM do, yyyy` by default. */
  pageTitleFormat: string;
  /** How journal files are named: `yyyy_MM_dd` by default. */
  fileNameFormat: string;
  /** `:triple-lowbar` names namespaces `a___b.md`; the legacy format `a%2Fb.md`. */
  tripleLowbar: boolean;
}

export function parseLogseqConfig(source: string | undefined): LogseqConfig {
  const text = source === undefined ? undefined : withoutEdnComments(source);
  const string = (key: string) => (text ? new RegExp(`:${key}\\s+"([^"]*)"`).exec(text)?.[1] : undefined);
  return {
    pageTitleFormat: string('journal/page-title-format') ?? 'MMM do, yyyy',
    fileNameFormat: string('journal/file-name-format') ?? 'yyyy_MM_dd',
    tripleLowbar: text ? /:file\/name-format\s+:triple-lowbar/.test(text) : false,
  };
}

/** EDN without its `;` comments (Logseq's template shows commented examples before the settings). */
function withoutEdnComments(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      let quoted = false;
      for (let index = 0; index < line.length; index++) {
        const char = line[index];
        if (char === '\\' && quoted) index++;
        else if (char === '"') quoted = !quoted;
        else if (char === ';' && !quoted) return line.slice(0, index);
      }
      return line;
    })
    .join('\n');
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * A matcher for journal titles written in a date-fns format (`MMM do, yyyy` → "Dec 19th, 2026"):
 * the date it names, as `{ y, m, d }`, or null.
 */
export function journalTitleMatcher(format: string): (title: string) => { y: number; m: number; d: number } | null {
  const groups: ('y' | 'M' | 'MMM' | 'MMMM' | 'd' | 'skip')[] = [];
  let pattern = '';
  const tokens = /yyyy|MMMM|MMM|MM|M|do|dd|d|EEEE|EEE|EE|E|'[^']*'|./g;
  for (const token of format.match(tokens) ?? []) {
    switch (token) {
      case 'yyyy':
        pattern += '(\\d{4})';
        groups.push('y');
        break;
      case 'MMMM':
        pattern += `(${MONTHS.join('|')})`;
        groups.push('MMMM');
        break;
      case 'MMM':
        pattern += `(${MONTHS.map((month) => month.slice(0, 3)).join('|')})`;
        groups.push('MMM');
        break;
      case 'MM':
      case 'M':
        pattern += token === 'MM' ? '(\\d{2})' : '(\\d{1,2})';
        groups.push('M');
        break;
      case 'do':
        pattern += '(\\d{1,2})(?:st|nd|rd|th)';
        groups.push('d');
        break;
      case 'dd':
      case 'd':
        pattern += token === 'dd' ? '(\\d{2})' : '(\\d{1,2})';
        groups.push('d');
        break;
      case 'EEEE':
        pattern += `(?:${DAYS.join('|')})`;
        break;
      case 'EEE':
      case 'EE':
      case 'E':
        pattern += `(?:${DAYS.map((day) => day.slice(0, 3)).join('|')})`;
        break;
      default:
        pattern += token.startsWith("'") ? token.slice(1, -1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  const re = new RegExp(`^${pattern}$`, 'i');
  return (title) => {
    const m = re.exec(title.trim());
    if (!m) return null;
    let y = 0;
    let month = 0;
    let d = 0;
    groups.forEach((group, i) => {
      const value = m[i + 1]!;
      if (group === 'y') y = Number(value);
      else if (group === 'M') month = Number(value);
      else if (group === 'MMMM' || group === 'MMM') month = MONTHS.findIndex((name) => name.slice(0, value.length).toLowerCase() === value.toLowerCase()) + 1;
      else if (group === 'd') d = Number(value);
    });
    if (!y || month < 1 || month > 12 || d < 1 || d > 31) return null;
    return { y, m: month, d };
  };
}

/** A journal file name in a date-fns format with yyyy, MM and dd (`yyyy_MM_dd` → `2026_12_19`). */
function journalFileName(format: string, date: { y: number; m: number; d: number }): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return format.replace('yyyy', String(date.y)).replace('MM', pad(date.m)).replace('dd', pad(date.d));
}

/** The page title of a file of `pages/`: its `title::` property, else its name decoded. */
function pageTitle(entry: ImportEntry, config: LogseqConfig): string {
  const titled = /^(?:- )?title::[ \t]+(.+)$/m.exec(leadingProperties(entry.text ?? ''));
  if (titled) return titled[1]!.trim();
  let name = noteTitleFromPath(entry.path);
  if (config.tripleLowbar || name.includes('___')) name = name.replace(/___/g, '/');
  try {
    name = decodeURIComponent(name);
  } catch {
    // A name with a stray `%` stays as it is.
  }
  return name;
}

/** The first lines of a page while they are `key:: value` properties. */
function leadingProperties(text: string): string {
  const lines: string[] = [];
  for (const line of text.split('\n')) {
    if (!/^(?:- )?[\p{L}\p{N}_][\p{L}\p{N}\p{M}_\-./?!]*::(?:[ \t]|$)/u.test(line)) break;
    lines.push(line);
  }
  return lines.join('\n');
}

const ADMONITIONS = new Set(['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION', 'PINNED']);

/**
 * `#+BEGIN_X … #+END_X` blocks in Doku's terms: queries and source as fenced code, quotes and
 * notes as quotes and callouts. Returns the text and how many advanced queries it kept.
 */
export function convertOrgBlocks(text: string): { text: string; queries: number } {
  if (!text.includes('#+BEGIN_')) return { text, queries: 0 };
  const lines = text.split('\n');
  const out: string[] = [];
  let queries = 0;
  for (let i = 0; i < lines.length; i++) {
    const begin = /^(\s*(?:[-*] )?)#\+BEGIN_([A-Z]+)(?:[ \t]+(.*))?[ \t]*$/i.exec(lines[i]!);
    const end = begin ? lines.findIndex((line, j) => j > i && new RegExp(`^\\s*#\\+END_${begin[2]}\\s*$`, 'i').test(line)) : -1;
    if (!begin || end < 0) {
      out.push(lines[i]!);
      continue;
    }
    const prefix = begin[1]!;
    const indent = ' '.repeat(prefix.length);
    const kind = begin[2]!.toUpperCase();
    const body = lines.slice(i + 1, end).map((line) => (line.startsWith(indent) ? line.slice(indent.length) : line.trimStart()));
    if (kind === 'QUERY' || kind === 'SRC' || kind === 'EXAMPLE') {
      const language = kind === 'QUERY' ? 'logseq-query' : kind === 'SRC' ? (begin[3] ?? '').trim().split(/\s+/)[0] ?? '' : '';
      out.push(`${prefix}\`\`\`${language}`, ...body.map((line) => `${indent}${line}`), `${indent}\`\`\``);
      if (kind === 'QUERY') queries++;
    } else if (kind === 'QUOTE' || ADMONITIONS.has(kind)) {
      const head = kind === 'QUOTE' ? [] : [`[!${kind === 'PINNED' ? 'note' : kind.toLowerCase()}]`];
      const quoted = [...head, ...body].map((line) => (line === '' ? '>' : `> ${line}`));
      out.push(`${prefix}${quoted[0] ?? '>'}`, ...quoted.slice(1).map((line) => `${indent}${line}`));
    } else {
      out.push(...lines.slice(i, end + 1));
    }
    i = end;
  }
  return { text: out.join('\n'), queries };
}

export function planLogseqImport(entries: readonly ImportEntry[]): ImportPlan {
  const report = emptyReport('logseq');
  const byPath = new Map(entries.map((entry) => [entry.path, entry]));
  const config = parseLogseqConfig(byPath.get('logseq/config.edn')?.text);
  const isJournalTitle = journalTitleMatcher(config.pageTitleFormat);
  const allocator = new PathAllocator();
  const moves = new Map<string, string>();
  /** Page title (lower case) → its target in a wikilink of the new vault. */
  const titles = new Map<string, string>();
  const skippedFolders = new Set<string>();
  const kept: ImportEntry[] = [];

  for (const entry of entries) {
    const top = entry.path.split('/')[0]!;
    if (/\.org$/i.test(entry.path)) {
      reportIssue(report, 'skipped', { code: 'org-not-supported', path: entry.path });
      continue;
    }
    if (top === 'whiteboards') {
      reportIssue(report, 'skipped', { code: 'whiteboard-not-supported', path: entry.path });
      continue;
    }
    if (top === 'logseq' || top === '.git' || top === '.doku' || top === '.recycle' || top === 'bak') {
      if (!skippedFolders.has(top)) reportIssue(report, 'skipped', { code: 'app-file-skipped', path: top });
      skippedFolders.add(top);
      continue;
    }
    if (isSystemFile(entry.path)) continue;
    kept.push(entry);
  }

  // Journals keep their names; pages go to the root, a namespace as folders.
  const ordered = [...kept.filter((entry) => entry.path.startsWith('journals/')), ...kept.filter((entry) => !entry.path.startsWith('journals/'))];
  for (const entry of ordered) {
    let wanted = entry.path;
    if (entry.path.startsWith('pages/') && isMarkdownPath(entry.path)) {
      const title = pageTitle(entry, config);
      wanted = `${title.split('/').map((segment) => safeSegment(segment)).join('/')}.md`;
      const path = allocator.allocate(wanted);
      if (path !== wanted || title.split('/').some((segment) => safeSegment(segment) !== segment)) {
        reportIssue(report, 'warnings', { code: 'renamed', path: entry.path, detail: path });
      }
      moves.set(entry.path, path);
      titles.set(title.toLowerCase(), path.replace(/\.md$/, ''));
      continue;
    }
    const path = allocator.allocate(safePath(wanted));
    if (path !== wanted) reportIssue(report, 'warnings', { code: 'renamed', path: entry.path, detail: path });
    moves.set(entry.path, path);
  }

  // `[[Page]]` follows a page whose name changed, `[[Dec 19th, 2026]]` its journal file.
  const renameWiki = (target: string) => {
    const known = titles.get(target.toLowerCase());
    if (known !== undefined) return known === target ? null : known;
    const date = isJournalTitle(target);
    if (date) return { target: journalFileName(config.fileNameFormat, date), label: target };
    return null;
  };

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
    const blocks = convertOrgBlocks(entry.text);
    if (blocks.queries > 0) reportIssue(report, 'warnings', { code: 'advanced-query-kept', path: entry.path, detail: String(blocks.queries) });
    let text = rebaseMarkdownLinks(blocks.text, entry.path, path, (source) => moves.get(source) ?? null);
    text = rewriteWikiTargets(text, renameWiki);
    files.push({ path, content: text });
    report.notes++;
    if (path.startsWith(`${JOURNAL_FOLDER}/`)) report.journals++;
  }

  const journalFormat = /^(yyyy|MM|dd)([-_.])(yyyy|MM|dd)\2(yyyy|MM|dd)$/.test(config.fileNameFormat) ? config.fileNameFormat : null;
  return { files, report, ...(journalFormat && journalFormat !== 'yyyy-MM-dd' ? { config: { journal: { format: journalFormat } } } : {}) };
}
