/**
 * The tools an AI assistant gets on one vault (MCP). Everything goes through
 * `VaultService`: same search, queries and tasks as the app, same rules on
 * paths. A path that really leads outside the vault is never read or listed.
 * Lines are counted from 1, as people and assistants do.
 *
 * Writing is a separate permission: without it those tools are not offered.
 * Every write keeps the note's text before and after as versions in the
 * history, and nothing here deletes or renames. Hidden folders (`.git`,
 * `.doku`, the settings of other programs) are as if they were not there.
 */
import { promises as fs } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import { isoDate, normalizePropertyKey, parseIsoDate, type PropertyType } from '@doku/domain';
import type { AssistantAccess, PropertySetRequest } from '@doku/schemas';
import { isExcludedPath, isMarkdownFile } from '../index/vaultScanner.js';
import { VaultError, type VaultService } from '../vault/VaultService.js';
import { ToolError, type McpTool } from './protocol.js';

/** Text of one answer: past this a note continues with another call. */
const MAX_ANSWER_LENGTH = 100_000;
const MAX_LISTED = 200;
const MAX_LISTED_TAGS = 1_000;
/** Longest text one call may write. */
const MAX_WRITE_LENGTH = 1_000_000;
/** Times an addition is made again when the note changes under it. */
const MAX_APPEND_TRIES = 5;

type Args = Record<string, unknown>;
type Schema = McpTool['inputSchema'];

const text = (description: string) => ({ type: 'string', description });
const limit = (fallback: number, max = MAX_LISTED) => ({
  type: 'integer',
  minimum: 1,
  maximum: max,
  description: `How many to return (default ${fallback})`,
});
const NOTE_PATH = text('Path of the note inside the vault, with "/" (for example "Projects/Plan.md")');

const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const SET = { ...WRITE, idempotentHint: true };

function tool(
  name: string,
  title: string,
  description: string,
  annotations: McpTool['annotations'],
  properties: Record<string, unknown>,
  required: string[],
  run: (args: Args) => Promise<string[]>,
): McpTool {
  const inputSchema: Schema = {
    type: 'object',
    properties,
    ...(required.length > 0 ? { required } : {}),
    additionalProperties: false,
  };
  return {
    name,
    title,
    description,
    inputSchema,
    annotations,
    run: (args) => {
      checkArguments(inputSchema, args);
      return run(args).catch((error: unknown) => {
        throw error instanceof VaultError ? new ToolError(explain(error)) : error;
      });
    },
  };
}

type PropertyRule = { type?: string | string[]; items?: PropertyRule; minimum?: number; maximum?: number };

const typeOf = (value: unknown): string =>
  value === null ? 'null' : Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value;

function hasType(value: unknown, { type }: PropertyRule): boolean {
  if (type === undefined) return true;
  const actual = typeOf(value);
  return [type].flat().some((name) => name === actual || (name === 'number' && actual === 'integer'));
}

/** The part of JSON Schema the tools above use, with messages an assistant can act on. */
function checkArguments(schema: Schema, args: Args): void {
  for (const name of schema.required ?? []) {
    if (args[name] === undefined) throw new ToolError(`Missing argument: ${name}`);
  }
  for (const [name, value] of Object.entries(args)) {
    const rule = schema.properties[name] as PropertyRule | undefined;
    if (!rule) throw new ToolError(`Unknown argument: ${name}`);
    if (!hasType(value, rule)) throw new ToolError(`${name} must be of type ${[rule.type].flat().join(' or ')}`);
    if (Array.isArray(value) && rule.items && !value.every((item) => hasType(item, rule.items!))) {
      throw new ToolError(`Every item of ${name} must be of type ${[rule.items.type].flat().join(' or ')}`);
    }
    if (typeof value === 'number' && (value < (rule.minimum ?? -Infinity) || value > (rule.maximum ?? Infinity))) {
      throw new ToolError(`${name} must be between ${rule.minimum} and ${rule.maximum}`);
    }
  }
}

