import {
  expandTransclusions,
  printCallouts,
  type CalloutType,
  type ExportLabels,
  type TransclusionRef,
  type TransclusionResolver,
  type TransclusionSource,
} from '@doku/domain';

/**
 * Loads what an embed or a block reference written in note `from` points to:
 * the link is resolved like any other link of the note, then the index
 * returns the block, the section or the whole note. Answers are cached for
 * the life of the resolver.
 */
export function createTransclusionResolver(from: string): TransclusionResolver {
  const cache = new Map<string, Promise<TransclusionSource | null>>();
  return (ref: TransclusionRef) => {
    const key = JSON.stringify(ref);
    let pending = cache.get(key);
    if (!pending) {
      pending = load(from, ref).catch(() => null);
      cache.set(key, pending);
    }
    return pending;
  };
}

async function load(from: string, ref: TransclusionRef): Promise<TransclusionSource | null> {
  const link = ref.kind === 'block' ? { kind: 'blockRef' as const, target: ref.id } : { kind: 'wiki' as const, target: ref.target };
  const [where] = await window.doku.index.resolveLinks({ from, links: [link] });
  if (!where || where.status !== 'resolved') return null;
  return window.doku.index.transclude({
    path: where.path,
    heading: ref.kind === 'note' ? ref.heading : null,
    blockId: ref.kind === 'block' ? ref.id : ref.blockId,
  });
}

/**
 * The note as the PDFs print it: embeds expanded, block references as their
 * text with a footnote, callouts as quotes headed by their title. If the
 * index cannot answer, the note is printed as written.
 */
export async function printableBlocks(
  markdown: string,
  resolve: TransclusionResolver,
  labels: ExportLabels & { callouts: Record<CalloutType, string> },
  notePath: string,
): Promise<string> {
  const expanded = await expandTransclusions(markdown, resolve, labels, notePath).catch(() => markdown);
  return printCallouts(expanded, labels.callouts);
}
