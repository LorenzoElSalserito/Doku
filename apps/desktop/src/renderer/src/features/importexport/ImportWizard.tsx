import { useEffect, useId, useState } from 'react';
import type { ImportErrorId, ImportIssueInfo, ImportKindId, ImportReportInfo } from '@doku/schemas';
import type { ImportsBridge } from '@doku/application';
import { Button, Dialog, Icon, ProgressBar, Stepper } from '@doku/ui';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import type { Dictionary } from '../../i18n/keys.js';
import { countsText } from '../../i18n/countText.js';
import { fill } from '../scripts/fill.js';

const KINDS: { kind: ImportKindId; icon: 'folder2-open' | 'list-nested' | 'file-earmark-ruled' }[] = [
  { kind: 'obsidian', icon: 'folder2-open' },
  { kind: 'logseq', icon: 'list-nested' },
  { kind: 'notion', icon: 'file-earmark-ruled' },
];

type Step = 'source' | 'report' | 'destination';
const STEPS: Step[] = ['source', 'report', 'destination'];

export interface ImportWizardProps {
  open: boolean;
  onClose: () => void;
  bridge: ImportsBridge;
  /** Opens the folder the import wrote, as the vault. */
  onOpenVault: (root: string) => void;
}

/** Issues of the report grouped by code, in the order the report lists them. */
function groups(issues: ImportIssueInfo[]): [ImportIssueInfo['code'], ImportIssueInfo[]][] {
  const out = new Map<ImportIssueInfo['code'], ImportIssueInfo[]>();
  for (const issue of issues) out.set(issue.code, [...(out.get(issue.code) ?? []), issue]);
  return [...out];
}

function IssueList({ title, issues, report, copy, format }: { title: string; issues: ImportIssueInfo[]; report: ImportReportInfo; copy: Dictionary['importer']; format: (value: number) => string }) {
  if (issues.length === 0) return null;
  return (
    <section className="import-dialog__issues" aria-label={title}>
      <h3 className="import-dialog__issues-title">{title}</h3>
      {groups(issues).map(([code, items]) => {
        const count = report.counts[code] ?? items.length;
        return (
          <details key={code} className="import-dialog__issue">
            <summary>{fill(copy.issues[code], { count: format(count) })}</summary>
            <ul className="import-dialog__issue-items">
              {items.map((item, index) => (
                <li key={`${item.path}-${index}`}>
                  <span className="import-dialog__path">{item.path}</span>
                  {item.detail ? <span className="import-dialog__detail">{fill(copy.issueDetail, { detail: item.detail })}</span> : null}
                </li>
              ))}
              {count > items.length ? <li className="import-dialog__more">{fill(copy.moreIssues, { count: format(count - items.length) })}</li> : null}
            </ul>
          </details>
        );
      })}
    </section>
  );
}

/**
 * Import from other apps (PRD V2.19): choose the app and its folder or archive, read the report
 * of what will be imported (nothing written yet), choose a new or empty folder, import, and open
 * it as the vault.
 */