function explain(error: VaultError): string {
  switch (error.code) {
    case 'not-found':
      return 'There is no such note in the vault. Use list_notes or search_notes to find its path.';
    case 'outside-vault':
      return 'That path is outside the vault.';
    case 'already-exists':
      return 'A note with that path already exists.';
    case 'stale-content':
      return 'The note changed since it was read. Read it again and retry.';
    case 'permission-denied':
      return 'Doku has no permission on that file.';
    case 'invalid-request':
      return 'Doku cannot do that on this note: check the path (Markdown notes only, no hidden folders) and the values.';
    default:
      return `The vault cannot answer now (${error.code}).`;
  }
}

/** A name written by an assistant, as a note path: `.md` is added when it is missing. */
const notePath = (value: unknown): string => {
  const path = String(value).trim();
  return isMarkdownFile(path) ? path : `${path}.md`;
};

/** In a folder the vault does not index, or in any other with a name that starts with a dot. */
const isHiddenPath = (path: string): boolean => isExcludedPath(path) || path.split('/').some((part) => part.startsWith('.'));

const json = (value: unknown): string[] => [JSON.stringify(value)];

export class VaultTools {
  private readonly reading: McpTool[];
  private readonly writing: McpTool[];
  /** The last text the assistant wrote in each note. */
  private readonly written = new Map<string, string>();

  constructor(
    private readonly service: VaultService,
    /** Real path of the vault folder. */
    private readonly root: string,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.reading = this.readTools();
    this.writing = this.writeTools();
  }

  /** The tools `access` allows, always in the same order. */
  list(access: AssistantAccess | null): McpTool[] {
    if (access === null) return [];
    return access === 'write' ? [...this.reading, ...this.writing] : this.reading;
  }

