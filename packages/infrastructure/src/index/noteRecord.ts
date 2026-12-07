/**
 * Compact, cacheable record of one indexed note (PRD V2.4.1).
 *
 * The record keeps what the index needs to answer queries and drops the
 * block text (the file is the source of truth and is re-read on demand):
 * this keeps the shard cache and the memory of a 10k-note vault small.
 */
import { createHash } from 'node:crypto';
import { parseNote, tokenize, type Note } from '@doku/domain';
import { countTerms } from './FullTextIndex.js';

export interface NoteRecord {
  path: string;
  title: string;
  aliases: string[];
  tags: string[];
  headings: Note['headings'];
  properties: { key: string; value: unknown; type: string; source: string; line: number }[];
  links: { kind: string; target: string; heading: string | null; blockId: string | null; alias: string | null; line: number }[];
  blockIds: string[];
  blockCount: number;
  openTasks: number;
  doneTasks: number;
  cards: number;
  warnings: Note['warnings'];
  /** Full-text term frequencies, title tokens weighted ×3. */
  terms: [string, number][];
  mtimeMs: number;
  size: number;
  /** SHA-1 of the file content, hex. */
  hash: string;
}

const TITLE_WEIGHT = 3;

export function hashContent(content: string): string {
  return createHash('sha1').update(content).digest('hex');
}

/** Parses `source` and builds the record of the note at vault-relative `path`. */
export function buildNoteRecord(
  path: string,
  source: string,
  stat: { mtimeMs: number; size: number },
): NoteRecord {
  const note = parseNote(path, source);
  const properties = [...note.frontmatter, ...note.blocks.flatMap((block) => block.properties)];

  let openTasks = 0;
  let doneTasks = 0;
  let cards = 0;
  const blockIds: string[] = [];
  for (const block of note.blocks) {
    if (block.task) {
      if (block.task.done) doneTasks += 1;
      else openTasks += 1;
    }
    if (block.card) cards += 1;
    if (block.id) blockIds.push(block.id);
  }

  const titleTokens = tokenize(note.title);
  const tokens = tokenize(source);
  for (let i = 0; i < TITLE_WEIGHT; i += 1) tokens.push(...titleTokens);

  return {
    path,
    title: note.title,
    aliases: note.aliases,
    tags: note.tags,
    headings: note.headings,
    properties,
    links: note.links.map(({ kind, target, heading, blockId, alias, line }) => ({
      kind,
      target,
      heading,
      blockId,
      alias,
      line,
    })),
    blockIds,
    blockCount: note.blocks.length,
    openTasks,
    doneTasks,
    cards,
    warnings: note.warnings,
    terms: countTerms(tokens),
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    hash: hashContent(source),
  };
}
