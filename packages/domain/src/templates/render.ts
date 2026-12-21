/**
 * Templates and snippets (PRD V2.11): text with variables, filled in when a
 * note is created from it or when it is inserted.
 *
 * Variables: `{{title}}`, `{{date}}`, `{{date:YYYY-MM-DD}}`, `{{time}}`,
 * `{{today}}`, `{{tomorrow}}`, `{{yesterday}}`, `{{vault}}`, `{{folder}}`,
 * `{{cursor}}`, `{{selection}}`, `{{prop:key}}`, `{{uuid}}`. Logseq's
 * `<% today %>`, `<% yesterday %>`, `<% tomorrow %>`, `<% time %>` and
 * `<% current page %>` are read the same way. Anything else between braces
 * (`{{query …}}`, `{{embed …}}`) is left as written.
 */
import { parseFrontmatter } from '../markdown/frontmatter';
import { normalizePropertyKey } from '../markdown/properties';
import { addDays, isoDate } from '../tasks/dates';

export interface TemplateContext {
  /** Title of the note being written. */
  title: string;
  /** The current moment: `{{time}}` and, without `day`, the dates. */
  now: Date;
  /** The day `{{date}}`, `{{today}}` and its neighbours speak of (a daily note's own day); `now` by default. */
  day?: Date;
  /** Name of the vault. */
  vault: string;
  /** Vault-relative folder of the note, `''` at the root. */
  folder: string;
  /** Text selected where the template goes. */
  selection: string;
  /** Properties `{{prop:key}}` reads, by normalized key. */
  properties: Readonly<Record<string, unknown>>;
  /** Language of the month and weekday names (`MMM`, `ddd`). */
  locale: string;
  uuid: () => string;
}

export interface RenderedTemplate {
  text: string;
  /** Where `{{cursor}}` was (offset in `text`), null without one. */
  cursor: number | null;
}

// The argument runs to `}}` and is trimmed later: a `\s*` before `}}` would backtrack on long lines.
const VARIABLE_RE = /\{\{\s*([a-z]+)\s*(?::([^{}\n]*))?\}\}/gi;
const LOGSEQ_RE = /<%\s*(today|yesterday|tomorrow|time|current page)\s*%>/gi;
const LOGSEQ_NAMES: Record<string, string> = {
  today: '{{today}}',
  yesterday: '{{yesterday}}',
  tomorrow: '{{tomorrow}}',
  time: '{{time}}',
  'current page': '{{title}}',
};
/** Marks the cursor while the rest is filled in; never typed by anyone. */
const CURSOR_MARK = '\u0000doku-cursor\u0000';

const pad = (value: number, width = 2) => String(value).padStart(width, '0');

/** `<% today %>` and the other Logseq placeholders written as Doku variables. */
export function normalizeTemplate(source: string): string {
  return source.replace(LOGSEQ_RE, (_all, name: string) => LOGSEQ_NAMES[name.toLowerCase()]!);
}

const FORMAT_TOKEN_RE = /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd|HH|H|mm|ss/g;

/**
 * `date` written with a Moment-style pattern: `YYYY`, `YY`, `MM`, `M`,
 * `MMM`, `MMMM`, `DD`, `D`, `ddd`, `dddd`, `HH`, `H`, `mm`, `ss`; text in
 * `[brackets]` is written as is.
 */
export function formatDate(date: Date, pattern: string, locale = 'en'): string {
  const name = (options: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat(locale, options).format(date);
    } catch {
      return new Intl.DateTimeFormat('en', options).format(date);
    }
  };
  return pattern.replace(FORMAT_TOKEN_RE, (token, literal?: string) => {
    if (literal !== undefined) return literal;
    switch (token) {
      case 'YYYY':
        return pad(date.getFullYear(), 4);
      case 'YY':
        return pad(date.getFullYear() % 100);
      case 'MMMM':
        return name({ month: 'long' });
      case 'MMM':
        return name({ month: 'short' });
      case 'MM':
        return pad(date.getMonth() + 1);
      case 'M':
        return String(date.getMonth() + 1);
      case 'DD':
        return pad(date.getDate());
      case 'D':
        return String(date.getDate());
      case 'dddd':
        return name({ weekday: 'long' });
      case 'ddd':
        return name({ weekday: 'short' });
      case 'HH':
        return pad(date.getHours());
      case 'H':
        return String(date.getHours());
      case 'mm':
        return pad(date.getMinutes());
      default:
        return pad(date.getSeconds());
    }
  });
}

/** A property value as text: lists joined with commas, `[[links]]` kept. */
function propertyText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(propertyText).filter(Boolean).join(', ');
  return String(value);
}

/**
 * Fills the variables of `source`. Unknown names stay as written, so the
 * Logseq macros of a note survive. Only the first `{{cursor}}` counts.
 */
export function renderTemplate(source: string, context: TemplateContext): RenderedTemplate {
  const day = context.day ?? context.now;
  const today = isoDate(day);
  const values: Record<string, (arg: string | undefined) => string | null> = {
    title: () => context.title,
    date: (arg) => formatDate(day, arg?.trim() || 'YYYY-MM-DD', context.locale),
    time: (arg) => formatDate(context.now, arg?.trim() || 'HH:mm', context.locale),
    today: () => `[[${today}]]`,
    tomorrow: () => `[[${addDays(today, 1)}]]`,
    yesterday: () => `[[${addDays(today, -1)}]]`,
    vault: () => context.vault,
    folder: () => context.folder,
    selection: () => context.selection,
    uuid: () => context.uuid(),
    cursor: () => CURSOR_MARK,
    prop: (arg) => (arg === undefined ? null : propertyText(ownValue(context.properties, normalizePropertyKey(arg)))),
  };
  const filled = normalizeTemplate(source).replace(VARIABLE_RE, (all, name: string, arg: string | undefined) => {
    const key = name.toLowerCase();
    const value = Object.hasOwn(values, key) ? values[key] : undefined;
    // `{{title:x}}` is not a variable: only `date`, `time` and `prop` take one.
    if (!value || (arg !== undefined && !['date', 'time', 'prop'].includes(key))) return all;
    return value(arg) ?? all;
  });
  const at = filled.indexOf(CURSOR_MARK);
  const text = filled.split(CURSOR_MARK).join('');
  return { text, cursor: at < 0 ? null : at };
}

/** `record[key]` when `record` holds it itself, never what its prototype lends. */
const ownValue = (record: Record<string, unknown>, key: string) => (Object.hasOwn(record, key) ? record[key] : undefined);

/** The front matter values of `source` by normalized key, for `{{prop:key}}`. */
export function frontmatterValues(source: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const property of parseFrontmatter(source).properties) out[normalizePropertyKey(property.key)] = property.value;
  return out;
}
