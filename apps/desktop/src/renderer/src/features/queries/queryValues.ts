/** Display and editing of query values (PRD V2.10.3). */
import type { PropertyValueType, QueryValue } from '@doku/application';
import { BUILTIN_FIELDS, parseIsoDate } from '@doku/domain';
import type { Dictionary } from '../../i18n/keys.js';
import type { WritableValue } from './useQueryActions.js';

type Builtin = (typeof BUILTIN_FIELDS)[number];
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isBuiltinField = (field: string): field is Builtin => (BUILTIN_FIELDS as readonly string[]).includes(field);

/** Column title: the localized name of a built-in field, else the property key. */
export function fieldLabel(field: string, copy: Dictionary['queries']): string {
  return isBuiltinField(field) ? copy.fields[field] : field;
}

/** A value as text: dates in the reader's language, lists joined, `[[x]]` as `x`. */
export function formatValue(value: QueryValue, copy: Dictionary['queries'], language: string): string {
  if (value === null || value === '') return '';
  if (Array.isArray(value)) return value.map((item) => formatValue(item, copy, language)).filter(Boolean).join(', ');
  if (typeof value === 'boolean') return value ? copy.yes : copy.no;
  if (typeof value === 'number') return value.toLocaleString(language);
  if (ISO_RE.test(value)) {
    const date = parseIsoDate(value);
    if (date) return date.toLocaleDateString(language, { day: 'numeric', month: 'short', year: 'numeric' });
  }
  return value.replace(/^\[\[(.*)\]\]$/, '$1');
}

export type EditKind = 'text' | 'number' | 'date' | 'boolean' | 'list';

/** How a cell edits its value; null for fields Doku computes (title, task, dates of tasks…). */
export function editKindOf(field: string, value: QueryValue, sample: readonly QueryValue[] = []): EditKind | null {
  if (isBuiltinField(field)) return null;
  const typed = value ?? sample.find((other) => other !== null && other !== '') ?? null;
  if (typeof typed === 'boolean') return 'boolean';
  if (typeof typed === 'number') return 'number';
  if (Array.isArray(typed)) return 'list';
  if (typeof typed === 'string' && ISO_RE.test(typed)) return 'date';
  return 'text';
}

/** The text a cell editor starts from. */
export function editText(kind: EditKind, value: QueryValue): string {
  if (value === null) return '';
  if (kind === 'list' && Array.isArray(value)) return value.map(String).join(', ');
  return String(value);
}

/** What the edited text writes, or null when it does not fit (a number field with letters). */
export function writeOf(kind: EditKind, text: string): { value: WritableValue; type: PropertyValueType } | null {
  const trimmed = text.trim();
  switch (kind) {
    case 'number': {
      if (trimmed === '') return { value: null, type: 'number' };
      const number = Number(trimmed.replace(',', '.'));
      return Number.isFinite(number) ? { value: number, type: 'number' } : null;
    }
    case 'date':
      if (trimmed === '') return { value: null, type: 'date' };
      return ISO_RE.test(trimmed) && parseIsoDate(trimmed) ? { value: trimmed, type: 'date' } : null;
    case 'list':
      return {
        value: trimmed === '' ? [] : trimmed.split(',').map((item) => item.trim()).filter(Boolean),
        type: 'list',
      };
    case 'boolean':
      return { value: trimmed === 'true', type: 'boolean' };
    default:
      return { value: trimmed, type: 'text' };
  }
}
