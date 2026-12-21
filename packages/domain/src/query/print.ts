/**
 * Query blocks in a note, and their static form for PDF exports
 * (PRD V2.10.3): a table for table, kanban and gallery views, a list for
 * list and calendar views, with the title and the count.
 */
import type { PropertyValue } from '../vault/types';
import { matchQueryMacro } from './simple';
import { columnsFor, groupRows, valueKey } from './sort';
import type { Query, QueryRow, QuerySyntax } from './types';

export interface QueryBlockSource {
  syntax: QuerySyntax | 'advanced';
  /** Query text: inside `{{query …}}`, inside the fence, or the Datalog lines. */
  text: string;
  /** 0-based first and last line of the block in the note. */
  startLine: number;
  endLine: number;
}

const FENCE_RE = /^[ \t]*(`{3,}|~{3,})[ \t]*([\w-]*)/;

/** Every query block of `markdown`, in order; code blocks of other languages are skipped. */
export function findQueryBlocks(markdown: string): QueryBlockSource[] {
  const lines = markdown.split(/\r?\n|\r/);
  const out: QueryBlockSource[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    const fence = FENCE_RE.exec(line);
    if (fence) {
      const marker = fence[1]!;
      let end = i + 1;
      while (end < lines.length) {
        const close = /^[ \t]*(`{3,}|~{3,})[ \t]*$/.exec(lines[end]!);
        if (close && close[1]![0] === marker[0] && close[1]!.length >= marker.length) break;
        end += 1;
      }
      if (fence[2]!.toLowerCase() === 'doku-query') {
        const indent = /^[ \t]*/.exec(line)![0].length;
        const body = lines.slice(i + 1, end).map((text) => text.slice(Math.min(indent, /^[ \t]*/.exec(text)![0].length)));
        out.push({ syntax: 'doku', text: body.join('\n'), startLine: i, endLine: Math.min(end, lines.length - 1) });
      }
      i = end;
      continue;
    }
    if (/^\s*(?:[-*+]\s+)?#\+BEGIN_QUERY\s*$/i.test(line)) {
      let end = i + 1;
      while (end < lines.length && !/^\s*#\+END_QUERY\s*$/i.test(lines[end]!)) end += 1;
      out.push({ syntax: 'advanced', text: lines.slice(i + 1, end).join('\n'), startLine: i, endLine: Math.min(end, lines.length - 1) });
      i = end;
      continue;
    }
    const simple = matchQueryMacro(line);
    if (simple !== null) out.push({ syntax: 'simple', text: simple, startLine: i, endLine: i });
  }
  return out;
}

/**
 * True when the note is one query block and nothing else (a saved view,
 * PRD V2.10.3): front matter, `key:: value` lines, headings and blank lines
 * around it are allowed.
 */
export function isQueryOnlyNote(source: string): boolean {
  const blocks = findQueryBlocks(source).filter((block) => block.syntax !== 'advanced');
  if (blocks.length !== 1) return false;
  const lines = source.replace(/^\uFEFF/, '').split(/\r?\n|\r/);
  let frontEnd = -1;
  if (lines[0]?.trim() === '---') {
    frontEnd = lines.findIndex((line, index) => index > 0 && /^(---|\.\.\.)\s*$/.test(line));
    if (frontEnd < 0) return false;
  }
  const block = blocks[0]!;
  return lines.every(
    (line, index) =>
      index <= frontEnd ||
      (index >= block.startLine && index <= block.endLine) ||
      line.trim() === '' ||
      /^#{1,6}\s/.test(line) ||
      /^\s*[\w-]+::(\s|$)/.test(line),
  );
}

export interface QueryPrintLabels {
  /** Heading when the query has no title. */
  untitled: string;
  /** "{{count}} results". */
  count: (count: number, total: number) => string;
  field: (field: string) => string;
  noValue: string;
  yes: string;
  no: string;
}

function cell(value: PropertyValue, labels: QueryPrintLabels): string {
  if (value === null || value === '') return '';
  if (Array.isArray(value)) return value.map((item) => cell(item, labels)).filter(Boolean).join(', ');
  if (typeof value === 'boolean') return value ? labels.yes : labels.no;
  return String(value).replace(/^\[\[(.*)\]\]$/, '$1');
}

const escapeCell = (text: string) => text.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const escapeText = (text: string) => text.replace(/([\\`*_[\]<>|])/g, '\\$1').replace(/^[#+-]/, '\\$&').replace(/^(\d+)([.)])/, '$1\\$2');

/** What printing reads of a row (the renderer's rows carry more). */
export type PrintableRow = Pick<QueryRow, 'kind' | 'path' | 'title' | 'line' | 'text' | 'breadcrumb' | 'values' | 'date'>;

function rowLabel(row: PrintableRow): string {
  if (row.kind === 'note') return row.title;
  const trail = [row.title, ...row.breadcrumb].join(' › ');
  // One line per item: the block's first line, read as text even when it starts like a heading or a list.
  return `${(row.text ?? '').split('\n', 1)[0]!.trim()} (${trail})`;
}

/** Static Markdown of a query result: heading line, then a table or a list. */
export function printQuery(
  query: Pick<Query, 'from' | 'view' | 'group' | 'columns' | 'title'>,
  result: { rows: readonly PrintableRow[]; total: number },
  labels: QueryPrintLabels,
): string {
  const head = `**${escapeText(query.title ?? labels.untitled)}** · ${labels.count(result.rows.length, result.total)}`;
  if (result.rows.length === 0) return `${head}\n`;
  if (query.view === 'list' || query.view === 'calendar') {
    const rows = query.view === 'calendar' ? [...result.rows].sort((a, b) => (a.date ?? '9999') < (b.date ?? '9999') ? -1 : 1) : result.rows;
    const items = rows.map((row) => {
      const date = query.view === 'calendar' ? `${row.date ?? labels.noValue} — ` : '';
      return `- ${escapeText(date + rowLabel(row))}`;
    });
    return `${head}\n\n${items.join('\n')}\n`;
  }
  let columns = columnsFor(query, result.rows);
  let rows = result.rows;
  if (query.view === 'kanban' && query.group) {
    columns = [query.group, ...columns.filter((column) => column !== query.group)];
    rows = groupRows(result.rows, query.group).flatMap((group) => group.rows);
  }
  const header = `| ${columns.map((column) => escapeCell(labels.field(column))).join(' | ')} |`;
  const rule = `| ${columns.map(() => '---').join(' | ')} |`;
  const body = rows.map((row) => {
    const cells = columns.map((column) => {
      if (query.view === 'kanban' && column === query.group && valueKey(row.values[column] ?? null) === null) return labels.noValue;
      return escapeCell(cell(row.values[column] ?? null, labels));
    });
    return `| ${cells.join(' | ')} |`;
  });
  return `${head}\n\n${[header, rule, ...body].join('\n')}\n`;
}
