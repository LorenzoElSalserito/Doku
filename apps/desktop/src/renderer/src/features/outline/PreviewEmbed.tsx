import { useContext, useEffect, useState } from 'react';
import {
  transclusionKey,
  type CalloutType,
  type TransclusionRef,
  type TransclusionResolver,
  type TransclusionSource,
} from '@doku/domain';
import { Icon } from '@doku/ui';
import type { CanvasLoader } from '../canvas/CanvasEmbed.js';
import type { BesideTarget } from '../links/NoteBeside.js';
import { usePreviewLinks } from '../links/usePreviewLinks.js';
import { IndexReady } from '../vault/indexReady.js';
import { MarkdownPreview, type PreviewProperties } from '../workspace/MarkdownPreview.js';

/** What the preview needs to draw embeds, block references and callouts. */
export interface PreviewBlocks {
  load: TransclusionResolver;
  /** Text of a referenced block, once the index answered. */
  blockText: (id: string) => string | undefined;
  /** Changes when the vault changes: embeds load again. */
  revision: number;
  /** Embeds drawn around this preview, as `path#part` (loops are not drawn again). */
  trail: readonly string[];
  openNote: (path: string) => void;
  /** Shows a linked note beside the open one (Shift with the click). */
  openBeside?: (target: BesideTarget) => void;
  /** Loads a canvas embedded by the note (`![[Board.canvas]]`); absent when canvases are off. */
  loadCanvas?: CanvasLoader;
  createNote: (name: string) => Promise<void>;
  notify: (message: string | null) => void;
  labels: {
    /** `From {{title}}`. */
    from: string;
    loop: string;
    missing: string;
    loading: string;
    callouts: Record<CalloutType, string>;
  };
}

const MAX_DEPTH = 6;

type EmbedState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'ready'; source: TransclusionSource };

/**
 * One embed in the preview: a framed excerpt headed “From Note” (a button
 * that opens the note), drawn with the same preview, its links resolved
 * from the embedded note. An embed that would contain itself, or nest
 * deeper than six levels, shows a short notice instead.
 */
export function PreviewEmbed({
  refSpec,
  blocks,
  properties,
}: {
  refSpec: TransclusionRef;
  blocks: PreviewBlocks;
  properties?: PreviewProperties;
}) {
  const [state, setState] = useState<EmbedState>({ status: 'loading' });
  const indexReady = useContext(IndexReady);
  const refKey = JSON.stringify(refSpec);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    void blocks
      .load(JSON.parse(refKey) as TransclusionRef)
      .then((source) => {
        if (!cancelled) setState(source ? { status: 'ready', source } : { status: 'missing' });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'missing' });
      });
    return () => {
      cancelled = true;
    };
    // `blocks.load` changes with every render of the note; the reference and
    // the vault revision are what make the embed load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refKey, blocks.revision]);

  if (state.status !== 'ready') {
    // Not found in an index still being built: it is read again when the index is complete.
    const status = indexReady ? state.status : 'loading';
    return (
      <div className={`markdown-preview__embed markdown-preview__embed--${status}`} role="note">
        {status === 'loading' ? blocks.labels.loading : blocks.labels.missing}
      </div>
    );
  }
  const { source } = state;
  const key = transclusionKey(source.path, refSpec);
  const looping = blocks.trail.includes(key) || blocks.trail.length > MAX_DEPTH;
  const title = blocks.labels.from.replace('{{title}}', source.title);
  return (
    <section className="markdown-preview__embed" aria-label={title} data-embed-path={source.path}>
      <header className="markdown-preview__embed-head">
        <button type="button" className="markdown-preview__embed-source" onClick={() => blocks.openNote(source.path)}>
          <Icon name="journals" size={13} />
          <span>{title}</span>
        </button>
      </header>
      {looping ? (
        <p className="markdown-preview__embed-loop" role="note">
          {blocks.labels.loop}
        </p>
      ) : (
        <EmbedBody source={source} trailKey={key} blocks={blocks} properties={properties} />
      )}
    </section>
  );
}

function EmbedBody({
  source,
  trailKey,
  blocks,
  properties,
}: {
  source: TransclusionSource;
  trailKey: string;
  blocks: PreviewBlocks;
  properties?: PreviewProperties;
}) {
  const embedded = usePreviewLinks({
    notePath: source.path,
    content: source.markdown,
    openNote: blocks.openNote,
    openBeside: blocks.openBeside,
    createNote: blocks.createNote,
    notify: blocks.notify,
  });
  const blockText = embedded.editorLinks?.blockText;
  return (
    <div className="markdown-preview__embed-body">
      <MarkdownPreview
        content={source.markdown}
        emptyLabel=""
        links={embedded.links}
        properties={properties}
        blocks={{
          ...blocks,
          trail: [...blocks.trail, trailKey],
          blockText: (id) => blockText?.(id) ?? blocks.blockText(id),
        }}
      />
    </div>
  );
}
