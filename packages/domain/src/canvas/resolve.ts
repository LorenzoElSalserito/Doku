import { parseNote } from '../markdown/parse';
import { folderDistance } from '../links/resolve';
import { relativeVaultPath, type TextEdit } from '../links/rename';
import { linkSpanAt } from '../links/spans';
import { joinVaultPath, vaultPathDirname } from '../vault/paths';
import { isCanvasPath } from './model';

/**
 * A link to a canvas written in a note (`![[Board.canvas]]`,
 * `[[maps/Board.canvas]]`, `[a](../Board.canvas)`), resolved like a note
 * link: by file name, case-insensitive, restricted to the written folders;
 * the canvas nearest to the note wins, a tie is ambiguous. A path relative
 * to the note is tried last. `canvases` are the vault paths of every canvas.
 */
export function resolveCanvasTarget(
  target: string,
  fromPath: string,
  canvases: readonly string[],
): { status: 'resolved'; path: string } | { status: 'ambiguous'; candidates: string[] } | { status: 'missing' } {
  return resolveFileTarget(target, fromPath, canvases, isCanvasPath);
}

/** The same resolution for any kind of file that is not a note (`accept` names the kind: PDFs). */
export function resolveFileTarget(
  target: string,
  fromPath: string,
  files: readonly string[],
  accept: (path: string) => boolean,
): { status: 'resolved'; path: string } | { status: 'ambiguous'; candidates: string[] } | { status: 'missing' } {
  const written = target.replace(/\\/g, '/').replace(/^\.?\//, '').trim();
  if (!accept(written)) return { status: 'missing' };
  const segments = written.split('/').filter(Boolean);
  const name = (segments.pop() ?? '').toLowerCase();
  const folders = segments.join('/').toLowerCase();
  const candidates = files.filter((path) => {
    const parts = path.split('/');
    if ((parts.pop() ?? '').toLowerCase() !== name) return false;
    const dir = parts.join('/').toLowerCase();
    return folders === '' || dir === folders || dir.endsWith(`/${folders}`);
  });
  if (candidates.length === 1) return { status: 'resolved', path: candidates[0]! };
  if (candidates.length > 1) {
    const fromDir = vaultPathDirname(fromPath);
    let best: string[] = [];
    let bestDistance = Infinity;
    for (const path of candidates) {
      const distance = folderDistance(fromDir, vaultPathDirname(path));
      if (distance < bestDistance) {
        bestDistance = distance;
        best = [path];
      } else if (distance === bestDistance) best.push(path);
    }
    return best.length === 1 ? { status: 'resolved', path: best[0]! } : { status: 'ambiguous', candidates: best.sort() };
  }
  const joined = joinVaultPath(vaultPathDirname(fromPath), written);
  const relative = joined ? files.find((path) => path.toLowerCase() === joined.toLowerCase()) : undefined;
  return relative ? { status: 'resolved', path: relative } : { status: 'missing' };
}

/**
 * Edits that keep the canvas links of a note (`![[Board.canvas]]`, `[a](Board.canvas)`) on a
 * canvas that moves from `fromPath` to `toPath`. A wikilink keeps the bare file name when that
 * still finds the canvas, else takes its vault path; a Markdown link takes the path relative to
 * the note. Alias, `!`, brackets and `<...>` are kept.
 */
export function planCanvasLinkRewrites(input: {
  source: string;
  sourcePath: string;
  fromPath: string;
  toPath: string;
  /** Every canvas of the vault, before and after the move. */
  before: readonly string[];
  after: readonly string[];
}): TextEdit[] {
  const { source, sourcePath, fromPath, toPath, before, after } = input;
  if (fromPath === toPath) return [];
  const lines = source.split('\n');
  const edits: TextEdit[] = [];
  for (const link of parseNote(sourcePath, source).links) {
    if (link.kind === 'blockRef' || !isCanvasPath(link.target)) continue;
    const resolved = resolveCanvasTarget(link.target, sourcePath, before);
    if (resolved.status !== 'resolved' || resolved.path !== fromPath) continue;
    const lineText = lines[link.line] ?? '';
    const span = linkSpanAt(lineText, link);
    if (!span || span.syntax === 'ref') continue;
    const written = lineText.slice(span.targetStart, span.targetEnd);
    let text: string;
    if (span.syntax === 'wiki') {
      const name = toPath.slice(toPath.lastIndexOf('/') + 1);
      const byName = resolveCanvasTarget(name, sourcePath, after);
      text = byName.status === 'resolved' && byName.path === toPath ? name : toPath;
    } else {
      const path = relativeVaultPath(vaultPathDirname(sourcePath), toPath);
      text =
        !span.angle && (written.includes('%') || /\s/.test(path))
          ? path.split('/').map((segment) => (segment === '..' ? segment : encodeURIComponent(segment))).join('/')
          : path;
    }
    if (text !== written) edits.push({ line: link.line, start: span.targetStart, end: span.targetEnd, text });
  }
  return edits;
}
