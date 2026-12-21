/**
 * Daily notes (PRD V2.7): one file per day in `journals/`, named after the
 * date with a configurable pattern (`journal.format` in `.doku/config.json`,
 * ISO by default; Logseq writes `yyyy_MM_dd`). The vault config also holds
 * the preferred task workflow (`tasks.workflow`).
 */
import { parseIsoDate, type IsoDate } from './dates';
import type { TaskWorkflow } from './markers';

export const JOURNAL_FOLDER = 'journals';
export const DEFAULT_JOURNAL_FORMAT = 'yyyy-MM-dd';
/** Where the journal template lives, if the vault has one. */
export const JOURNAL_TEMPLATE_PATH = 'templates/Journal.md';

/** A pattern of `yyyy`, `MM` and `dd`, each once, joined by `-`, `_` or `.`. */
const FORMAT_RE = /^(yyyy|MM|dd)([-_.])(yyyy|MM|dd)\2(yyyy|MM|dd)$/;

export function isJournalFormat(format: string): boolean {
  const match = FORMAT_RE.exec(format);
  return Boolean(match && new Set([match[1], match[3], match[4]]).size === 3);
}

/** File name (with `.md`) of the journal of `iso`. */
export function journalFileName(iso: IsoDate, format: string = DEFAULT_JOURNAL_FORMAT): string {
  const [year, month, day] = iso.split('-') as [string, string, string];
  const pattern = isJournalFormat(format) ? format : DEFAULT_JOURNAL_FORMAT;
  return `${pattern.replace('yyyy', year).replace('MM', month).replace('dd', day)}.md`;
}

export function journalPath(iso: IsoDate, format: string = DEFAULT_JOURNAL_FORMAT): string {
  return `${JOURNAL_FOLDER}/${journalFileName(iso, format)}`;
}

function dateFromName(name: string, format: string): IsoDate | null {
  if (!isJournalFormat(format)) return null;
  const match = FORMAT_RE.exec(format)!;
  const parts = [match[1]!, match[3]!, match[4]!];
  const sep = match[2]!.replace('.', '\\.');
  const re = new RegExp(`^${parts.map((part) => (part === 'yyyy' ? '(\\d{4})' : '(\\d{2})')).join(sep)}$`);
  const found = re.exec(name);
  if (!found) return null;
  const value = (part: string) => found[parts.indexOf(part) + 1]!;
  const iso = `${value('yyyy')}-${value('MM')}-${value('dd')}`;
  return parseIsoDate(iso) ? iso : null;
}

/**
 * The date of a journal note (vault-relative path directly in `journals/`),
 * read with the vault's format, then ISO, then Logseq's `yyyy_MM_dd`.
 */
export function journalDateOf(path: string, format: string = DEFAULT_JOURNAL_FORMAT): IsoDate | null {
  const match = /^journals\/([^/]+)\.md$/i.exec(path.replace(/\\/g, '/').replace(/^\/+/, ''));
  if (!match) return null;
  const name = match[1]!;
  for (const candidate of [format, DEFAULT_JOURNAL_FORMAT, 'yyyy_MM_dd']) {
    const iso = dateFromName(name, candidate);
    if (iso) return iso;
  }
  return null;
}

export interface JournalSettings {
  format: string;
  workflow: TaskWorkflow;
}

export const DEFAULT_JOURNAL_SETTINGS: JournalSettings = { format: DEFAULT_JOURNAL_FORMAT, workflow: 'todo' };

function objectAt(value: unknown, key: string): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const inner = (value as Record<string, unknown>)[key];
  return typeof inner === 'object' && inner !== null && !Array.isArray(inner) ? (inner as Record<string, unknown>) : null;
}

/** `journal.format` and `tasks.workflow` of a vault config; defaults when missing or invalid. */
export function parseJournalSettings(configText: string | null): JournalSettings {
  if (!configText) return DEFAULT_JOURNAL_SETTINGS;
  let config: unknown;
  try {
    config = JSON.parse(configText);
  } catch {
    return DEFAULT_JOURNAL_SETTINGS;
  }
  const format = objectAt(config, 'journal')?.format;
  const workflow = objectAt(config, 'tasks')?.workflow;
  return {
    format: typeof format === 'string' && isJournalFormat(format) ? format : DEFAULT_JOURNAL_FORMAT,
    workflow: workflow === 'now' ? 'now' : 'todo',
  };
}
