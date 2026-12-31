import { useEffect, useId, useRef, useState } from 'react';
import type { MarkdownLinkStyle } from '@doku/domain';
import type { PdfExportVisualAsset, VaultExportBridge } from '@doku/application';
import { MARKDOWN_LINK_STYLES, type SitePageSourceInput, type VaultExportError } from '@doku/schemas';
import { Button, Dialog, Icon, Input, ProgressBar, type BootstrapIconName } from '@doku/ui';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import { captureVisualAssets, waitForVisualBlocks } from '../export/captureVisualAssets.js';
import { countsText } from '../../i18n/countText.js';
import { fill } from '../scripts/fill.js';

type Format = 'site' | 'markdown';
type Failure = VaultExportError | 'empty' | { read: string };

const FORMATS: { format: Format; icon: BootstrapIconName }[] = [
  { format: 'site', icon: 'globe2' },
  { format: 'markdown', icon: 'markdown' },
];

/** Draws a note off-screen and returns its diagrams, charts and canvases as pictures. */
export type CaptureVisuals = (content: string, path: string) => Promise<PdfExportVisualAsset[]>;

export interface VaultExportDialogProps {
  open: boolean;
  onClose: () => void;
  bridge: VaultExportBridge;
  defaultTitle: string;
  /** The theme tokens of the app, for the website's colours. */
  theme: string;
  /** Every note as the website shows it; a note that cannot be read stops the export with its title. */
  collectPages: (capture: CaptureVisuals, onProgress: (done: number, total: number) => void) => Promise<SitePageSourceInput[] | { read: string }>;
}

/** The outcome shows where the dialog is scrolled, even in a short window. */
const reveal = (node: HTMLElement | null) => node?.scrollIntoView?.({ block: 'nearest' });

type Phase = { step: 'idle' } | { step: 'preparing' | 'writing'; done: number; total: number } | { step: 'done'; pages: number; files: number };

/**
 * Export of the whole vault (PRD V2.18): a website that opens offline, or the
 * Markdown files with one style of links. Writes only into a new or empty
 * folder outside the vault.
 */
