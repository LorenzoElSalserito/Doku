/**
 * Cloze deletions (PRD V2.12, Logseq syntax): `{{cloze text}}` hides `text`
 * on the front of a card and reveals it on the back. Which blocks are cards
 * is decided by the note parser (`Block.card`).
 */

const CLOZE_RE = /\{\{cloze\s+([^}]*?)\s*\}\}/gi;

/** The hidden texts of the cloze deletions, in order. */
export function clozeTexts(text: string): string[] {
  return [...text.matchAll(CLOZE_RE)].map((match) => match[1]!);
}

/** A piece of a card's front: plain text or a cloze deletion. */
export type CardPart = { kind: 'text'; text: string } | { kind: 'cloze'; text: string };

/** The text split around its cloze deletions, for showing them hidden or revealed. */
export function cardParts(text: string): CardPart[] {
  const parts: CardPart[] = [];
  let last = 0;
  for (const match of text.matchAll(CLOZE_RE)) {
    if (match.index! > last) parts.push({ kind: 'text', text: text.slice(last, match.index) });
    parts.push({ kind: 'cloze', text: match[1]! });
    last = match.index! + match[0].length;
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) });
  return parts;
}

/** The text with every cloze shown as its plain words (preview, PDF, search). */
export function revealClozes(text: string): string {
  return text.replace(CLOZE_RE, (_, hidden: string) => hidden);
}
