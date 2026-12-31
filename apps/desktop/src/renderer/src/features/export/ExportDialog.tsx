import { useEffect, useRef, useState } from 'react';
import { Button, DOCUMENT_PAGES, Dialog, Icon, SegmentedControl, contentPalette, type SegmentedOption } from '@doku/ui';
import { parseGlibcTooOld, type ContentColors, type DokuTypography, type PdfExportResult, type PdfExportRequest } from '@doku/application';
import { useI18n } from '../../i18n/I18nProvider.js';
import { ipcErrorMessage } from '../../ipcError.js';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import { captureVisualAssets, hasVisualBlocks, waitForVisualBlocks } from './captureVisualAssets.js';

interface ExportDialogProps {
  open: boolean;
  documentTitle?: string;
  documentContent: string;
  documentPath?: string;
  /** The preview draws note links (a vault note): the PDF prints them the same way. */
  noteLinks: boolean;
  /** Several notes printed as one book. */
  book?: PdfExportRequest['book'];
  typography: DokuTypography;
  /** Colours picked for the content: the web/print PDF wears them too. */
  contentColors?: ContentColors;
  onClose: () => void;
}

type ExportState =
  | { status: 'idle'; error: null; result: null }
  | { status: 'capturing'; error: null; result: null }
  | { status: 'exporting'; error: null; result: null }
  | { status: 'error'; error: string; result: null }
  | { status: 'success'; error: null; result: PdfExportResult };

const INITIAL_STATE: ExportState = {
  status: 'idle',
  error: null,
  result: null,
};

