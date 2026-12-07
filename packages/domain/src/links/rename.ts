/**
 * Link rewriting for rename and move (PRD V2.5.2; PLAN K2.1).
 *
 * After a note moves from `old` to `new`, every link that pointed at it must
 * still point at it, and the moved note's own relative links must still
 * reach their targets. Only the target as written changes: alias, heading,
 * `^id`, brackets, `!`, `<...>`, extension style and spacing are kept. A link
 * that already resolves correctly after the move (`[[Nota]]` when only the
 * folder changed) is left alone, and block references never change.
 */
import { parseNote } from '../markdown/parse';
import { noteTitleFromPath, vaultPathDirname } from '../vault/paths';
import { isNoteLink, resolveLink, type LinkCatalog } from './resolve';
import { linkSpanAt } from './spans';

/** Replacement of columns `start`..`end` (exclusive) on `line`. */
export interface TextEdit {
  line: number;
  start: number;
  end: number;
  text: string;
}

export interface LinkRewriteInput {
  source: string;
  /** Where the note is before and after the operation (they differ for the moved note). */
  sourcePath: string;
  sourcePathAfter: string;
  /** Every moved note: old path → new path. */
  moves: ReadonlyMap<string, string>;
  before: LinkCatalog;
  after: LinkCatalog;
}

const NOTE_EXTENSION = /\.(md|markdown|mdown)$/i;

/** Edits that keep every note link of `source` pointing at the same note after the moves. */
export function planLinkRewrites(input: LinkRewriteInput): TextEdit[] {
  const { source, sourcePath, sourcePathAfter, moves, before, after } = input;
  const lines = source.split('\n');
  const edits: TextEdit[] = [];
  for (const link of parseNote(sourcePath, source).links) {
    if (link.kind === 'blockRef' || !isNoteLink(link)) continue;
    const resolved = resolveLink(link, sourcePath, before);
    if (resolved.status !== 'resolved') continue;
    const targetAfter = moves.get(resolved.path) ?? resolved.path;
    if (targetAfter === resolved.path && sourcePathAfter === sourcePath) continue;
    const still = resolveLink(link, sourcePathAfter, after);
    if (still.status === 'resolved' && still.path === targetAfter) continue;

    const lineText = lines[link.line] ?? '';
    const span = linkSpanAt(lineText, link);
    if (!span || span.syntax === 'ref') continue;
    const written = lineText.slice(span.targetStart, span.targetEnd);
    const text =
      span.syntax === 'wiki'
        ? wikiTarget(targetAfter, sourcePathAfter, after, NOTE_EXTENSION.test(written))
        : relativeTarget(targetAfter, sourcePathAfter, written, span.angle);
    if (text !== written) edits.push({ line: link.line, start: span.targetStart, end: span.targetEnd, text });
  }
  return edits;
}

/**
 * How a wikilink names `target` from `fromPath`: the bare title when that
 * resolves to it, else the vault path (without extension unless `keepExtension`).
 */
export function wikiTarget(target: string, fromPath: string, catalog: LinkCatalog, keepExtension = false): string {
  const title = noteTitleFromPath(target);
  const byTitle = resolveLink({ kind: 'wiki', target: title }, fromPath, catalog);
  const base = byTitle.status === 'resolved' && byTitle.path === target ? title : target.replace(NOTE_EXTENSION, '');
  if (!keepExtension) return base;
  const extension = NOTE_EXTENSION.exec(target)?.[0] ?? '.md';
  return `${base}${extension}`;
}

/** `[a](...)` destination from `fromPath` to `target`, in the style of `written`. */
function relativeTarget(target: string, fromPath: string, written: string, angle: boolean): string {
  let path = relativeVaultPath(vaultPathDirname(fromPath), target);
  if (!NOTE_EXTENSION.test(decodeSafe(written))) path = path.replace(NOTE_EXTENSION, '');
  if (angle) return path;
  // Without `<...>` a destination cannot hold spaces: percent-encode, and keep
  // encoding when the original was encoded.
  return written.includes('%') || /\s/.test(path)
    ? path.split('/').map((segment) => (segment === '..' ? segment : encodeURIComponent(segment))).join('/')
    : path;
}

/** `../b/c.md` style path from folder `fromDir` to note `to` (both vault-relative). */
export function relativeVaultPath(fromDir: string, to: string): string {
  const a = fromDir === '' ? [] : fromDir.split('/');
  const b = to.split('/');
  let common = 0;
  while (common < a.length && common < b.length - 1 && a[common] === b[common]) common += 1;
  return [...a.slice(common).map(() => '..'), ...b.slice(common)].join('/');
}

/** Applies non-overlapping edits; edits on the same line are applied right to left. */
export function applyTextEdits(source: string, edits: readonly TextEdit[]): string {
  if (edits.length === 0) return source;
  const lines = source.split('\n');
  const sorted = [...edits].sort((x, y) => y.line - x.line || y.start - x.start);
  for (const edit of sorted) {
    const line = lines[edit.line];
    if (line === undefined) continue;
    lines[edit.line] = `${line.slice(0, edit.start)}${edit.text}${line.slice(edit.end)}`;
  }
  return lines.join('\n');
}

function decodeSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
