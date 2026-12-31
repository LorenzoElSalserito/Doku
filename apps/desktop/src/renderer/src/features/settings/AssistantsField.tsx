/**
 * "AI assistants" in Preferences: which vaults an assistant on this computer
 * may reach through Doku's MCP server, and how to connect one. Each vault is
 * off until the person turns it on here; the server reads the choice at every
 * request, so turning a vault off counts at once.
 */
import { useEffect, useId, useRef, useState } from 'react';
import type { AssistantAccess, AssistantLaunch, AssistantSettings, Settings, SettingsPatch } from '@doku/application';
import { Button, Icon, SegmentedControl } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { basenameOf } from '../workspace/workspaceDocuments.js';
import { assistantConfig, assistantServerName, type AssistantFormat } from './assistantConfigs.js';

interface AssistantsFieldProps {
  settings: Settings;
  onUpdate: (patch: SettingsPatch) => Promise<void>;
}

type Shared = AssistantSettings['vaults'];
type Choice = AssistantAccess | 'off';

export function AssistantsField({ settings, onUpdate }: AssistantsFieldProps) {
  const copy = useDict().assistants;
  const idPrefix = useId();
  const shared = settings.assistants.vaults;
  /** The vault just turned on: its instructions open by themselves. */
  const [justShared, setJustShared] = useState<string | null>(null);
  // As for the snippets: a second quick choice builds on the first, not on the last render.
  const latest = useRef(shared);
  const saving = useRef(0);
  if (saving.current === 0) latest.current = shared;

  const choose = (rootPath: string, choice: Choice) => {
    const others = latest.current.filter((vault) => vault.rootPath !== rootPath);
    const next: Shared = choice === 'off' ? others : [{ rootPath, access: choice }, ...others].slice(0, 64);
    if (choice !== 'off' && !shared.some((vault) => vault.rootPath === rootPath)) setJustShared(rootPath);
    latest.current = next;
    saving.current += 1;
    void onUpdate({ assistants: { vaults: next } }).finally(() => {
      saving.current -= 1;
    });
  };

  // The recent vaults, plus the shared ones that left that list: those can still be turned off.
  const recent = settings.vault.recent.map(({ rootPath, name }) => ({ rootPath, name }));
  const vaults = [
    ...recent,
    ...shared
      .filter((vault) => !recent.some((item) => item.rootPath === vault.rootPath))
      .map(({ rootPath }) => ({ rootPath, name: basenameOf(rootPath) })),
  ];

  return (
    <fieldset className="settings-field assistants">
      <legend className="settings-field__label">{copy.title}</legend>
      <p className="settings-field__hint">{copy.description}</p>
      <p className="settings-field__hint assistants__notice">
        <Icon name="info-circle" size={14} />
        <span>{copy.notice}</span>
      </p>
      {vaults.length === 0 ? <p className="assistants__empty">{copy.empty}</p> : null}
      <ul className="assistants__list">
        {vaults.map(({ rootPath, name }, index) => {
          const access = shared.find((vault) => vault.rootPath === rootPath)?.access ?? 'off';
          return (
            <li key={rootPath} className="assistants__card">
              <div className="assistants__row">
                <div className="assistants__vault">
                  <span className="assistants__name">{name}</span>
                  <span className="assistants__path">{rootPath}</span>
                </div>
                <SegmentedControl<Choice>
                  value={access}
                  onChange={(choice) => choose(rootPath, choice)}
                  idPrefix={`${idPrefix}-${index}`}
                  ariaLabel={copy.accessLabel.replace('{{name}}', () => name)}
                  options={[
                    { value: 'off', label: copy.off },
                    { value: 'read', label: copy.read },
                    { value: 'write', label: copy.write },
                  ]}
                />
              </div>
              {access === 'off' ? null : (
                <>
                  <p className="settings-field__hint">{access === 'write' ? copy.writeHint : copy.readHint}</p>
                  <AssistantSetup rootPath={rootPath} server={assistantServerName({ rootPath, name }, vaults)} startOpen={justShared === rootPath} />
                </>
              )}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

function AssistantSetup({ rootPath, server, startOpen }: { rootPath: string; server: string; startOpen: boolean }) {
  const copy = useDict().assistants;
  const idPrefix = useId();
  const [format, setFormat] = useState<AssistantFormat>('claude');
  /** Undefined while it is prepared, null when it cannot be. */
  const [launch, setLaunch] = useState<AssistantLaunch | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const request = window.doku.assistants?.launch(rootPath) ?? Promise.reject(new Error('unavailable'));
    request.then(
      (value) => active && setLaunch(value),
      () => active && setLaunch(null),
    );
    return () => {
      active = false;
    };
  }, [rootPath]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const config = launch ? assistantConfig(format, server, launch, window.doku.system.platform) : '';
  const copyConfig = () =>
    navigator.clipboard.writeText(config).then(
      () => setCopied(true),
      () => setCopied(false),
    );

  return (
    <details className="assistants__setup" open={startOpen || undefined}>
      <summary>{copy.connect}</summary>
      {launch === null ? <p className="assistants__problem" role="alert">{copy.unavailable}</p> : null}
      {launch ? (
        <div className="assistants__config">
          <SegmentedControl<AssistantFormat>
            value={format}
            onChange={(next) => {
              setFormat(next);
              setCopied(false);
            }}
            idPrefix={idPrefix}
            ariaLabel={copy.formatLabel}
            options={[
              { value: 'claude', label: 'Claude Code' },
              { value: 'codex', label: 'Codex' },
              { value: 'json', label: copy.others },
            ]}
          />
          <p className="settings-field__hint">{copy.formats[format]}</p>
          {/* Reachable with the keyboard: long configurations scroll. */}
          <pre className="assistants__code" tabIndex={0} aria-label={copy.configLabel}>
            {config}
          </pre>
          <Button variant="secondary" size="sm" className="assistants__copy" onClick={() => void copyConfig()}>
            <Icon name={copied ? 'clipboard-check' : 'clipboard'} size={14} />
            <span aria-live="polite">{copied ? copy.copied : copy.copy}</span>
          </Button>
        </div>
      ) : null}
    </details>
  );
}
