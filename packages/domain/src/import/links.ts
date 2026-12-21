import { parseMarkdownDestination } from '../markdown/inline';
import { writeDestination } from '../links/destination';
import { relativeVaultPath } from '../links/rename';
import { joinVaultPath, vaultPathDirname } from '../vault/paths';

/**
 * Link rewriting for imports (PRD V2.19): the files of the source get new paths, so the links
 * between them are written again. Text in code (fenced blocks, `spans`) is never touched.
 */

/** A note's lines with what is code marked, so links inside it stay as they are. */
function* proseLines(text: string): Generator<{ index: number; line: string; code: boolean }> {
  const lines = text.split('\n');
  let fence: string | null = null;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!;
    const open = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fence === null && open) {
      fence = open[1]!;
      yield { index, line, code: true };
      continue;
    }
    if (fence !== null) {
      if (new RegExp(`^\\s{0,3}${fence[0] === '`' ? '`' : '~'}{${fence.length},}\\s*$`).test(line)) fence = null;
      yield { index, line, code: true };
      continue;
    }
    yield { index, line, code: false };
  }
}

/** Ranges of inline code on a line: `[start, end)`. */
function codeRanges(line: string): [number, number][] {
  const ranges: [number, number][] = [];
  const re = /(`+)[\s\S]*?\1/g;
  for (let m = re.exec(line); m; m = re.exec(line)) ranges.push([m.index, m.index + m[0].length]);
  return ranges;
}

const inCode = (ranges: [number, number][], at: number) => ranges.some(([start, end]) => at >= start && at < end);

/** End (index after `)`) and raw destination of a Markdown link whose `(` is at `open`, or null. */
function destinationAt(line: string, open: number): { end: number; raw: string; title: string } | null {
  let i = open + 1;
  while (line[i] === ' ') i++;
  const start = i;
  if (line[i] === '<') {
    const close = line.indexOf('>', i);
    if (close < 0) return null;
    i = close + 1;
  } else {
    let depth = 0;
    for (; i < line.length; i++) {
      const c = line[i]!;
      if (c === '\\') {
        i++;
        continue;
      }
      if (c === ' ' || c === '\t') break;
      if (c === '(') depth++;
      else if (c === ')') {
        if (depth === 0) break;
        depth--;
      }
    }
  }
  const raw = line.slice(start, i);
  const rest = /^(\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/.exec(line.slice(i));
  if (!rest) return null;
  return { end: i + rest[0].length, raw, title: rest[1] ?? '' };
}

/**
 * Rewrites the Markdown links and images of a note that moves from `from` to `to`. `moved`
 * gets the path a link pointed at in the source (resolved against `from`'s folder) and gives
 * its path in the new vault, or null when the import has no such file (the link is then left
 * as it was, and reported through `missing`). URLs, anchors and absolute paths are left alone.
 */
export function rebaseMarkdownLinks(
  text: string,
  from: string,
  to: string,
  moved: (sourcePath: string) => string | null,
  missing?: (destination: string) => void,
): string {
  if (!text.includes('](')) return text;
  const out = text.split('\n');
  for (const { index, line, code } of proseLines(text)) {
    if (code || !line.includes('](')) continue;
    const ranges = line.includes('`') ? codeRanges(line) : [];
    let result = '';
    let last = 0;
    for (let at = line.indexOf('](', 0); at >= 0; at = line.indexOf('](', at + 2)) {
      if (inCode(ranges, at)) continue;
      const found = destinationAt(line, at + 1);
      if (!found) continue;
      const parsed = parseMarkdownDestination(found.raw);
      if (!parsed) continue;
      const source = joinVaultPath(vaultPathDirname(from), parsed.target);
      const target = source === null ? null : moved(source);
      if (target === null) {
        missing?.(parsed.target);
        continue;
      }
      const fragment = parsed.blockId !== null ? `^${parsed.blockId}` : parsed.heading;
      const written = writeDestination(relativeVaultPath(vaultPathDirname(to), target), fragment === null ? null : encodeFragment(fragment));
      result += `${line.slice(last, at + 2)}${written}${found.title})`;
      last = found.end;
      at = found.end - 2;
    }
    if (last > 0) out[index] = result + line.slice(last);
  }
  return out.join('\n');
}

function encodeFragment(fragment: string): string {
  return fragment.replace(/[\s()<>%]/g, (c) => encodeURIComponent(c));
}

/**
 * Rewrites the targets of wikilinks and embeds (`[[target#x|label]]`, `![[target]]`): `rename`
 * gets the target as written and gives the new one, or null to leave it. A `label` it gives is
 * shown in place of the old target when the link had none (`[[Dec 19th, 2026]]` →
 * `[[2026_12_19|Dec 19th, 2026]]`).
 */
export function rewriteWikiTargets(text: string, rename: (target: string) => string | { target: string; label: string } | null): string {
  if (!text.includes('[[')) return text;
  const out = text.split('\n');
  for (const { index, line, code } of proseLines(text)) {
    if (code || !line.includes('[[')) continue;
    const ranges = line.includes('`') ? codeRanges(line) : [];
    out[index] = line.replace(/\[\[([^\]\n|#]+)((?:#[^\]\n|]*)?(?:\|[^\]\n]*)?)\]\]/g, (whole, target: string, rest: string, offset: number) => {
      if (inCode(ranges, offset)) return whole;
      const next = rename(target.trim());
      if (next === null) return whole;
      if (typeof next === 'string') return `[[${next}${rest}]]`;
      return `[[${next.target}${rest}${rest.includes('|') ? '' : `|${next.label}`}]]`;
    });
  }
  return out.join('\n');
}

/** The lines of a note outside code, for importers that convert line by line. */
export function mapProseLines(text: string, map: (line: string) => string): string {
  const out = text.split('\n');
  for (const { index, line, code } of proseLines(text)) if (!code) out[index] = map(line);
  return out.join('\n');
}
