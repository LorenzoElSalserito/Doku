import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { LinkResolution } from '@doku/application';
import { blockRefText } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';
import { extractLinkTargets, isPictureEmbed, linkKey, type WrittenLink } from './linkSyntax.js';
import type { BlockReferences, LinkStatus, PreviewLinks } from './previewLinks.js';
import type { BesideTarget } from './NoteBeside.js';
import { invalidateLinkCompletion, type EditorLinkSource } from './monacoLinks.js';
import { vaultTitle } from './vaultPaths.js';
import { IndexReady } from '../vault/indexReady.js';
import { toFileUrl } from '../workspace/fileUrl.js';

export interface HoveredLink {
  link: WrittenLink;
  anchor: HTMLElement;
  /** Resolved note path, when the link resolves. */
  path: string | null;
}

interface PreviewLinksInput {
  /** Folder of the open vault on disk: embedded pictures are drawn from it. */
  vaultRoot?: string | null;
  /** Vault path of the open note; null turns everything off. */
  notePath: string | null;
  content: string;
  openNote: (path: string) => void;
  createNote: (name: string) => Promise<void>;
  notify: (message: string | null) => void;
  /** Opens a resolved link to a PDF at its page (`#page=3&hl=id`); false when PDFs do not open. */
  openPdf?: (path: string, fragment: string | null) => boolean;
  /** Shows a linked note beside the open one (Shift with the click). */
  openBeside?: (target: BesideTarget) => void;
  blockReferences?: BlockReferences;
  /** For the component that provides `IndexReady` itself; the others read it from there. */
  indexReady?: boolean;
}

const RESOLVE_DELAY_MS = 250;

/**
 * Owns: where every link of the open note goes (asked to the index after a
 * short pause in typing, and again when the vault changes or its index is
 * complete), what a click on
 * a link does, and which link is hovered (PLAN K2.3).
 */
