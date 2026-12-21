import type { QueryErrorInfo, QueryResponse } from '@doku/application';
import { findQueryBlocks, printQuery, type QueryPrintLabels } from '@doku/domain';
import type { Dictionary } from '../../i18n/keys.js';
import { fieldLabel } from './queryValues.js';

type Run = (syntax: 'simple' | 'doku', text: string) => Promise<QueryResponse>;

/** "12 results", or "200 of 512 results" when the query stopped short. */
export function countLabel(copy: Dictionary['queries'], count: number, total: number): string {
  if (total > count) return copy.countLimited.replace('{{count}}', String(count)).replace('{{total}}', String(total));
  return count === 1 ? copy.countOne : copy.count.replace('{{count}}', String(count));
}

/** A query error in the reader's language. */
export function errorMessage(copy: Dictionary['queries'], error: QueryErrorInfo): string {
  const known = (copy.errors as Record<string, string>)[error.code];
  return (known ?? copy.failed).replace('{{detail}}', error.detail ?? '');
}

function printLabels(copy: Dictionary['queries']): QueryPrintLabels {
  return {
    untitled: copy.untitled,
    count: (count, total) => countLabel(copy, count, total),
    field: (field) => fieldLabel(field, copy),
    noValue: copy.noValue,
    yes: copy.yes,
    no: copy.no,
  };
}

/** The static Markdown that takes the place of one query block. */
async function printed(syntax: 'simple' | 'doku' | 'advanced', text: string, copy: Dictionary['queries'], run: Run): Promise<string> {
  if (syntax === 'advanced') return `> ${copy.advanced}\n\n\`\`\`\n${text}\n\`\`\`\n`;
  let response: QueryResponse;
  try {
    response = await run(syntax, text);
  } catch {
    return `> ${copy.failed}\n`;
  }
  if (!response.ok) {
    return `> **${copy.errorTitle}**: ${errorMessage(copy, response.error)}\n`;
  }
  return printQuery(response.query, response, printLabels(copy));
}

/**
 * The note with every query block replaced by its result as a table or a
 * list (PRD V2.10.3), so a PDF shows what the preview shows. A block in a
 * list item keeps its marker and indentation.
 */
export async function printableQueries(markdown: string, copy: Dictionary['queries'], run: Run): Promise<string> {
  const blocks = findQueryBlocks(markdown);
  if (blocks.length === 0) return markdown;
  const lines = markdown.split(/\r?\n|\r/);
  for (const block of [...blocks].reverse()) {
    const first = lines[block.startLine] ?? '';
    const prefix = block.syntax === 'simple' ? (/^\s*(?:[-*+]\s+|\d+[.)]\s+)?/.exec(first)?.[0] ?? '') : (/^\s*/.exec(first)?.[0] ?? '');
    const indent = ' '.repeat(prefix.length);
    const body = (await printed(block.syntax, block.text, copy, run)).replace(/\n+$/, '').split('\n');
    const out = body.map((line, index) => (index === 0 ? prefix + line : line === '' ? '' : indent + line));
    // A macro at the end of a paragraph starts a block of its own.
    const before = block.startLine > 0 && lines[block.startLine - 1]!.trim() !== '' && prefix.trim() === '' ? [''] : [];
    const after = block.endLine + 1 < lines.length && lines[block.endLine + 1]!.trim() !== '' ? [''] : [];
    lines.splice(block.startLine, block.endLine - block.startLine + 1, ...before, ...out, ...after);
  }
  return lines.join('\n');
}
