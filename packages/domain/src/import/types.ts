/**
 * Import of notes from other apps (PRD V2.19): the plan an importer makes from the files of a
 * source, before anything is written. Pure data: the infrastructure reads the source and
 * writes the plan into a new folder; the source is never changed.
 */

import { isMarkdownPath } from '../vault/paths';

export type ImportKind = 'obsidian' | 'logseq' | 'notion';

/** A file of the source: its path inside the source (`/` separated), its size, and its text when it is one Doku reads. */
export interface ImportEntry {
  path: string;
  size: number;
  /** Text of Markdown, CSV, EDN, JSON and similar files; absent for files copied as they are. */
  text?: string;
}

/** A file of the new vault: written from `content`, or copied byte for byte from the source entry `from`. */
export type ImportFile = { path: string; content: string; from?: undefined } | { path: string; from: string; content?: undefined };

/**
 * Something the person should know: `code` names it (the window words it), `path` is the file
 * of the source it is about, `detail` a short value (a new name, a count, a property).
 */
export interface ImportIssue {
  code: ImportIssueCode;
  path: string;
  detail?: string;
}

export type ImportIssueCode =
  /** A name was changed so it can be a file name everywhere, or to stay apart from another one. */
  | 'renamed'
  /** Org-mode pages are not converted. */
  | 'org-not-supported'
  /** A Logseq whiteboard is not converted. */
  | 'whiteboard-not-supported'
  /** An advanced Logseq query was kept as code, not run. */
  | 'advanced-query-kept'
  /** A Dataview field inside a line (`[key:: value]`) stays text. */
  | 'inline-field-kept'
  /** A file that is not part of the notes (app settings, backups, trash) was left out. */
  | 'app-file-skipped'
  /** A link or a link to a file could not be followed to an imported file. */
  | 'link-not-found'
  /** A database row without its page: a note was made from the row alone. */
  | 'row-without-page'
  /** A file of the source could not be read (damaged, encrypted, a name that would leave the folder). */
  | 'unreadable'
  /** A link (symbolic link) in the source: not followed. */
  | 'link-skipped'
  /** A file was left out because the archive or the folder holds too many, or it is too large. */
  | 'too-large';

export interface ImportReport {
  kind: ImportKind;
  /** Markdown notes written. */
  notes: number;
  /** Other files copied (images, PDFs, …). */
  attachments: number;
  /** Daily notes among the notes. */
  journals: number;
  /** Databases turned into a note with a table. */
  databases: number;
  /** Converted, with something to know. */
  warnings: ImportIssue[];
  /** Not converted. */
  skipped: ImportIssue[];
  /** How many issues of each code there were: the lists keep the first `MAX_ISSUES_PER_CODE`. */
  counts: Partial<Record<ImportIssueCode, number>>;
}

export interface ImportPlan {
  files: ImportFile[];
  report: ImportReport;
  /** `.doku/config.json` of the new vault, when the source has settings Doku keeps (the daily note format). */
  config?: Record<string, unknown>;
}

/** At most this many issues of one code are listed (the count is still right). */
export const MAX_ISSUES_PER_CODE = 200;

export function emptyReport(kind: ImportKind): ImportReport {
  return { kind, notes: 0, attachments: 0, journals: 0, databases: 0, warnings: [], skipped: [], counts: {} };
}

/** Adds an issue to the report: counted always, listed while its code has fewer than the cap. */
export function reportIssue(report: ImportReport, list: 'warnings' | 'skipped', issue: ImportIssue): void {
  const count = (report.counts[issue.code] ?? 0) + 1;
  report.counts[issue.code] = count;
  if (count <= MAX_ISSUES_PER_CODE) report[list].push(issue);
}

/**
 * True for the files an importer reads (its notes, Notion's databases, the app's own settings);
 * everything else is copied byte for byte, whatever its size.
 */
export function importReads(kind: ImportKind, path: string): boolean {
  if (isMarkdownPath(path)) return true;
  if (kind === 'notion') return /\.csv$/i.test(path);
  if (kind === 'obsidian') return /^\.obsidian\/[^/]+\.json$/i.test(path);
  return path === 'logseq/config.edn';
}

/** Files the system leaves in folders (Finder, Explorer): never imported. */
export function isSystemFile(path: string): boolean {
  return /^(\.DS_Store|Thumbs\.db|desktop\.ini)$/i.test(path.split('/').pop() ?? path);
}