export function ImportWizard({ open, onClose, bridge, onOpenVault }: ImportWizardProps) {
  const copy = useDict().importer;
  const { language } = useI18n();
  const number = new Intl.NumberFormat(language);
  const id = useId();
  const [step, setStep] = useState<Step>('source');
  const [kind, setKind] = useState<ImportKindId>('obsidian');
  const [source, setSource] = useState<string | null>(null);
  const [destination, setDestination] = useState<string | null>(null);
  const [report, setReport] = useState<ImportReportInfo | null>(null);
  const [finished, setFinished] = useState<ImportReportInfo | null>(null);
  const [error, setError] = useState<ImportErrorId | null>(null);
  const [working, setWorking] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  // A new wizard each time it opens.
  useEffect(() => {
    if (!open) return;
    setStep('source');
    setSource(null);
    setDestination(null);
    setReport(null);
    setFinished(null);
    setError(null);
    setProgress(null);
  }, [open]);

  useEffect(() => (open ? bridge.onProgress(setProgress) : undefined), [open, bridge]);

  const request = () => ({ kind, source: source!, labels: { bookmarks: copy.bookmarksTitle } });

  const chooseSource = async () => {
    const picked = await bridge.pickSource({ kind, archiveLabel: copy.archiveFilter });
    if (picked) {
      setSource(picked);
      setError(null);
    }
  };

  const readSource = async () => {
    setWorking(true);
    setError(null);
    const result = await bridge.preview(request()).catch(() => ({ ok: false as const, error: 'source-not-found' as const }));
    setWorking(false);
    if (!result.ok) return setError(result.error);
    setReport(result.report);
    setStep('report');
  };

  const chooseDestination = async () => {
    const picked = await bridge.pickDestination();
    if (picked) {
      setDestination(picked);
      setError(null);
    }
  };

  const runImport = async () => {
    setWorking(true);
    setError(null);
    setProgress(null);
    const result = await bridge.run({ ...request(), destination: destination! }).catch(() => ({ ok: false as const, error: 'write-failed' as const }));
    setWorking(false);
    if (!result.ok) return setError(result.error);
    setFinished(result.report);
  };

  const index = STEPS.indexOf(step);
  const kindCopy = copy.kinds[kind];
  const footer = finished ? (
    <>
      <Button variant="ghost" onClick={onClose}>
        {copy.close}
      </Button>
      <Button variant="primary" onClick={() => onOpenVault(destination!)}>
        {copy.openVault}
      </Button>
    </>
  ) : (
    <>
      {step === 'source' ? (
        <Button variant="ghost" onClick={onClose} disabled={working}>
          {copy.cancel}
        </Button>
      ) : (
        <Button variant="ghost" onClick={() => setStep(STEPS[index - 1]!)} disabled={working}>
          {copy.back}
        </Button>
      )}
      {step === 'source' ? (
        <Button variant="primary" onClick={() => void readSource()} disabled={!source || working}>
          {working ? copy.reading : copy.next}
        </Button>
      ) : step === 'report' ? (
        <Button variant="primary" onClick={() => setStep('destination')}>
          {copy.next}
        </Button>
      ) : (
        <Button variant="primary" onClick={() => void runImport()} disabled={!destination || working}>
          {copy.importAction}
        </Button>
      )}
    </>
  );

  return (
    <Dialog open={open} onClose={working ? () => {} : onClose} title={copy.title} subtitle={fill(copy.stepLabel, { step: String(index + 1), name: copy.steps[step] })} className="import-dialog" footer={footer}>
      <Stepper total={STEPS.length} current={index} ariaLabel={fill(copy.stepLabel, { step: String(index + 1), name: copy.steps[step] })} />

      {step === 'source' ? (
        <div className="import-dialog__step">
          <h3 className="import-dialog__heading" id={`${id}-kinds`}>
            {copy.sourceHeading}
          </h3>
          <div className="import-dialog__kinds" role="radiogroup" aria-labelledby={`${id}-kinds`}>
            {KINDS.map((option) => (
              <label key={option.kind} className={`import-dialog__kind${kind === option.kind ? ' import-dialog__kind--selected' : ''}`}>
                <input
                  type="radio"
                  name={`${id}-kind`}
                  value={option.kind}
                  checked={kind === option.kind}
                  disabled={working}
                  onChange={() => {
                    setKind(option.kind);
                    setSource(null);
                    setError(null);
                  }}
                />
                <Icon name={option.icon} size={18} />
                <span className="import-dialog__kind-text">
                  <span className="import-dialog__kind-name">{copy.kinds[option.kind].name}</span>
                  <span className="import-dialog__kind-hint">{copy.kinds[option.kind].hint}</span>
                </span>
              </label>
            ))}
          </div>
          <div className="import-dialog__pick">
            <Button variant="secondary" onClick={() => void chooseSource()} disabled={working}>
              {kind === 'notion' ? copy.chooseArchive : copy.chooseFolder}
            </Button>
            <span className="import-dialog__chosen" title={source ?? undefined}>
              {source ?? kindCopy.empty}
            </span>
          </div>
          <p className="import-dialog__note">{copy.readOnly}</p>
        </div>
      ) : null}

      {step === 'report' && report ? (
        <div className="import-dialog__step">
          <h3 className="import-dialog__heading">{copy.reportHeading}</h3>
          <dl className="import-dialog__summary" aria-label={copy.reportHeading}>
            {(['notes', 'attachments', 'journals', 'databases'] as const)
              .filter((key) => key === 'notes' || report[key] > 0)
              .map((key) => (
                <div key={key} className="import-dialog__stat">
                  <dt>{copy.summary[key]}</dt>
                  <dd>{number.format(report[key])}</dd>
                </div>
              ))}
          </dl>
          {report.warnings.length === 0 && report.skipped.length === 0 ? <p className="import-dialog__note">{copy.allClear}</p> : null}
          <IssueList title={copy.warningsTitle} issues={report.warnings} report={report} copy={copy} format={number.format} />
          <IssueList title={copy.skippedTitle} issues={report.skipped} report={report} copy={copy} format={number.format} />
        </div>
      ) : null}

      {step === 'destination' ? (
        <div className="import-dialog__step">
          <h3 className="import-dialog__heading">{copy.destinationHeading}</h3>
          <p className="import-dialog__note">{copy.destinationHint}</p>
          <div className="import-dialog__pick">
            <Button variant="secondary" onClick={() => void chooseDestination()} disabled={working || finished !== null}>
              {copy.chooseDestination}
            </Button>
            <span className="import-dialog__chosen" title={destination ?? undefined}>
              {destination ?? copy.noDestination}
            </span>
          </div>
          {working && progress ? (
            <ProgressBar
              value={progress.done}
              max={Math.max(progress.total, 1)}
              label={copy.writing}
              valueText={fill(copy.progress, { done: number.format(progress.done), total: number.format(progress.total) })}
            />
          ) : null}
          {finished ? (
            <p className="import-dialog__done" role="status">
              <Icon name="check-circle" size={16} />
              {countsText(copy.done, { notes: finished.notes, attachments: finished.attachments }, language)}
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p className="import-dialog__error" role="alert">
          <Icon name="exclamation-triangle" size={16} />
          {copy.errors[error]}
        </p>
      ) : null}
    </Dialog>
  );
}