export function VaultExportDialog({ open, onClose, bridge, defaultTitle, theme, collectPages }: VaultExportDialogProps) {
  const dict = useDict();
  const copy = dict.vaultExport;
  const { language } = useI18n();
  const number = new Intl.NumberFormat(language);
  const id = useId();
  const [format, setFormat] = useState<Format>('site');
  const [linkStyle, setLinkStyle] = useState<MarkdownLinkStyle>('wiki');
  const [title, setTitle] = useState(defaultTitle);
  const [destination, setDestination] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>({ step: 'idle' });
  const [failure, setFailure] = useState<Failure | null>(null);
  const [stage, setStage] = useState<{ content: string; path: string; key: number } | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const captured = useRef<((assets: PdfExportVisualAsset[]) => void) | null>(null);
  const stageCount = useRef(0);
  const working = phase.step === 'preparing' || phase.step === 'writing';
  const finished = phase.step === 'done';

  useEffect(() => {
    if (!open) return;
    setFormat('site');
    setLinkStyle('wiki');
    setTitle(defaultTitle);
    setDestination(null);
    setPhase({ step: 'idle' });
    setFailure(null);
  }, [open, defaultTitle]);

  useEffect(
    () => (open ? bridge.onProgress(({ done, total }) => setPhase((current) => (current.step === 'writing' ? { step: 'writing', done, total } : current))) : undefined),
    [open, bridge],
  );

  // Once the staged note is on screen, wait for its pictures and hand them back.
  useEffect(() => {
    if (!stage) return;
    let live = true;
    void (async () => {
      const container = stageRef.current;
      let assets: PdfExportVisualAsset[] = [];
      if (container) {
        await waitForVisualBlocks(container);
        assets = await captureVisualAssets(container);
      }
      if (live) captured.current?.(assets);
    })();
    return () => {
      live = false;
    };
  }, [stage]);

  const capture: CaptureVisuals = (content, path) =>
    new Promise((resolve) => {
      captured.current = resolve;
      stageCount.current += 1;
      setStage({ content, path, key: stageCount.current });
    });

  const chooseFolder = async () => {
    const picked = await bridge.pickFolder();
    if (picked) {
      setDestination(picked);
      setFailure(null);
    }
  };

  const run = async () => {
    if (!destination) return;
    setFailure(null);
    if (format === 'markdown') {
      setPhase({ step: 'writing', done: 0, total: 0 });
      const result = await bridge.markdown({ destination, linkStyle }).catch(() => ({ ok: false as const, error: 'write-failed' as const }));
      if (!result.ok) {
        setPhase({ step: 'idle' });
        return setFailure(result.error);
      }
      return setPhase({ step: 'done', pages: result.pages, files: result.files });
    }
    setPhase({ step: 'preparing', done: 0, total: 0 });
    const pages = await collectPages(capture, (done, total) => setPhase({ step: 'preparing', done, total }))
      .catch((): Failure => 'write-failed')
      .finally(() => setStage(null));
    if (!Array.isArray(pages)) {
      setPhase({ step: 'idle' });
      return setFailure(pages);
    }
    if (pages.length === 0) {
      setPhase({ step: 'idle' });
      return setFailure('empty');
    }
    setPhase({ step: 'writing', done: 0, total: 0 });
    const result = await bridge
      .site({
        destination,
        title: title.trim(),
        language,
        theme,
        labels: copy.site,
        pages,
      })
      .catch(() => ({ ok: false as const, error: 'write-failed' as const }));
    if (!result.ok) {
      setPhase({ step: 'idle' });
      return setFailure(result.error);
    }
    setPhase({ step: 'done', pages: result.pages, files: result.files });
  };

  const failureText =
    failure === null ? null : typeof failure === 'object' ? fill(copy.errors.read, { title: failure.read }) : copy.errors[failure];

  const footer = finished ? (
    <>
      <Button variant="ghost" onClick={onClose}>
        {copy.close}
      </Button>
      <Button variant="primary" onClick={() => void bridge.reveal()}>
        <Icon name="folder2-open" size={16} />
        {copy.showFolder}
      </Button>
    </>
  ) : (
    <>
      <Button variant="ghost" onClick={onClose} disabled={working}>
        {copy.cancel}
      </Button>
      <Button variant="primary" onClick={() => void run()} loading={working} disabled={!destination || (format === 'site' && !title.trim())}>
        {copy.export}
      </Button>
    </>
  );

  return (
    <Dialog open={open} onClose={working ? () => {} : onClose} title={copy.title} subtitle={copy.subtitle} className="import-dialog vault-export-dialog" footer={footer}>
      <div className="import-dialog__step">
        <h3 className="import-dialog__heading" id={`${id}-format`}>
          {copy.formatHeading}
        </h3>
        <div className="import-dialog__kinds" role="radiogroup" aria-labelledby={`${id}-format`}>
          {FORMATS.map((option) => (
            <label key={option.format} className={`import-dialog__kind${format === option.format ? ' import-dialog__kind--selected' : ''}`}>
              <input
                type="radio"
                name={`${id}-format`}
                value={option.format}
                checked={format === option.format}
                disabled={working || finished}
                onChange={() => {
                  setFormat(option.format);
                  setFailure(null);
                }}
              />
              <Icon name={option.icon} size={18} />
              <span className="import-dialog__kind-text">
                <span className="import-dialog__kind-name">{copy.formats[option.format].name}</span>
                <span className="import-dialog__kind-hint">{copy.formats[option.format].hint}</span>
              </span>
            </label>
          ))}
        </div>

        {format === 'site' ? (
          <label className="vault-export-dialog__field">
            <span className="vault-export-dialog__label">{copy.siteTitleLabel}</span>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} disabled={working || finished} maxLength={200} />
          </label>
        ) : (
          <fieldset className="vault-export-dialog__styles" disabled={working || finished}>
            <legend className="vault-export-dialog__label">{copy.linksHeading}</legend>
            {MARKDOWN_LINK_STYLES.map((style) => (
              <label key={style} className="vault-export-dialog__style">
                <input type="radio" name={`${id}-links`} value={style} checked={linkStyle === style} onChange={() => setLinkStyle(style)} />
                <span>
                  <span className="vault-export-dialog__style-name">{copy.linkStyles[style].name}</span>
                  <code className="vault-export-dialog__style-hint">{copy.linkStyles[style].hint}</code>
                </span>
              </label>
            ))}
          </fieldset>
        )}

        <h3 className="import-dialog__heading">{copy.destinationHeading}</h3>
        <div className="import-dialog__pick">
          <Button variant="secondary" onClick={() => void chooseFolder()} disabled={working || finished}>
            {copy.chooseFolder}
          </Button>
          <span className="import-dialog__chosen" title={destination ?? undefined}>
            {destination ?? copy.noFolder}
          </span>
        </div>
        <p className="import-dialog__note">{copy.destinationHint}</p>

        {working ? (
          <ProgressBar
            value={phase.done}
            max={Math.max(phase.total, 1)}
            label={phase.step === 'preparing' ? copy.preparing : copy.writing}
            valueText={phase.total > 0 ? fill(copy.progress, { done: number.format(phase.done), total: number.format(phase.total) }) : undefined}
          />
        ) : null}
        {finished ? (
          <p className="import-dialog__done" role="status" ref={reveal}>
            <Icon name="check-circle" size={16} />
            {countsText(format === 'site' ? copy.doneSite : copy.doneMarkdown, { pages: phase.pages, files: phase.files }, language)}
          </p>
        ) : null}
        {failureText ? (
          <p className="import-dialog__error" role="alert" ref={reveal}>
            <Icon name="exclamation-triangle" size={16} />
            {failureText}
          </p>
        ) : null}
      </div>

      {stage ? (
        <div ref={stageRef} key={stage.key} className="export-dialog__offscreen-preview" aria-hidden="true">
          <div className="markdown-preview-page-frame">
            <MarkdownPreview content={stage.content} sourcePath={stage.path} emptyLabel="" visualLabels={dict.workspace.visualBlocks} />
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
