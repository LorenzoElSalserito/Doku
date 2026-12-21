/**
 * Callouts (`> [!NOTE] Optional title`, PRD V2.6.4): the five types GitHub
 * and Obsidian share, and how the PDFs print them: a quote headed by the
 * title, or by the type's name in the reader's language.
 */

export const CALLOUT_TYPES = ['note', 'tip', 'important', 'warning', 'caution'] as const;
export type CalloutType = (typeof CALLOUT_TYPES)[number];

const CALLOUT_HEAD_RE = /^([ \t]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)?>[ \t]?)\[!([A-Za-z]+)\][ \t]*(.*)$/;
const FENCE_RE = /^[ \t]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)?(?:>[ \t]?)*(`{3,}|~{3,})/;

/** The type and title of a callout's first line, or null. */
export function matchCalloutHead(line: string): { prefix: string; type: CalloutType; title: string | null } | null {
  const match = CALLOUT_HEAD_RE.exec(line);
  if (!match) return null;
  const type = match[2]!.toLowerCase();
  if (!(CALLOUT_TYPES as readonly string[]).includes(type)) return null;
  return { prefix: match[1]!, type: type as CalloutType, title: match[3]!.trim() || null };
}

/** Each callout head becomes `**Title**` (or the type's name) inside its quote; code is left alone. */
export function printCallouts(markdown: string, labels: Record<CalloutType, string>): string {
  const lines = markdown.split('\n');
  let fence: string | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    const opener = FENCE_RE.exec(line)?.[1];
    if (fence) {
      if (opener && opener[0] === fence[0] && opener.length >= fence.length) fence = null;
      continue;
    }
    if (opener) {
      fence = opener;
      continue;
    }
    const head = matchCalloutHead(line.replace(/\r$/, ''));
    if (!head) continue;
    const title = (head.title ?? labels[head.type]).replace(/([*_`\\[\]])/g, '\\$1');
    lines[index] = `${head.prefix}**${title}**${line.endsWith('\r') ? '\r' : ''}`;
  }
  return lines.join('\n');
}