  private readTools(): McpTool[] {
    return [
      tool(
        'search_notes',
        'Search notes',
        'Finds notes by text. Words must all match; use "exact phrase", -word to exclude, tag:name, path:folder and prop:key=value. Returns the notes with the lines that match.',
        READ,
        { query: text('What to look for'), limit: limit(20, 50) },
        ['query'],
        async ({ query, limit: count = 20 }) => {
          const hits = await this.inside(await this.service.searchNotes(String(query), Number(count)));
          return json(
            hits.map(({ path, title, matches, matchCount }) => ({
              path,
              title,
              matchCount,
              matches: matches.map((match) => ({ line: match.line + 1, text: match.text })),
            })),
          );
        },
      ),
      tool(
        'read_note',
        'Read a note',
        'The Markdown text of a note. A long note comes in parts: call again with the startLine the answer gives.',
        READ,
        { path: NOTE_PATH, startLine: { type: 'integer', minimum: 1, description: 'First line to return (default 1)' } },
        ['path'],
        async ({ path, startLine = 1 }) => this.readNote(notePath(path), Number(startLine)),
      ),
      tool(
        'list_notes',
        'List notes',
        'The notes of the vault with title, tags and date of last change, optionally of one folder or with one tag.',
        READ,
        {
          folder: text('Only the notes in this folder and below'),
          tag: text('Only the notes with this tag or one nested in it'),
          limit: limit(100),
          offset: { type: 'integer', minimum: 0, description: 'How many to skip, to continue a long list' },
        },
        [],
        async ({ folder, tag, limit: count = 100, offset = 0 }) => {
          const notes = this.service.listNotes({
            ...(folder ? { folder: String(folder) } : {}),
            ...(tag ? { tag: String(tag) } : {}),
            limit: Number(count),
            offset: Number(offset),
          });
          return json(
            (await this.inside(notes)).map(({ path, title, tags, openTasks, mtimeMs }) => ({
              path,
              title,
              tags,
              openTasks,
              modified: new Date(mtimeMs).toISOString(),
            })),
          );
        },
      ),
      tool(
        'run_query',
        'Run a query',
        'Runs a Doku query over notes, blocks or tasks. Simple form in parentheses, for example (and (task TODO) (tag work)); structured form as in a doku-query block, for example:\nfrom: notes\nwhere:\n  - tags contains "work"\nsort: [title asc]',
        READ,
        { query: text('The query'), limit: limit(100) },
        ['query'],
        async ({ query, limit: count = 100 }) => this.runQuery(String(query), Number(count)),
      ),
      tool(
        'list_tasks',
        'List open tasks',
        'The open tasks of the vault with note, line, priority, SCHEDULED and DEADLINE dates. line and lineText are what set_task_state asks for.',
        READ,
        {
          dueBy: text('Only tasks scheduled or due by this day (YYYY-MM-DD), late ones included'),
          tag: text('Only tasks with this tag, or in a note that has it'),
          limit: limit(100),
        },
        [],
        async ({ dueBy, tag, limit: count = 100 }) => this.listTasks(dueBy, tag, Number(count)),
      ),
      tool(
        'get_backlinks',
        'Backlinks of a note',
        'The notes and canvases that link to a note, with the text around each link.',
        READ,
        { path: NOTE_PATH },
        ['path'],
        async ({ path }) => {
          const note = await this.existing(notePath(path));
          const hits = await this.inside((await this.service.backlinks(note)).map((hit) => ({ ...hit, path: hit.sourcePath })));
          return json(
            hits.map(({ sourcePath, sourceTitle, line, context }) => ({
              path: sourcePath,
              title: sourceTitle,
              line: line + 1,
              ...(context ? { text: context } : {}),
            })),
          );
        },
      ),
      tool('list_tags', 'List tags', 'Every tag of the vault with the number of notes that use it.', READ, {}, [], async () =>
        json(this.service.tags().slice(0, MAX_LISTED_TAGS)),
      ),
      tool(
        'read_daily_note',
        'Read a daily note',
        'The daily note of a day, today when no date is given. It is not created when it does not exist.',
        READ,
        { date: text('The day as YYYY-MM-DD (default today)') },
        [],
        async ({ date }) => {
          const day = date === undefined ? isoDate(this.now()) : this.day(date, 'date');
          const entry = (await this.service.journals()).find((item) => item.date === day);
          if (!entry) throw new ToolError(`There is no daily note for ${day}.`);
          const parts = await this.readNote(entry.path, 1);
          return [`Path: ${entry.path}`, ...parts];
        },
      ),
    ];
  }

