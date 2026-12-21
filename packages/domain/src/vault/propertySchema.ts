/**
 * Optional property schema of a vault, read from `.doku/config.json` (PRD
 * V2.3.3, V2.8.1).
 *
 * ```json
 * { "properties": { "status": { "type": "text", "values": ["open", "done"] }, "due": "date" } }
 * ```
 *
 * Owns: reading the schema without ever throwing (problems become warnings)
 * and checking one value against it. A schema only adds warnings: notes that
 * break it are still indexed and edited as they are.
 */
import { normalizePropertyKey } from '../markdown/properties';
import type { PropertyType, PropertyValue } from './types';

export const PROPERTY_TYPES: readonly PropertyType[] = [
  'text',
  'number',
  'boolean',
  'date',
  'datetime',
  'list',
  'link',
  'linkList',
];

export interface PropertySchemaEntry {
  /** Key as written in the config. */
  key: string;
  type: PropertyType;
  /** Allowed values (compared case-insensitively), or null for any. */
  values: string[] | null;
}

/** Entries by normalized key. */
export type PropertySchema = Map<string, PropertySchemaEntry>;

export type PropertySchemaWarning =
  | { code: 'invalid-json' }
  | { code: 'invalid-shape' }
  | { code: 'unknown-type'; key: string; type: string }
  | { code: 'invalid-entry'; key: string };

export interface PropertySchemaResult {
  schema: PropertySchema;
  warnings: PropertySchemaWarning[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reads the `properties` section of a vault config. `text` null means no config file. */
export function parsePropertySchema(text: string | null): PropertySchemaResult {
  const schema: PropertySchema = new Map();
  const warnings: PropertySchemaWarning[] = [];
  if (text === null || text.trim() === '') return { schema, warnings };
  let config: unknown;
  try {
    config = JSON.parse(text);
  } catch {
    return { schema, warnings: [{ code: 'invalid-json' }] };
  }
  if (!isRecord(config)) return { schema, warnings: [{ code: 'invalid-shape' }] };
  const section = config.properties;
  if (section === undefined) return { schema, warnings };
  if (!isRecord(section)) return { schema, warnings: [{ code: 'invalid-shape' }] };
  for (const [key, raw] of Object.entries(section)) {
    const entry = isRecord(raw) ? raw : typeof raw === 'string' ? { type: raw } : null;
    if (!entry || typeof entry.type !== 'string' || key.trim() === '') {
      warnings.push({ code: 'invalid-entry', key });
      continue;
    }
    if (!PROPERTY_TYPES.includes(entry.type as PropertyType)) {
      warnings.push({ code: 'unknown-type', key, type: entry.type });
      continue;
    }
    let values: string[] | null = null;
    if (entry.values !== undefined) {
      if (!Array.isArray(entry.values) || entry.values.some((value) => typeof value !== 'string' && typeof value !== 'number')) {
        warnings.push({ code: 'invalid-entry', key });
        continue;
      }
      values = entry.values.map(String);
    }
    schema.set(normalizePropertyKey(key), { key: key.trim(), type: entry.type as PropertyType, values });
  }
  return { schema, warnings };
}

/**
 * Whether a value of type `actual` fits a property of type `expected`. Empty
 * values always fit; a date fits a date-time; a link fits a list of links;
 * any scalar fits a list (it is a one-item list); text accepts any scalar.
 */
export function isTypeCompatible(expected: PropertyType, actual: PropertyType): boolean {
  if (expected === actual) return true;
  switch (expected) {
    case 'text':
      return actual !== 'list' && actual !== 'linkList';
    case 'datetime':
      return actual === 'date';
    case 'linkList':
      return actual === 'link';
    case 'list':
      return true;
    default:
      return false;
  }
}

export type PropertyIssue = 'type' | 'value';

/** What is wrong with `value` (typed `type`) for `entry`, or null when it fits. */
export function checkPropertyValue(
  entry: Pick<PropertySchemaEntry, 'type' | 'values'>,
  value: PropertyValue,
  type: PropertyType,
): PropertyIssue | null {
  if (value === null || (Array.isArray(value) && value.length === 0)) return null;
  if (!isTypeCompatible(entry.type, type)) return 'type';
  if (entry.values) {
    const allowed = new Set(entry.values.map((item) => item.toLowerCase()));
    const items = Array.isArray(value) ? value : [value];
    if (items.some((item) => item !== null && !allowed.has(String(item).toLowerCase()))) return 'value';
  }
  return null;
}
