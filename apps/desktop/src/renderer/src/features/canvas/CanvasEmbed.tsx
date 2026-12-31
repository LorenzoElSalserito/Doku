import { useContext, useEffect, useId, useMemo, useState } from 'react';
import { isCanvasPath, matchEmbedLine, noteTitleFromPath, type TransclusionRef } from '@doku/domain';
import { Icon, useTheme } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { IndexReady } from '../vault/indexReady.js';
import { parseCanvasContent } from './canvasInteractions.js';
import { canvasSvg, readCanvasTheme, type CanvasTheme } from './canvasSvg.js';

/** A canvas a note embeds: its vault path and its file text. */
export interface CanvasSource {
  path: string;
  content: string;
}

export type CanvasLoader = (target: string) => Promise<CanvasSource | null>;

/** The language of the fence a PDF prints an embedded canvas from (its JSON on one line). */
export const CANVAS_FENCE = 'doku-canvas';

/** True for an embed of a canvas (`![[Board.canvas]]`). */
export function isCanvasEmbed(ref: TransclusionRef): ref is Extract<TransclusionRef, { kind: 'note' }> {
  return ref.kind === 'note' && isCanvasPath(ref.target);
}

/** Loads the canvases embedded by note `from`: the link is resolved like any link of the note. */
export function createCanvasLoader(from: string): CanvasLoader {
  return async (target) => {
    const [where] = await window.doku.index.resolveLinks({ from, links: [{ kind: 'embed', target }] });
    if (!where || where.status !== 'resolved') return null;
    const { content } = await window.doku.vault.read(where.path);
    return { path: where.path, content };
  };
}

/** The theme a printed page shows: light, whatever the app shows. */
function printTheme(): CanvasTheme {
  const probe = document.createElement('div');
  probe.dataset.theme = 'light';
  probe.hidden = true;
  document.body.append(probe);
  try {
    return readCanvasTheme(probe);
  } finally {
    probe.remove();
  }
}

/**
 * The note as a PDF prints it: each line that only embeds a canvas becomes
 * a `doku-canvas` fence with the canvas, which the export preview draws
 * and captures as a picture. Canvases that cannot be read stay as written.
 */
export async function printableCanvases(markdown: string, load: CanvasLoader): Promise<string> {
  const lines = markdown.split('\n');
  let fence: string | null = null;
  const out: string[] = [];
  for (const line of lines) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1] ?? null;
    if (fence !== null) {
      if (marker !== null && marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      out.push(line);
      continue;
    }
    if (marker !== null) {
      fence = marker;
      out.push(line);
      continue;
    }
    const match = matchEmbedLine(line.trim());
    const source = match && match.prefix === '' && isCanvasEmbed(match.ref) ? await load(match.ref.target).catch(() => null) : null;
    const parsed = source ? parseCanvasContent(source.content) : null;
    if (source && parsed?.ok) {
      out.push(`\`\`\`${CANVAS_FENCE} ${encodeURIComponent(noteTitleFromPath(source.path))}`, JSON.stringify(parsed.canvas), '```');
    } else {
      out.push(line);
    }
  }
  return out.join('\n');
}

/** A canvas drawn as a picture, in the app's theme or, for print, the light one. */
export function CanvasFigure({ json, title, print = false }: { json: string; title: string; print?: boolean }) {
  const copy = useDict().canvas;
  const { resolved } = useTheme();
  const ids = `${useId().replace(/[^a-zA-Z0-9_-]/g, '')}c`;
  const svg = useMemo(() => {
    const parsed = parseCanvasContent(json);
    return parsed.ok ? canvasSvg(parsed.canvas, print ? printTheme() : readCanvasTheme(), `canvas${ids}`) : null;
    // The theme is read from the page: draw again when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, json, print, resolved]);
  if (svg === null) {
    return (
      <p className="markdown-preview__embed markdown-preview__embed--missing" role="note">
        {copy.brokenTitle}
      </p>
    );
  }
  return (
    <div
      className="markdown-preview__visual markdown-preview__visual--canvas"
      role="img"
      aria-label={copy.figureLabel.replace('{{name}}', title)}
      // Built by canvasSvg, which escapes every text of the file.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

type EmbedState = { status: 'loading' } | { status: 'missing' } | { status: 'ready'; source: CanvasSource };

/** `![[Board.canvas]]` in the preview: the canvas as a picture, headed by a button that opens it. */
export function CanvasEmbed({
  target,
  load,
  revision,
  openNote,
  labels,
}: {
  target: string;
  load: CanvasLoader;
  revision: number;
  openNote: (path: string) => void;
  labels: { from: string; missing: string; loading: string };
}) {
  const indexReady = useContext(IndexReady);
  const [state, setState] = useState<EmbedState>({ status: 'loading' });
  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    void load(target)
      .then((source) => {
        if (!cancelled) setState(source ? { status: 'ready', source } : { status: 'missing' });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'missing' });
      });
    return () => {
      cancelled = true;
    };
    // `load` changes with every render of the note; the target and the vault revision make it load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, revision]);

  if (state.status !== 'ready') {
    // Not found in an index still being built: it is read again when the index is complete.
    const status = indexReady ? state.status : 'loading';
    return (
      <div className={`markdown-preview__embed markdown-preview__embed--${status}`} role="note">
        {status === 'loading' ? labels.loading : labels.missing}
      </div>
    );
  }
  const { source } = state;
  const name = noteTitleFromPath(source.path);
  const title = labels.from.replace('{{title}}', name);
  return (
    <section className="markdown-preview__embed markdown-preview__embed--canvas" aria-label={title} data-embed-path={source.path}>
      <header className="markdown-preview__embed-head">
        <button type="button" className="markdown-preview__embed-source" onClick={() => openNote(source.path)}>
          <Icon name="easel2" size={13} />
          <span>{title}</span>
        </button>
      </header>
      <CanvasFigure json={source.content} title={name} />
    </section>
  );
}
