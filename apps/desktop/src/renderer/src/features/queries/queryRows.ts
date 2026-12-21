/** Small readings of query rows shared by the views. */
import type { QueryRowItem } from '@doku/application';

const DONE = new Set(['DONE', 'CANCELED', 'CANCELLED']);
const LEAD_RE = /^(?:(?:TODO|DOING|LATER|NOW|WAITING|IN-PROGRESS|DONE|CANCELED|CANCELLED)\s+|\[[ xX]\]\s+)?(?:\[#[ABC]\]\s+)?/;

/** Stable key of a row: its note and line. */
export const rowKey = (row: QueryRowItem): string => `${row.path}#${row.line ?? ''}`;

/** A row with a task marker. */
export const isTask = (row: QueryRowItem): boolean => typeof row.values.task === 'string' && row.values.task !== '';

export const isDone = (row: QueryRowItem): boolean => DONE.has(String(row.values.task ?? ''));

/** First line of a block without the task marker, checkbox and priority the views draw themselves. */
export function blockLabel(row: QueryRowItem): string {
  if (row.kind === 'note' || row.text === null) return row.title;
  const first = row.text.split('\n', 1)[0]!.trim();
  const label = first.replace(LEAD_RE, '').replace(/\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g, (_, target: string, alias?: string) => alias ?? target);
  return label || row.title;
}
