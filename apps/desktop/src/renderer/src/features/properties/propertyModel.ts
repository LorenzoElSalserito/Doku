/**
 * Pure rules of the Properties pane (PRD V2.8.1): which editor a
 * property gets, what a new property starts with, which block the caret is
 * in, and when a key name can be written.
 */
import {
  checkPropertyValue,
  isTypeCompatible,
  normalizePropertyKey,
  type Block,
  type PropertyIssue,
  type PropertyType,
  type PropertyValue,
} from '@doku/domain';
import type { PropertyCatalog } from '@doku/application';

export interface PropertyView {
  key: string;
  value: PropertyValue;
  /** Type of the value as written. */
  valueType: PropertyType;
  /** Type of the editor: schema, else vault, else the value's own type. */
  editorType: PropertyType;
  /** Why the value does not fit the schema, if it does not. */
  issue: PropertyIssue | null;
  /** Type and allowed values declared in the schema, when there is an entry. */
  schema: { type: PropertyType; values: string[] | null } | null;
  /** Values seen in the vault for this key, most used first (completion). */
  suggestions: string[];
}

function schemaOf(catalog: PropertyCatalog | null, id: string) {
  const entry = catalog?.schema.find((item) => item.id === id);
  return entry ? { type: entry.type, values: entry.values } : null;
}

/**
 * The editor a property gets. A value that does not fit the expected type
 * keeps an editor of its own type, so editing never drops what is written.
 */
export function viewProperty(
  key: string,
  value: PropertyValue,
  valueType: PropertyType,
  catalog: PropertyCatalog | null,
): PropertyView {
  const id = normalizePropertyKey(key);
  const schema = schemaOf(catalog, id);
  const vault = catalog?.keys.find((item) => item.id === id);
  const expected = schema?.type ?? vault?.type ?? valueType;
  const empty = value === null || (Array.isArray(value) && value.length === 0);
  const editorType = empty || isTypeCompatible(expected, valueType) ? expected : valueType;
  const issue = schema ? checkPropertyValue(schema, value, valueType) : null;
  const suggestions = schema?.values ?? vault?.values.map((item) => item.value) ?? [];
  return { key, value, valueType, editorType, issue, schema, suggestions };
}

/** Type a new key starts with: the schema's, else the vault's, else text. */
export function typeForNewKey(key: string, catalog: PropertyCatalog | null): PropertyType {
  const id = normalizePropertyKey(key);
  return schemaOf(catalog, id)?.type ?? catalog?.keys.find((item) => item.id === id)?.type ?? 'text';
}

/** Empty value of a type: false for a checkbox, an empty list for lists, else nothing. */
export function emptyValue(type: PropertyType): PropertyValue {
  if (type === 'boolean') return false;
  if (type === 'list' || type === 'linkList') return [];
  return null;
}

/** True for the `tags` (or `tag`) key, whose values are tags. */
export function isTagsKey(key: string): boolean {
  const id = normalizePropertyKey(key);
  return id === 'tags' || id === 'tag';
}

/** The value as list items (a scalar is a one-item list). */
export function listItems(value: PropertyValue): string[] {
  if (value === null) return [];
  return (Array.isArray(value) ? value : [value]).filter((item) => item !== null).map(String);
}

export type KeyProblem = 'empty' | 'invalid' | 'duplicate';

const FRONTMATTER_KEY_RE = /^[^\s#'"[\]{},&*!|>%@`-][^:#]*$/u;
const BLOCK_KEY_RE = /^[\p{L}\p{N}_][\p{L}\p{N}\p{M}_\-./?!]*$/u;

/**
 * Why `key` cannot be added, or null. Front matter keys cannot start with
 * a YAML indicator nor hold `:` or `#`; block keys follow Logseq (no spaces).
 */
export function keyProblem(key: string, existing: readonly string[], target: 'note' | 'block'): KeyProblem | null {
  const trimmed = key.trim();
  if (trimmed === '') return 'empty';
  if (!(target === 'note' ? FRONTMATTER_KEY_RE : BLOCK_KEY_RE).test(trimmed)) return 'invalid';
  const id = normalizePropertyKey(trimmed);
  return existing.some((item) => normalizePropertyKey(item) === id) ? 'duplicate' : null;
}

/** The innermost block holding 0-based `line`, or null (front matter, blank line). */
export function blockAtLine(blocks: readonly Block[], line: number): Block | null {
  let found: Block | null = null;
  for (const block of blocks) {
    if (block.startLine <= line && line <= block.endLine && (!found || block.startLine >= found.startLine)) {
      found = block;
    }
  }
  return found;
}

/**
 * Note path segments as a namespace (`Progetto/Cliente/Nota.md` → folders
 * `Progetto`, `Progetto/Cliente`), each with the note that would stand for it.
 */
export function namespaceOf(notePath: string): { label: string; folder: string; notePath: string }[] {
  const parts = notePath.split('/');
  parts.pop();
  return parts.map((label, index) => {
    const folder = parts.slice(0, index + 1).join('/');
    return { label, folder, notePath: `${folder}.md` };
  });
}

/** The folder whose notes are the children of a note (`A/B.md` → `A/B`). */
export function childFolderOf(notePath: string): string {
  return notePath.replace(/\.(md|markdown|mdown)$/i, '');
}