export function ExportDialog({
  open,
  documentTitle,
  documentContent,
  documentPath,
  noteLinks,
  book,
  typography,
  contentColors,
  onClose,
}: ExportDialogProps) {
  const { dict, language } = useI18n();
  const [state, setState] = useState<ExportState>(INITIAL_STATE);
  const [engine, setEngine] = useState<PdfExportRequest['engine']>('lualatex');
  const offscreenPreviewRef = useRef<HTMLDivElement | null>(null);
  const suggestedOutputPath = buildSuggestedOutputPath(documentTitle, documentPath);
  const documentHasVisualBlocks = hasVisualBlocks(documentContent);
  const profileOptions: SegmentedOption<PdfExportRequest['engine']>[] = [
    { value: 'lualatex', label: dict.exportDialog.profiles.lualatex.label },
    { value: 'weasy', label: dict.exportDialog.profiles.weasy.label },
  ];
  const selectedProfile = dict.exportDialog.profiles[engine];

  useEffect(() => {
    if (open) {
      setState(INITIAL_STATE);
      setEngine('lualatex');
    }
  }, [open]);

  const handleExport = async () => {
    let visualAssets: PdfExportRequest['visualAssets'];
    if (documentHasVisualBlocks && offscreenPreviewRef.current) {
      // Diagrams are rendered by the app itself (off-screen) and captured, so
      // the PDF carries the same picture the preview shows.
      setState({ status: 'capturing', error: null, result: null });
      await waitForVisualBlocks(offscreenPreviewRef.current);
      visualAssets = await captureVisualAssets(offscreenPreviewRef.current);
    }
    setState({ status: 'exporting', error: null, result: null });

    try {
      const result = await window.doku.exports.exportPdf({
        engine,
        // Empty when the document has no title of its own.
        title: documentTitle || undefined,
        content: documentContent,
        sourcePath: documentPath,
        typography,
        visualAssets,
        language,
        noteLinks,
        ...(engine === 'weasy' && contentColors ? { palette: contentPalette(contentColors, DOCUMENT_PAGES.light) } : {}),
        ...(book ? { book } : {}),
      });
      setState({ status: 'success', error: null, result });
    } catch (error: unknown) {
      const message = ipcErrorMessage(error, dict.exportDialog.errorGeneric);
      if (message === 'Export operation canceled.') {
        setState(INITIAL_STATE);
        return;
      }
      const glibc = parseGlibcTooOld(message);
      const shown = glibc
        ? dict.exportDialog.errorGlibc.replace('{{required}}', glibc.required).replace('{{system}}', glibc.system)
        : message;
      setState({ status: 'error', error: shown, result: null });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={dict.exportDialog.title}
      subtitle={dict.exportDialog.subtitle}
      className="doku-dialog--wide"
      footer={
        <div className="export-dialog__actions">
          <Button variant="secondary" onClick={onClose}>
            {dict.exportDialog.close}
          </Button>
          <Button
            variant="primary"
            onClick={() => void handleExport()}
            disabled={state.status === 'exporting' || state.status === 'capturing'}
          >
            {state.status === 'capturing'
              ? dict.exportDialog.capturing
              : state.status === 'exporting'
                ? dict.exportDialog.exporting
                : dict.exportDialog.confirm}
          </Button>
        </div>
      }
    >
      <div className="export-dialog">
        <div className="export-dialog__card">
          <span className="export-dialog__eyebrow">{dict.exportDialog.profileLabel}</span>
          <SegmentedControl
            value={engine}
            options={profileOptions}
            onChange={setEngine}
            ariaLabel={dict.exportDialog.profileLabel}
            fullWidth
            idPrefix="export-pdf-profile"
          />
          <h3 className="export-dialog__title">{selectedProfile.title}</h3>
          <p className="export-dialog__body">{selectedProfile.description}</p>
          <ul className="export-dialog__guarantees">
            <li>
              <Icon name="file-earmark-pdf" size={14} />
              <span>{dict.exportDialog.a4Note}</span>
            </li>
            {documentHasVisualBlocks ? (
              <li>
                <Icon name="diagram-3" size={14} />
                <span>{dict.exportDialog.visualNote}</span>
              </li>
            ) : null}
          </ul>
        </div>

        <dl className="export-dialog__meta">
          <div>
            <dt>{dict.exportDialog.documentLabel}</dt>
            <dd>{documentTitle || documentPath || 'document'}</dd>
          </div>
          <div>
            <dt>{dict.exportDialog.outputLabel}</dt>
            <dd>
              <code>{suggestedOutputPath}</code>
            </dd>
          </div>
        </dl>

        {(state.status === 'exporting' || state.status === 'capturing') && (
          <div className="export-dialog__result" role="status" aria-live="polite">
            <strong>
              {state.status === 'capturing' ? dict.exportDialog.capturing : dict.exportDialog.exporting}
            </strong>
            <p>{dict.exportDialog.outputHint}</p>
          </div>
        )}

        {open && documentHasVisualBlocks ? (
          <div
            ref={offscreenPreviewRef}
            className="export-dialog__offscreen-preview"
            aria-hidden="true"
            data-testid="export-offscreen-preview"
          >
            <div className="markdown-preview-page-frame">
              <MarkdownPreview
                content={documentContent}
                sourcePath={documentPath}
                emptyLabel=""
                visualLabels={dict.workspace.visualBlocks}
              />
            </div>
          </div>
        ) : null}

        {state.status === 'success' && state.result && (
          <div className="export-dialog__result export-dialog__result--success" role="status">
            <strong>{dict.exportDialog.successTitle}</strong>
            <p>{dict.exportDialog.successBody}</p>
            <code>{state.result.outputPath}</code>
            <p className="export-dialog__meta-note">
              {dict.exportDialog.resultEngineLabel}: {dict.exportDialog.profiles[state.result.engine].label}
            </p>
            <p className="export-dialog__meta-note">
              {formatFileSize(state.result.fileSizeBytes)} · {formatTimestamp(state.result.exportedAt, language)}
            </p>
          </div>
        )}

        {state.status === 'error' && state.error && (
          <div className="export-dialog__result export-dialog__result--error" role="alert">
            <strong>{dict.exportDialog.errorTitle}</strong>
            <p>{state.error}</p>
          </div>
        )}
      </div>
    </Dialog>
  );
}

function buildSuggestedOutputPath(documentTitle?: string, documentPath?: string): string {
  if (documentPath) {
    return documentPath.replace(/\.[^.]+$/, '.pdf');
  }

  return `${sanitizeFileName(documentTitle || 'document')}.pdf`;
}

function sanitizeFileName(value: string): string {
  return value
    .trim()
    .replace(/[<>:"/\\|?*]+/g, '-')
    .replace(/\s+/g, '-')
    .toLowerCase();
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTimestamp(value: string, language: string): string {
  return new Date(value).toLocaleString(language);
}