  private writeTools(): McpTool[] {
    return [
      tool(
        'create_note',
        'Create a note',
        'Creates a Markdown note, with the folders it needs. An existing note is never replaced.',
        WRITE,
        { path: NOTE_PATH, content: text('The Markdown text of the note') },
        ['path', 'content'],
        async ({ path, content }) => {
          const target = await this.service.scriptTarget(notePath(path));
          if (target.exists) throw new VaultError('already-exists');
          if (isHiddenPath(target.path)) throw new VaultError('invalid-request');
          await this.service.scriptWrite(target.path, this.writable(content), null);
          await this.keepWritten(target.path);
          return json({ path: target.path, created: true });
        },
      ),
      tool(
        'append_to_note',
        'Add text to a note',
        'Adds Markdown at the end of a note, on a new line. The text already there does not change.',
        WRITE,
        { path: NOTE_PATH, text: text('The Markdown text to add') },
        ['path', 'text'],
        async ({ path, text: added }) => {
          const note = await this.existing(notePath(path));
          return this.change(note, async () => {
            const content = await this.source(note);
            const eol = content.includes('\r\n') ? '\r\n' : '\n';
            const addition = this.writable(added).replace(/\r\n|\r|\n/g, eol);
            const gap = content === '' || content.endsWith('\n') ? '' : eol;
            await this.service.scriptWrite(note, `${content}${gap}${addition}${addition.endsWith(eol) ? '' : eol}`, content);
          }, MAX_APPEND_TRIES);
        },
      ),
      tool(
        'set_property',
        'Set a property',
        'Sets one property in the front matter of a note; null leaves it empty. The rest of the note does not change.',
        SET,
        {
          path: NOTE_PATH,
          key: text('Name of the property'),
          value: {
            type: ['string', 'number', 'boolean', 'array', 'null'],
            items: { type: ['string', 'number', 'boolean'] },
            description: 'The value; dates as YYYY-MM-DD, a list as an array',
          },
        },
        ['path', 'key', 'value'],
        async ({ path, key, value }) => {
          const note = await this.existing(notePath(path));
          const name = String(key).trim();
          if (!name || name.length > 200 || /[\r\n:#]/.test(name)) throw new ToolError('key is not a valid property name');
          const typed = value as PropertySetRequest['value'];
          const type = await this.propertyType(name, typed);
          return this.change(note, () => this.service.setProperty({ path: note, key: name, value: typed, type }));
        },
      ),
      tool(
        'set_task_state',
        'Complete or reopen a task',
        'Marks a task as done or open. Give line and lineText as list_tasks returned them: if the line changed meanwhile, nothing is written.',
        SET,
        {
          path: NOTE_PATH,
          line: { type: 'integer', minimum: 1, description: 'Line of the task' },
          lineText: text('The whole line as list_tasks returned it'),
          done: { type: 'boolean', description: 'true to complete the task, false to reopen it' },
        },
        ['path', 'line', 'lineText', 'done'],
        async ({ path, line, lineText, done }) => {
          const note = await this.existing(notePath(path));
          return this.change(note, () =>
            this.service.setTask({ path: note, line: Number(line) - 1, text: String(lineText), done: done === true }),
          );
        },
      ),
    ];
  }

  /**
   * Runs a write with the note's text before and after kept in the history. A text the assistant
   * did not write is safe from the thinning of versions; its own are thinned like any other, or a
   * long run of small changes would push out what was there before them.
   * `tries` above 1 is for a write that can be made again on the text the note has by then.
   */
  private async change(note: string, write: () => Promise<unknown>, tries = 1): Promise<string[]> {
    // The same checks as a script's write: a real Markdown file of the vault, reached through no link.
    await this.service.scriptTarget(note);
    for (let left = tries; ; left -= 1) {
      await this.service.historyRecord(note, (await this.source(note)) !== this.written.get(note));
      try {
        await write();
        break;
      } catch (error) {
        if (left <= 1 || !(error instanceof VaultError) || error.code !== 'stale-content') throw error;
      }
    }
    await this.keepWritten(note);
    return json({ path: note, updated: true });
  }

  private async keepWritten(note: string): Promise<void> {
    this.written.set(note, await this.source(note));
    await this.service.historyRecord(note);
  }

  private writable(value: unknown): string {
    const content = String(value);
    if (content.length > MAX_WRITE_LENGTH) throw new ToolError(`The text is longer than ${MAX_WRITE_LENGTH} characters.`);
    return content;
  }

  private async readNote(path: string, startLine: number): Promise<string[]> {
    const note = await this.existing(path);
    const lines = (await this.source(note)).split(/\r?\n/);
    if (startLine > lines.length) throw new ToolError(`The note has ${lines.length} lines.`);
    const taken: string[] = [];
    let length = 0;
    for (const line of lines.slice(startLine - 1)) {
      length += line.length + 1;
      if (taken.length > 0 && length > MAX_ANSWER_LENGTH) break;
      taken.push(line);
    }
    const whole = taken.join('\n');
    const body = whole.slice(0, MAX_ANSWER_LENGTH);
    const next = startLine + taken.length;
    const notes = [
      // A single line longer than an answer: there is no line to continue from.
      ...(whole.length > body.length ? [`Line ${startLine} has ${whole.length} characters: only the first ${body.length} are here.`] : []),
      ...(next <= lines.length ? [`Lines ${startLine}-${next - 1} of ${lines.length}. Continue with startLine ${next}.`] : []),
    ];
    return notes.length > 0 ? [body, notes.join(' ')] : [body];
  }

  /** The whole text of a note; one that is not UTF-8 is refused, since writing it back would spoil it. */
  private async source(note: string): Promise<string> {
    const bytes = await fs.readFile(this.service.hostPath(note));
    const content = bytes.toString('utf-8');
    if (!Buffer.from(content, 'utf-8').equals(bytes)) throw new ToolError('The note is not UTF-8 text.');
    return content;
  }

  private async runQuery(query: string, count: number): Promise<string[]> {
    const response = await this.service.query({
      syntax: query.trimStart().startsWith('(') ? 'simple' : 'doku',
      text: query,
      weekStart: 1,
    });
    if (!response.ok) {
      const { code, detail, line, column } = response.error;
      throw new ToolError(`Query error at line ${line}, column ${column}: ${code}${detail ? ` (${detail})` : ''}`);
    }
    const rows = await this.inside(response.rows.slice(0, count));
    return json({
      total: response.total,
      rows: rows.map(({ kind, path, title, line, text: blockText, breadcrumb, values }) => ({
        kind,
        path,
        title,
        ...(line === null ? {} : { line: line + 1 }),
        ...(blockText === null ? {} : { text: blockText }),
        ...(breadcrumb.length > 0 ? { breadcrumb } : {}),
        values: Object.fromEntries(response.query.columns.flatMap((column) => (values[column] === undefined ? [] : [[column, values[column]]]))),
      })),
    });
  }

  private async listTasks(dueBy: unknown, tag: unknown, count: number): Promise<string[]> {
    const day = dueBy === undefined ? null : this.day(dueBy, 'dueBy');
    const wanted = tag === undefined ? null : String(tag).replace(/^#/, '').toLowerCase();
    const matching = this.service.tasks().filter((task) => {
      const dates = [task.scheduled, task.deadline].filter((date): date is string => date !== null);
      if (day !== null && !dates.some((date) => date <= day)) return false;
      if (wanted === null) return true;
      return task.tags.some((name) => name.toLowerCase() === wanted || name.toLowerCase().startsWith(`${wanted}/`));
    });
    const tasks = await this.inside(matching.slice(0, count));
    return json({
      total: matching.length,
      tasks: tasks.map((task) => ({ ...task, line: task.line + 1 })),
    });
  }

  /** Type of a property to write: from the value, and from the vault for links. */
  private async propertyType(key: string, value: PropertySetRequest['value']): Promise<PropertyType> {
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    const id = normalizePropertyKey(key);
    const known = (await this.service.properties()).keys.find((item) => item.id === id)?.type;
    if (Array.isArray(value)) return known === 'linkList' ? 'linkList' : 'list';
    if (typeof value !== 'string') return 'text';
    if (known === 'link' && value.startsWith('[[')) return 'link';
    if (parseIsoDate(value)) return 'date';
    return /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(value) ? 'datetime' : 'text';
  }

  private day(value: unknown, name: string): string {
    const day = String(value);
    if (!parseIsoDate(day)) throw new ToolError(`${name} must be a day as YYYY-MM-DD`);
    return day;
  }

  /** The note at `path`, refused when the file is really somewhere else. */
  private async existing(path: string): Promise<string> {
    const checked = this.service.hostPath(path);
    const note = relative(this.root, checked).split(sep).join('/');
    if (!(await this.isInside(note))) throw new VaultError('not-found');
    return note;
  }

  private async inside<T extends { path: string }>(items: T[]): Promise<T[]> {
    const checks = await Promise.all(items.map((item) => this.isInside(item.path)));
    return items.filter((_, index) => checks[index]);
  }

  /** The file's real path is in the vault and in no hidden folder. */
  private async isInside(path: string): Promise<boolean> {
    const real = await fs.realpath(join(this.root, ...path.split('/'))).catch(() => null);
    if (real === null) return false;
    const rel = relative(this.root, real);
    return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel) && !isHiddenPath(rel.split(sep).join('/'));
  }
}
