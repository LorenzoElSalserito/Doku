/**
 * Owns: a note read beside the open one, in the Inspector (PRD V2.5.2): the
 *   whole note, or the section or block the link points to. Follows the file
 *   when it changes.
 * Does not: edit it. "Open in a tab" does.
 */
import { useContext, useEffect, useMemo, useState } from 'react';
import type { Transclusion } from '@doku/application';
import { Button, RailHeader } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import type { PreviewBlocks } from '../outline/PreviewEmbed.js';
import { createTransclusionResolver } from '../outline/transclusions.js';
import { IndexReady } from '../vault/indexReady.js';
import { MarkdownPreview, type PreviewProperties } from '../workspace/MarkdownPreview.js';
import { usePreviewLinks } from './usePreviewLinks.js';
import { vaultTitle } from './vaultPaths.js';

export interface BesideTarget {
  path: string;
  heading: string | null;
  blockId: string | null;
}

interface NoteBesideProps {
  target: BesideTarget;
  vaultRoot: string | null;
  openNote: (path: string) => void;
  openBeside: (target: BesideTarget) => void;
  openPdf?: (path: string, fragment: string | null) => boolean;
  createNote: (name: string) => Promise<void>;
  notify: (message: string | null) => void;
  onClose: () => void;
  properties?: PreviewProperties;
  blocks?: PreviewBlocks;
}

export function NoteBeside({ target, onClose, properties, blocks, ...actions }: NoteBesideProps) {
  const dict = useDict();
  const copy = dict.links.beside;
  const indexReady = useContext(IndexReady);
  /** Undefined while it is read, null when it is not there. */
  const [note, setNote] = useState<Transclusion | null | undefined>(undefined);

  useEffect(() => {
    let request = 0;
    const read = () => {
      const id = ++request;
      const answer = (next: Transclusion | null) => {
        if (id === request) setNote(next);
      };
      window.doku.index.transclude(target).then(answer, () => answer(null));
    };
    setNote(undefined);
    read();
    const stop = window.doku.vault.onChange(read);
    return () => {
      request = -1;
      stop();
    };
  }, [target]);

  // A new resolver (empty cache) for every vault change, like the open note's.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useMemo(() => createTransclusionResolver(target.path), [target.path, blocks?.revision]);
  const content = note?.markdown ?? '';
  const { links, editorLinks } = usePreviewLinks({ ...actions, notePath: target.path, content });
  const name = note?.title ?? vaultTitle(target.path);
  const title = target.heading ? `${name} › ${target.heading}` : name;

  return (
    <div className="note-beside" aria-busy={note === undefined || undefined}>
      <div aria-live="polite">
        <RailHeader icon="journals" title={title} titleHint={target.path} />
      </div>
      <div className="note-beside__actions">
        <Button variant="secondary" size="sm" onClick={() => actions.openNote(target.path)}>
          {copy.open}
        </Button>
        <Button variant="ghost" size="sm" onClick={onClose}>
          {copy.close}
        </Button>
      </div>
      {note === null ? (
        <p className="workspace__panel-meta">{indexReady ? copy.missing : dict.palette.indexing}</p>
      ) : (
        <div className="note-beside__body markdown-preview__embed-body">
          <MarkdownPreview
            content={content}
            emptyLabel=""
            links={links}
            properties={properties}
            blocks={
              blocks && {
                ...blocks,
                load,
                trail: [`${target.path}#`],
                blockText: (id) => editorLinks?.blockText(id),
              }
            }
          />
        </div>
      )}
    </div>
  );
}
