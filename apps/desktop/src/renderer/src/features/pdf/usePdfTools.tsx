import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { annotationsNotePath, isPdfPath, parsePdfFragment, type PdfHighlight } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';
import { trackWrite } from '../../leaving.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { useLinkRewrites } from '../links/useLinkRewrites.js';
import { useVaultRevision } from '../vault/useVault.js';
import { PdfViewer, type PdfTarget } from './PdfViewer.js';
import { PdfNoteUnsavedError } from './pdfNotes.js';
import { openPdfSource, type PdfSource } from './pdfSource.js';

interface PdfToolsInput {
  /** Vault folder on disk; null without an open vault. */
  root: string | null;
  openNote: (path: string) => void;
  notify: (message: string | null) => void;
  /** Called before the viewer opens (other views over the editor close). */
  onShowView: () => void;
  /** Opens the bytes of a PDF (tests give their own). */
  openSource?: (data: Uint8Array) => Promise<PdfSource>;
}

export interface PdfTools {
  /** True when the vault's PDFs open in the viewer. */
  enabled: boolean;
  /** The viewer, drawn over the editor. */
  overlay: ReactNode;
  /** Opens a PDF of the vault, at the page and highlight of a link fragment (`page=3&hl=id`). */
  open: (path: string, fragment?: string | null) => void;
  closeView: () => void;
}

/** The PDF viewer (PRD V2.15), behind the `pdf` flag and an open vault. */
export function usePdfTools(input: PdfToolsInput): PdfTools {
  const flag = useFeatureFlag('pdf');
  const enabled = flag && input.root !== null;
  const [shown, setShown] = useState<{ path: string; target: PdfTarget | null; key: number } | null>(null);
  const revision = useVaultRevision(enabled);
  const copy = useDict().pdf;
  const rewrites = useLinkRewrites(enabled ? input.root : null);
  const live = useRef({ copy, rewrites });
  live.current = { copy, rewrites };
  const inputRef = useRef(input);
  inputRef.current = input;

  useEffect(() => {
    if (!enabled) setShown(null);
  }, [enabled]);

  const closeView = useCallback(() => setShown(null), []);
  const open = useCallback((path: string, fragment?: string | null) => {
    if (!isPdfPath(path)) return;
    inputRef.current.onShowView();
    const target = fragment ? parsePdfFragment(fragment) : null;
    setShown((current) => ({ path, target, key: (current?.key ?? 0) + 1 }));
  }, []);

  const path = shown?.path ?? null;
  const load = useCallback(async () => {
    if (!path) throw new Error('no-pdf');
    const data = await window.doku.vault.readPdf(path);
    return (inputRef.current.openSource ?? openPdfSource)(data);
  }, [path]);
  /**
   * Changes the annotations note on disk: refused while a tab has unsaved changes to it (they would
   * overwrite each other); an open tab of it shows the new text afterwards.
   */
  const highlights = useMemo(() => {
    if (!path) return null;
    const note = annotationsNotePath(path);
    const change = async <T,>(write: () => Promise<T>): Promise<T> => {
      const { copy: text, rewrites: tabs } = live.current;
      const unsaved = tabs.unsavedAmong([note]);
      if (unsaved.length > 0) throw new PdfNoteUnsavedError(text.noteUnsaved.replace('{{title}}', unsaved[0]!));
      const result = await trackWrite(write());
      await tabs.reload([note]);
      return result;
    };
    return {
      list: () => window.doku.vault.pdfHighlights(path),
      add: (highlight: Omit<PdfHighlight, 'id'>, areaLabel: string) =>
        change(() => window.doku.vault.addPdfHighlight({ pdf: path, highlight, areaLabel })),
      remove: (id: string) => change(() => window.doku.vault.removePdfHighlight({ pdf: path, id })),
    };
  }, [path]);

  if (!enabled) return { enabled, overlay: undefined, open, closeView };
  return {
    enabled,
    open,
    closeView,
    overlay:
      shown && highlights ? (
        <PdfViewer
          key={`${shown.path}:${shown.key}`}
          path={shown.path}
          open={load}
          target={shown.target}
          highlights={highlights}
          revision={revision}
          openNote={(note) => {
            setShown(null);
            input.openNote(note);
          }}
          notify={input.notify}
          onClose={closeView}
        />
      ) : undefined,
  };
}
