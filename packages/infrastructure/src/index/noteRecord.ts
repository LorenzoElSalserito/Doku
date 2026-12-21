/**
 * Compact, cacheable record of one indexed note (PRD V2.4.1).
 *
 * The record keeps what the index needs to answer queries and drops the
 * block text (the file is the source of truth and is re-read on demand):
 * this keeps the shard cache and the memory of a 10k-note vault small.
 */
import { createHash } from 'node:crypto';
import { isQueryOnlyNote, parseNote, tokenize, type Note, type TaskMarker } from '@doku/domain';
import { countTerms } from './FullTextIndex.js';

export interface NoteRecord {
  path: string;
  title: string;
  aliases: string[];
  tags: string[];
  headings: Note['headings'];
  properties: { key: string; value: unknown; type: string; source: string; line: number }[];
  links: {
    kind: string;
    target: string;
    heading: string | null;
    blockId: string | null;
    alias: string | null;
    line: number;
  }[];
  blockIds: string[];
  blockCount: number;
  openTasks: number;
  doneTasks: number;
  /** Open tasks (not done, not canceled) for the Agenda and the calendar. */
  tasks: RecordTask[];
  cards: number;
  /** The note is one query block and nothing else: a saved view (PRD V2.10.3). */
  queryOnly: boolean;
  warnings: Note['warnings'];
  /** Full-text term frequencies, title tokens weighted ×3. */
  terms: [string, number][];
  mtimeMs: number;
  size: number;
  /** SHA-1 of the file content, hex. */
  hash: string;
}

/** An open task as the index keeps it: the block text is cut, the file has the rest. */
export interface RecordTask {
  line: number;
  /** The block's first line as written, to check it before a write. */
  lineText: string;
  text: string;
  marker: TaskMarker;
  priority: 'A' | 'B' | 'C' | null;
  scheduled: string | null;
  deadline: string | null;
  tags: string[];
}

const TITLE_WEIGHT = 3;
const TASK_TEXT_LENGTH = 200;

/**
 * A copy of `text` that shares no memory with the note it was cut from. V8 may
 * keep a piece of a string as a view on the whole: one task would hold its note
 * in memory as long as the index. A JSON round trip makes a new string, keeps
 * every character (even a malformed one) and is what loading the cache does.
 */
function detached(text: string): string {
  return JSON.parse(JSON.stringify(text)) as string;
}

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
  const tasks: RecordTask[] = [];
  // Split only for notes with open tasks: most notes have none.
  let lines: string[] | undefined;
  for (const block of note.blocks) {
    if (block.task) {
      if (block.task.done) doneTasks += 1;
      else {
        openTasks += 1;
        tasks.push({
          line: block.startLine,
          lineText: detached(
            (lines ??= source.replace(/^\uFEFF/, '').split(/\r?\n|\r/))[block.startLine] ?? '',
          ),
          text: detached(
            block.text.length > TASK_TEXT_LENGTH
              ? `${block.text.slice(0, TASK_TEXT_LENGTH)}…`
              : block.text,
          ),
          marker: block.task.marker,
          priority: block.task.priority,
          scheduled: block.task.scheduled,
          deadline: block.task.deadline,
          tags: block.tags,
        });
      }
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
    tasks,
    cards,
    queryOnly:
      (source.includes('{{query') || source.includes('doku-query')) && isQueryOnlyNote(source),
    warnings: note.warnings,
    terms: countTerms(tokens),
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    hash: hashContent(source),
  };
}
