import { useId } from 'react';
import type { ScriptError, ScriptInfo, ScriptsState, ScriptWrites } from '@doku/schemas';
import { Button, Dialog, EmptyState, Icon, SegmentedControl, Switch } from '@doku/ui';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import type { Dictionary } from '../../i18n/keys.js';
import { fill } from './fill.js';

/** What a person reads about a script's error. */
export function scriptErrorText(copy: Dictionary['scripts'], error: ScriptError): string {
  if (error.kind === 'timeout') return copy.errorTimeout;
  if (error.kind === 'memory') return copy.errorMemory;
  if (error.kind === 'stopped') return copy.errorStopped;
  return fill(copy.errorOwn, { message: error.message });
}

export interface ScriptsSettingsProps {
  open: boolean;
  onClose: () => void;
  state: ScriptsState | null;
  /** Whether this computer allows `file` (whatever text it was allowed with). */
  isAllowed: (file: string) => boolean;
  /** False once as many scripts as may run at once are allowed. */
  canAllowMore: boolean;
  onAllow: (script: ScriptInfo, allowed: boolean) => void;
  /** Starts a stopped script again. */
  onStartAgain: (script: ScriptInfo) => void;
  onWrites: (script: ScriptInfo, writes: ScriptWrites) => void;
  onOpenGuide: () => void;
  onOpenNote: (path: string) => void;
}

/**
 * The vault's scripts (PRD V2.17): what each does (its first comment), whether this computer lets
 * it run, whether its writes ask first, its commands and last error; then the writes scripts made.
 */
export function ScriptsSettings({ open, onClose, state, isAllowed, canAllowMore, onAllow, onStartAgain, onWrites, onOpenGuide, onOpenNote }: ScriptsSettingsProps) {
  const copy = useDict().scripts;
  const { language } = useI18n();
  const scripts = state?.scripts ?? [];
  const idBase = useId();
  const time = new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit' });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={copy.title}
      className="scripts-dialog"
      footer={
        <>
          <Button variant="ghost" onClick={onOpenGuide}>
            {copy.guide}
          </Button>
          <Button variant="primary" onClick={onClose}>
            {copy.close}
          </Button>
        </>
      }
    >
      <p className="scripts-dialog__intro">{copy.intro}</p>
      {scripts.length === 0 ? (
        <EmptyState title={copy.title} description={copy.empty} icon={<Icon name="braces" size={20} />} />
      ) : (
        <ul className="scripts-dialog__list" aria-label={copy.listAria}>
          {scripts.map((script, index) => {
            const allowed = isAllowed(script.file);
            return (
              <li key={script.file} className="scripts-dialog__script" data-status={script.status}>
                <div className="scripts-dialog__head">
                  <Icon name="braces" size={14} className="scripts-dialog__icon" />
                  <span className="scripts-dialog__file">{script.file}</span>
                  <span className="scripts-dialog__status" data-status={script.status}>
                    {copy.status[script.status]}
                  </span>
                  <Switch
                    checked={allowed}
                    disabled={script.status === 'too-large' || (!allowed && !canAllowMore)}
                    aria-label={fill(copy.allowAria, { script: script.file })}
                    onChange={(event) => onAllow(script, event.target.checked)}
                  />
                </div>
                <p className="scripts-dialog__description">{script.description || copy.noDescription}</p>
                {script.status === 'changed' ? (
                  <div className="scripts-dialog__notice">
                    <p>{copy.changedHint}</p>
                    <Button size="sm" onClick={() => onAllow(script, true)}>
                      {copy.allowAgain}
                    </Button>
                  </div>
                ) : null}
                {script.status === 'too-large' ? <p className="scripts-dialog__hint">{copy.tooLargeHint}</p> : null}
                {(!allowed && !canAllowMore && script.status !== 'too-large') || (allowed && script.status === 'off') ? (
                  <p className="scripts-dialog__hint">{allowed ? copy.limitWaiting : copy.limitHint}</p>
                ) : null}
                {script.error ? <p className="scripts-dialog__error">{scriptErrorText(copy, script.error)}</p> : null}
                {script.status === 'failed' && allowed ? (
                  <div>
                    <Button size="sm" onClick={() => onStartAgain(script)}>
                      {copy.startAgain}
                    </Button>
                  </div>
                ) : null}
                {allowed && script.status !== 'too-large' && script.status !== 'changed' ? (
                  <div className="scripts-dialog__writes">
                    <span className="scripts-dialog__writes-label">{copy.writes}</span>
                    <SegmentedControl<ScriptWrites>
                      value={script.writes}
                      ariaLabel={`${copy.writes}: ${script.file}`}
                      idPrefix={`${idBase}-writes-${index}`}
                      options={[
                        { value: 'ask', label: copy.writesAsk },
                        { value: 'allow', label: copy.writesAllow },
                      ]}
                      onChange={(writes) => onWrites(script, writes)}
                    />
                  </div>
                ) : null}
                {script.commands.length > 0 ? (
                  <p className="scripts-dialog__hint">{fill(copy.commands, { list: script.commands.map((command) => command.name).join(', ') })}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {state && state.root ? (
        <section className="scripts-dialog__activity" aria-labelledby="scripts-dialog-activity">
          <h3 id="scripts-dialog-activity" className="scripts-dialog__heading">
            {copy.activity}
          </h3>
          {state.activity.length === 0 ? (
            <p className="scripts-dialog__hint">{copy.activityEmpty}</p>
          ) : (
            <ul className="scripts-dialog__writes-list">
              {state.activity.map((entry) => (
                <li key={`${entry.time}:${entry.file}:${entry.path}`}>
                  <button type="button" className="scripts-dialog__write" onClick={() => onOpenNote(entry.path)}>
                    <time dateTime={new Date(entry.time).toISOString()}>{time.format(entry.time)}</time>
                    <span>{fill(copy.activityRow, { script: entry.file, note: entry.path })}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </Dialog>
  );
}
