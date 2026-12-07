/**
 * Vault domain model (PRD V2.3, V2.4.1; PLAN K1.1).
 *
 * Pure data: no Node, Electron or React. Paths inside the model are always
 * vault-relative and use `/` as separator, whatever the host OS.
 */

/** Typed value of a property (PRD V2.3.3). */
export type PropertyType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'list'
  | 'link'
  | 'linkList';

export type PropertyValue = string | number | boolean | null | PropertyValue[];

/** Where a property was written. */
export type PropertySource = 'frontmatter' | 'block';

export interface Property {
  /** Key as written, trimmed. Lookups use `normalizePropertyKey`. */
  key: string;
  /** Parsed value: numbers, booleans and lists are typed, dates stay ISO strings. */
  value: PropertyValue;
  /** Type read from the single value, before vault-wide inference. */
  type: PropertyType;
  source: PropertySource;
  /** 0-based line of the property in the note. */
  line: number;
}

/** Syntax a link was written with (PRD V2.5.1). */
export type LinkKind = 'wiki' | 'markdown' | 'blockRef' | 'embed';

export interface Link {
  kind: LinkKind;
  /**
   * Target as written, without decoration: `Nota`, `cartella/Nota`,
   * `cartella/nota.md` (Markdown links, URL-decoded), or the block id for
   * `((id))`. Never resolved here: resolution needs the whole vault (K2).
   */
  target: string;
  /** Heading after `#`, if any (`[[Nota#Heading]]`). */
  heading: string | null;
  /** Block id after `#^`, if any (`[[Nota#^id]]`). */
  blockId: string | null;
  /** Alias text (`[[Nota|testo]]`) or Markdown link text. */
  alias: string | null;
  /** 0-based line and column (UTF-16 code units) of the link start. */
  line: number;
  column: number;
}

/** Task marker (PRD V2.8.3): Logseq words or GFM checkboxes. */
export type TaskMarker =
  | 'TODO'
  | 'DOING'
  | 'DONE'
  | 'LATER'
  | 'NOW'
  | 'WAITING'
  | 'IN-PROGRESS'
  | 'CANCELED'
  | 'CANCELLED';

export interface TaskInfo {
  marker: TaskMarker;
  /** True for DONE, CANCELED, CANCELLED and `[x]`. */
  done: boolean;
  /** `[#A]`, `[#B]`, `[#C]` or null. */
  priority: 'A' | 'B' | 'C' | null;
  /** ISO date (YYYY-MM-DD) from `SCHEDULED: <...>`, or null. */
  scheduled: string | null;
  /** ISO date (YYYY-MM-DD) from `DEADLINE: <...>`, or null. */
  deadline: string | null;
}

export interface CardInfo {
  /** Front of the card: the block text without the `#card` tag. */
  front: string;
}

export interface Heading {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
  /** GitHub-style slug, unique within the note (`-1`, `-2` suffixes). */
  slug: string;
  line: number;
}

/**
 * A block: a list item (any depth) or a top-level paragraph, heading,
 * quote, table or code fence. Blocks keep their exact source lines.
 */
export interface Block {
  /** `^id` or `id::` value, or null. */
  id: string | null;
  /** Nesting level: 0 for top-level, +1 per list indent. */
  level: number;
  /** Index of the parent block in `Note.blocks`, or null at top level. */
  parent: number | null;
  /** 0-based first and last line (inclusive) in the note. */
  startLine: number;
  endLine: number;
  /** Text without list marker, properties, id and task marker; whitespace collapsed. */
  text: string;
  properties: Property[];
  task: TaskInfo | null;
  card: CardInfo | null;
  /** Tags written in this block (normalized, no `#`). */
  tags: string[];
}

export interface ParseWarning {
  code: 'frontmatter-malformed' | 'frontmatter-unclosed';
  line: number;
  message: string;
}

/** A parsed note. `path` is vault-relative with `/` separators. */
export interface Note {
  path: string;
  /** File name without extension (PRD V2.5.1: titles are file names). */
  title: string;
  /** From `aliases`/`alias` in front matter or `alias::` blocks. */
  aliases: string[];
  frontmatter: Property[];
  headings: Heading[];
  blocks: Block[];
  links: Link[];
  /** Every tag in the note (front matter `tags` + inline), normalized, unique, sorted. */
  tags: string[];
  warnings: ParseWarning[];
}

/** A folder opened as a vault (PRD V2.3.1). */
export interface Vault {
  /** Absolute host path of the root. Only infrastructure turns it into file access. */
  rootPath: string;
  name: string;
}