export function usePreviewLinks({
  vaultRoot,
  notePath,
  content,
  openNote,
  createNote,
  notify,
  openPdf,
  openBeside,
  blockReferences,
  indexReady,
}: PreviewLinksInput): {
  links: PreviewLinks | undefined;
  editorLinks: EditorLinkSource | null;
  hovered: HoveredLink | null;
  resolutions: ReadonlyMap<string, LinkResolution>;
} {
  const dict = useDict();
  const copy = dict.links;
  const [resolutions, setResolutions] = useState<ReadonlyMap<string, LinkResolution>>(new Map());
  const [hovered, setHovered] = useState<HoveredLink | null>(null);
  const [vaultRevision, setVaultRevision] = useState(0);
  const [blockTexts, setBlockTexts] = useState<ReadonlyMap<string, string>>(new Map());
  const request = useRef(0);
  const around = useContext(IndexReady);
  const ready = indexReady ?? around;

  useEffect(() => {
    if (!notePath) return undefined;
    return window.doku.vault.onChange(() => {
      invalidateLinkCompletion();
      setBlockTexts(new Map());
      setVaultRevision((value) => value + 1);
    });
  }, [notePath]);

  useEffect(() => {
    if (!notePath) {
      setResolutions(new Map());
      return undefined;
    }
    const id = ++request.current;
    const timer = window.setTimeout(() => {
      const targets = extractLinkTargets(content).slice(0, 2000);
      if (targets.length === 0) {
        setResolutions(new Map());
        return;
      }
      void window.doku.index
        .resolveLinks({ from: notePath, links: targets })
        .then((answers) => {
          if (id !== request.current) return;
          const map = new Map<string, LinkResolution>();
          targets.forEach((target, index) => {
            const answer = answers[index]!;
            // Not in the index yet is not missing: the link stays pending until the index is complete.
            if (ready || answer.status !== 'missing') map.set(linkKey(target.kind, target.target), answer);
          });
          setResolutions(map);
        })
        .catch(() => undefined);
    }, RESOLVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [content, notePath, ready, vaultRevision]);

  // The completion of `[[` keeps a list for a while: the one of an incomplete index is no longer good.
  useEffect(() => {
    if (ready) invalidateLinkCompletion();
  }, [ready]);

  // Text of each resolved `((id))`, shown after the reference in the editor.
  useEffect(() => {
    const missing = [...resolutions.entries()].filter(
      ([key, resolution]) =>
        key.startsWith('blockRef:') && resolution.status === 'resolved' && !blockTexts.has(key.slice(9)),
    );
    if (missing.length === 0) return;
    let cancelled = false;
    void Promise.all(
      missing.map(([key, resolution]) =>
        window.doku.index
          .excerpt({ path: (resolution as { path: string }).path, blockId: key.slice(9) })
          .then((excerpt) => [key.slice(9), blockRefText(excerpt.text).replace(/\s+/g, ' ')] as const)
          .catch(() => [key.slice(9), ''] as const),
      ),
    ).then((entries) => {
      if (cancelled) return;
      setBlockTexts((current) => new Map([...current, ...entries]));
    });
    return () => {
      cancelled = true;
    };
  }, [blockTexts, resolutions]);

  const resolutionOf = useCallback(
    (link: Pick<WrittenLink, 'kind' | 'target'>) => resolutions.get(linkKey(link.kind, link.target)),
    [resolutions],
  );

  const follow = useCallback(
    (link: WrittenLink, resolution: LinkResolution, options?: { newPane: boolean }) => {
      if (resolution.status === 'resolved') {
        if (/\.pdf$/i.test(resolution.path) && openPdf?.(resolution.path, link.heading)) return;
        if (options?.newPane && openBeside && isMarkdownNote(resolution.path)) {
          openBeside({ path: resolution.path, heading: link.heading, blockId: link.blockId });
        } else openNote(resolution.path);
      } else if (resolution.status === 'ambiguous') {
        notify(copy.ambiguous.replace('{{list}}', resolution.candidates.map(vaultTitleWithFolder).join(', ')));
      } else if (!ready) {
        notify(dict.palette.indexing);
      } else if (/\.pdf$/i.test(link.target)) {
        // A missing PDF is not a note to create.
        notify(dict.pdf.missing.replace('{{name}}', link.target));
      } else if (isPictureEmbed(link.kind, link.target)) {
        // Nor is a missing picture.
        notify(copy.missingPicture.replace('{{name}}', link.target));
      } else if (link.kind !== 'blockRef' && !link.target.startsWith('..')) {
        void createNote(link.target);
      }
    },
    [copy.ambiguous, copy.missingPicture, createNote, dict.palette.indexing, dict.pdf.missing, notify, openBeside, openNote, openPdf, ready],
  );

  const activate = useCallback(
    (link: WrittenLink, options?: { newPane: boolean }) => {
      const known = resolutionOf(link);
      if (known) follow(link, known, options);
      else if (notePath) {
        // A click before the pause in typing is over: the index answers for this link alone.
        void window.doku.index
          .resolveLinks({ from: notePath, links: [{ kind: link.kind, target: link.target }] })
          .then(([answer]) => answer && follow(link, answer, options))
          .catch(() => undefined);
      }
    },
    [follow, notePath, resolutionOf],
  );

  const hover = useCallback(
    (link: WrittenLink | null, anchor: HTMLElement | null) => {
      if (!link || !anchor) {
        setHovered(null);
        return;
      }
      const resolution = resolutionOf(link);
      setHovered({ link, anchor, path: resolution?.status === 'resolved' ? resolution.path : null });
    },
    [resolutionOf],
  );

  const links = useMemo<PreviewLinks | undefined>(
    () =>
      notePath
        ? {
            statusOf: (link): LinkStatus => resolutionOf(link)?.status ?? 'pending',
            activate,
            hover,
            labels: { missing: copy.missingNote, pdfPage: dict.pdf.pageAria },
            ...(blockReferences ? { blockReferences } : {}),
            ...(vaultRoot
              ? {
                  picture: (link: Pick<WrittenLink, 'kind' | 'target'>) => {
                    const resolution = resolutionOf(link);
                    if (!resolution) return undefined;
                    return resolution.status === 'resolved'
                      ? toFileUrl(`${vaultRoot.replace(/[\\/]+$/, '')}/${resolution.path}`)
                      : null;
                  },
                }
              : {}),
          }
        : undefined,
    [activate, blockReferences, copy.missingNote, dict.pdf.pageAria, hover, notePath, resolutionOf, vaultRoot],
  );

  const editorLinks = useMemo<EditorLinkSource | null>(
    () =>
      notePath
        ? {
            notePath,
            statusOf: (link): LinkStatus => resolutionOf(link)?.status ?? 'pending',
            activate,
            blockText: (id) => blockTexts.get(id) || undefined,
            labels: {
              aliasOf: copy.aliasOf,
              block: copy.blockRef,
              followHint: copy.followHint,
              missing: copy.missingNote,
            },
          }
        : null,
    [activate, blockTexts, copy, notePath, resolutionOf],
  );

  return { links, editorLinks, hovered: notePath ? hovered : null, resolutions };
}

/** A canvas is resolved too, but only a note can be read beside another. */
const isMarkdownNote = (path: string) => /\.(md|markdown|mdown)$/i.test(path);

function vaultTitleWithFolder(path: string): string {
  const slash = path.lastIndexOf('/');
  return slash < 0 ? vaultTitle(path) : `${path.slice(0, slash)}/${vaultTitle(path)}`;
}
