/**
 * Rows of the palette list for each mode (PRD V2.9; PLAN K3.3).
 *
 * Owns: turning commands, notes and search results into one flat list of
 * rows with fixed heights, ready for the virtualized list.
 * Does not: fetch anything or render.
 */
import type { NoteSearchResult, NoteSummary, SearchMatch } from '@doku/application';
import type { RunnableCommand } from '../../commands/registry.js';
import { fuzzyMatch } from './fuzzy.js';

export type PaletteMode = 'commands' | 'notes' | 'search';

export type PaletteRow =
  | { kind: 'header'; key: string; label: string }
  | {
      kind: 'command';
      key: string;
      command: RunnableCommand;
      indices: number[];
      /** False under the header of its own category. */
      showCategory: boolean;
    }
  | { kind: 'note'; key: string; note: NoteSummary; label: string; indices: number[] }
  | { kind: 'create'; key: string; name: string }
  | { kind: 'result'; key: string; result: NoteSearchResult }
  | { kind: 'match'; key: string; path: string; match: SearchMatch }
  | { kind: 'more'; key: string; count: number };

export const ROW_HEIGHT: Record<PaletteRow['kind'], number> = {
  header: 30,
  command: 40,
  note: 48,
  create: 40,
  result: 44,
  match: 34,
  more: 26,
};

export function isSelectable(row: PaletteRow): boolean {
  return row.kind !== 'header' && row.kind !== 'more';
}

/** Puts matches that need the category name after direct label matches. */
const CATEGORY_MATCH_PENALTY = 1000;
const MAX_NOTES = 100;
const RECENT_NOTES = 50;

/**
 * Empty query: recent commands first, then every command by category.
 * Otherwise: the fuzzy matches, best first; a recent command breaks ties.
 */
export function commandRows(
  commands: readonly RunnableCommand[],
  query: string,
  recentIds: readonly string[],
  recentLabel: string,
): PaletteRow[] {
  if (!query.trim()) {
    const rows: PaletteRow[] = [];
    const recent = recentIds
      .map((id) => commands.find((command) => command.id === id))
      .filter((command): command is RunnableCommand => Boolean(command));
    if (recent.length > 0) {
      rows.push({ kind: 'header', key: 'h:recent', label: recentLabel });
      for (const command of recent)
        rows.push({ kind: 'command', key: `r:${command.id}`, command, indices: [], showCategory: true });
    }
    let category = '';
    for (const command of commands) {
      if (command.category !== category) {
        category = command.category;
        rows.push({ kind: 'header', key: `h:${category}`, label: command.categoryLabel });
      }
      rows.push({ kind: 'command', key: `c:${command.id}`, command, indices: [], showCategory: false });
    }
    return rows;
  }
  return commands
    .map((command) => {
      const recentBonus = recentIds.includes(command.id) ? 2 : 0;
      const direct = fuzzyMatch(query, command.label);
      if (direct) return { command, score: direct.score + recentBonus, indices: direct.indices };
      // "view split" finds "Split view" through its category, ranked after
      // every command whose own label matches.
      const prefix = [...`${command.categoryLabel} `].length;
      const viaCategory = fuzzyMatch(query, `${command.categoryLabel} ${command.label}`);
      if (!viaCategory) return null;
      return {
        command,
        score: viaCategory.score + recentBonus - CATEGORY_MATCH_PENALTY,
        indices: viaCategory.indices.filter((index) => index >= prefix).map((index) => index - prefix),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.score - a.score)
    .map(({ command, indices }) => ({
      kind: 'command' as const,
      key: `c:${command.id}`,
      command,
      indices,
      showCategory: true,
    }));
}

/**
 * Empty query: the most recently changed notes. Otherwise the fuzzy matches on
 * title or alias, and (when `canCreate`) a row to create the note when no
 * title or alias is exactly the query.
 */
export function noteRows(
  notes: readonly NoteSummary[],
  query: string,
  canCreate = true,
): PaletteRow[] {
  const text = query.trim();
  if (!text) {
    return [...notes]
      .sort((a, b) => b.mtimeMs - a.mtimeMs)
      .slice(0, RECENT_NOTES)
      .map((note) => ({
        kind: 'note',
        key: `n:${note.path}`,
        note,
        label: note.title,
        indices: [],
      }));
  }
  const scored: { note: NoteSummary; label: string; score: number; indices: number[] }[] = [];
  for (const note of notes) {
    let best: { label: string; score: number; indices: number[] } | null = null;
    for (const [label, penalty] of [
      [note.title, 0],
      ...note.aliases.map((alias) => [alias, 1] as const),
    ] as const) {
      const match = fuzzyMatch(text, label);
      if (match && (!best || match.score - penalty > best.score)) {
        best = { label, score: match.score - penalty, indices: match.indices };
      }
    }
    if (best) scored.push({ note, ...best });
  }
  scored.sort((a, b) => b.score - a.score || b.note.mtimeMs - a.note.mtimeMs);
  const rows: PaletteRow[] = scored
    .slice(0, MAX_NOTES)
    .map(({ note, label, indices }) => ({
      kind: 'note',
      key: `n:${note.path}`,
      note,
      label,
      indices,
    }));
  const lower = text.toLowerCase();
  const exists = notes.some(
    (note) =>
      note.title.toLowerCase() === lower ||
      note.aliases.some((alias) => alias.toLowerCase() === lower),
  );
  if (canCreate && !exists) rows.push({ kind: 'create', key: 'create', name: text });
  return rows;
}

/** Search results grouped by note: the note, then its matching lines. */
export function resultRows(results: readonly NoteSearchResult[]): PaletteRow[] {
  const rows: PaletteRow[] = [];
  for (const result of results) {
    rows.push({ kind: 'result', key: `s:${result.path}`, result });
    for (const match of result.matches) {
      rows.push({ kind: 'match', key: `m:${result.path}:${match.line}`, path: result.path, match });
    }
    const more = result.matchCount - result.matches.length;
    if (more > 0) rows.push({ kind: 'more', key: `x:${result.path}`, count: more });
  }
  return rows;
}
