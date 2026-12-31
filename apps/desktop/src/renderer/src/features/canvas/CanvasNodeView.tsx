import { memo, useContext, useEffect, useState, type CSSProperties } from 'react';
import { Icon } from '@doku/ui';
import { noteTitleFromPath, type CanvasNode } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';
import { MarkdownPreview, resolveAssetUrl } from '../workspace/MarkdownPreview.js';
import type { PreviewLinks } from '../links/previewLinks.js';
import { IndexReady } from '../vault/indexReady.js';
import { insideVault, isImagePath, linkHost } from './canvasInteractions.js';

export interface CanvasNodeContext {
  /** Host path of the canvas: relative links in its text resolve from there. */
  canvasPath: string;
  vaultRoot: string | null;
  links?: PreviewLinks;
  /** Grows with each change of the vault: shown notes are read again. */
  revision: number;
  openNote: (path: string) => void;
}

/** What a node shows inside its frame (the frame, handles and editing belong to the editor). */
export const CanvasNodeBody = memo(function CanvasNodeBody({
  node,
  context,
}: {
  node: Exclude<CanvasNode, { type: 'group' }>;
  context: CanvasNodeContext;
}) {
  const copy = useDict().canvas;
  switch (node.type) {
    case 'text':
      return (
        <div className="canvas-node__scroll">
          {node.text.trim() ? (
            <MarkdownPreview content={node.text} sourcePath={context.canvasPath} links={context.links} emptyLabel="" />
          ) : (
            <p className="canvas-node__placeholder">{copy.emptyCard}</p>
          )}
        </div>
      );
    case 'link':
      return <LinkBody url={node.url} />;
    case 'file':
      return isImagePath(node.file) ? (
        <ImageBody path={node.file} root={context.vaultRoot} />
      ) : (
        <NoteBody path={node.file} subpath={node.subpath} context={context} />
      );
  }
});

function LinkBody({ url }: { url: string }) {
  const copy = useDict().canvas;
  return (
    <div className="canvas-node__link">
      <span className="canvas-node__heading">
        <Icon name="link-45deg" size={14} />
        <span className="canvas-node__title">{linkHost(url)}</span>
      </span>
      <span className="canvas-node__url">{url}</span>
      <button
        type="button"
        className="doku-button doku-button--secondary doku-button--sm canvas-node__action"
        onClick={() => window.doku.system.openExternal(url).catch(() => undefined)}
      >
        <Icon name="box-arrow-up-right" size={12} />
        {copy.openLink}
      </button>
    </div>
  );
}

function ImageBody({ path, root }: { path: string; root: string | null }) {
  const copy = useDict().canvas;
  const [failed, setFailed] = useState(false);
  const url = root && insideVault(path) ? resolveAssetUrl(path, `${root}/.canvas-root`) : null;
  if (!url || failed) {
    return (
      <p className="canvas-node__missing">
        <Icon name="file-earmark-image" size={14} />
        {copy.missingFile.replace('{{name}}', path)}
      </p>
    );
  }
  return <img className="canvas-node__image" src={url} alt={path.split('/').pop() ?? path} draggable={false} onError={() => setFailed(true)} />;
}

type NoteState = { status: 'loading' } | { status: 'missing' } | { status: 'ready'; title: string; content: string };

function NoteBody({ path, subpath, context }: { path: string; subpath?: string; context: CanvasNodeContext }) {
  const copy = useDict().canvas;
  const indexReady = useContext(IndexReady);
  const [note, setNote] = useState<NoteState>({ status: 'loading' });
  const { revision } = context;
  useEffect(() => {
    let cancelled = false;
    const heading = subpath?.startsWith('#^') ? null : subpath?.slice(1) || null;
    const blockId = subpath?.startsWith('#^') ? subpath.slice(2) : null;
    const read =
      heading || blockId
        ? window.doku.index
            .transclude({ path, ...(heading ? { heading } : {}), ...(blockId ? { blockId } : {}) })
            .then((part) => (part ? { title: part.title, content: part.markdown } : null))
        : window.doku.vault.read(path).then((file) => ({ title: file.title, content: file.content }));
    read
      .then((found) => {
        if (!cancelled) setNote(found ? { status: 'ready', ...found } : { status: 'missing' });
      })
      .catch(() => {
        if (!cancelled) setNote({ status: 'missing' });
      });
    return () => {
      cancelled = true;
    };
  }, [path, subpath, revision]);

  const title = note.status === 'ready' ? note.title : noteTitleFromPath(path);
  return (
    <div className="canvas-node__note">
      <button
        type="button"
        className="canvas-node__heading canvas-node__heading--button"
        title={copy.openNote.replace('{{name}}', title)}
        onClick={() => context.openNote(path)}
      >
        <Icon name="file-earmark-text" size={14} />
        <span className="canvas-node__title">
          {title}
          {subpath ? <span className="canvas-node__subpath">{subpath}</span> : null}
        </span>
      </button>
      <div className="canvas-node__scroll">
        {note.status === 'missing' && indexReady ? (
          <p className="canvas-node__missing">{copy.missingFile.replace('{{name}}', path)}</p>
        ) : note.status === 'ready' ? (
          <MarkdownPreview
            content={note.content}
            sourcePath={context.vaultRoot ? `${context.vaultRoot}/${path}` : undefined}
            emptyLabel=""
          />
        ) : null}
      </div>
    </div>
  );
}

/** Inline style of a node's colour: the frame and tint read `--node-color`. */
export function colorStyle(color: string | null): CSSProperties | undefined {
  return color ? ({ '--node-color': color } as CSSProperties) : undefined;
}
