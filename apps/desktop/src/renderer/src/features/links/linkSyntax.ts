/**
 * Link syntax as the renderer needs it (PRD V2.5.1): enough to draw links in
 * the preview and editor and to ask the index where they go. The index's
 * parser (`@doku/domain`) stays the reference; this mirrors its rules.
 */

import { isPicturePath } from '@doku/domain';

export type LinkKind = 'wiki' | 'markdown' | 'blockRef' | 'embed';

export interface WrittenLink {
  kind: LinkKind;
  target: string;
  heading: string | null;
  blockId: string | null;
  alias: string | null;
}

const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const BLOCK_ID = /^[A-Za-z0-9_-]+$/;

/** Splits the inside of `[[...]]` into target, heading, block id and alias. */
export function parseWikiInner(inner: string): Omit<WrittenLink, 'kind'> {
  let ref = inner;
  let alias: string | null = null;
  const bar = inner.indexOf('|');
  if (bar >= 0) {
    ref = inner.slice(0, bar);
    alias = inner.slice(bar + 1).trim() || null;
    if (ref.endsWith('\\')) ref = ref.slice(0, -1);
  }
  let heading: string | null = null;
  let blockId: string | null = null;
  const hash = ref.indexOf('#');
  if (hash >= 0) {
    const fragment = ref.slice(hash + 1).trim();
    ref = ref.slice(0, hash);
    if (fragment.startsWith('^')) blockId = fragment.slice(1);
    else heading = fragment || null;
  }
  return { target: ref.trim(), heading, blockId, alias };
}

/** True for a block reference id (`((id))`). */
export function isBlockId(value: string): boolean {
  return BLOCK_ID.test(value);
}

/**
 * Vault target of a Markdown link href, or null when it is external (any
 * scheme, `//`, `/abs`, `#anchor`) or not a note (an attachment such as `.pdf`).
 */
export function noteHrefTarget(href: string): { target: string; heading: string | null } | null {
  const value = href.trim();
  if (value === '' || value.startsWith('#') || value.startsWith('/') || SCHEME.test(value)) return null;
  const hash = value.indexOf('#');
  const path = decode(hash < 0 ? value : value.slice(0, hash));
  const last = path.split('/').pop() ?? path;
  if (/\.[A-Za-z0-9]{1,8}$/.test(last) && !/\.(md|markdown|mdown)$/i.test(last)) return null;
  if (path === '') return null;
  return { target: path, heading: hash < 0 ? null : decode(value.slice(hash + 1)) || null };
}

/** A picture embedded with `![[map.png]]`: the index looks for it among the vault's pictures. */
export function isPictureEmbed(kind: LinkKind, target: string): boolean {
  return kind === 'embed' && isPicturePath(target);
}

/** Key of a link in a resolution map. */
export function linkKey(kind: LinkKind, target: string): string {
  if (isPictureEmbed(kind, target)) return `picture:${target}`;
  return `${kind === 'markdown' ? 'markdown' : kind === 'blockRef' ? 'blockRef' : 'wiki'}:${target}`;
}

/**
 * Every distinct note link in `content`, outside fenced and inline code, in
 * the shape the index resolves.
 */
export function extractLinkTargets(content: string): { kind: LinkKind; target: string }[] {
  const seen = new Map<string, { kind: LinkKind; target: string }>();
  const add = (kind: LinkKind, target: string) => {
    if (target === '') return;
    const key = linkKey(kind, target);
    if (!seen.has(key)) seen.set(key, { kind: kind === 'embed' && !isPicturePath(target) ? 'wiki' : kind, target });
  };
  let fence: string | null = null;
  for (const raw of content.split('\n')) {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(raw)?.[1];
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      continue;
    }
    if (marker) {
      fence = marker;
      continue;
    }
    const line = raw.replace(/`+[^`]*`+/g, (m) => ' '.repeat(m.length));
    for (const match of line.matchAll(/(!?)\[\[([^\]\n]+)\]\]/g)) add(match[1] ? 'embed' : 'wiki', parseWikiInner(match[2]!).target);
    for (const match of line.matchAll(/\(\(([^)\s]+)\)\)/g)) if (isBlockId(match[1]!)) add('blockRef', match[1]!);
    for (const match of line.matchAll(/\]\(\s*(<[^>]+>|[^)\s]+)/g)) {
      const href = match[1]!.startsWith('<') ? match[1]!.slice(1, -1) : match[1]!;
      const note = noteHrefTarget(href);
      if (note) add('markdown', note.target);
    }
  }
  return [...seen.values()];
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
