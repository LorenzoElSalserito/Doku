import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MAX_RUNNING_SCRIPTS, type ScriptConsent, type ScriptInfo, type ScriptsState, type ScriptWrites } from '@doku/schemas';
import type { CommandHandlers, RunnableCommand } from '../../commands/registry.js';
import { useDict } from '../../i18n/I18nProvider.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { toVaultPath } from '../links/vaultPaths.js';
import { fill } from './fill.js';
import { ScriptPromptDialog } from './ScriptPromptDialog.js';
import { ScriptWriteDialog, type ScriptWriteRequest } from './ScriptWriteDialog.js';
import { scriptErrorText, ScriptsSettings } from './ScriptsSettings.js';

interface ScriptToolsInput {
  /** Vault folder on disk; null without an open vault. */
  root: string | null;
  /** The scripts this computer allows, every vault (settings `vault.scripts`). */
  consents: readonly ScriptConsent[];
  onConsentsChange: (next: ScriptConsent[]) => void;
  /** Language of dates in `templates.render`. */
  locale: string;
  notify: (message: string | null) => void;
  openGuide: () => void;
  /** Opens a note of the vault by its vault path. */
  openNote: (path: string) => void;
}

export interface ScriptTools {
  enabled: boolean;
  handlers: CommandHandlers;
  /** The commands running scripts registered, for the palette. */
  commands: RunnableCommand[];
  overlay: ReactNode;
  /** A file was written to disk (by Save, or by the autosave). */
  noteSaved: (hostPath: string, auto: boolean) => void;
  /** A daily note was created. */
  journalCreated: (hostPath: string, date: string) => void;
}

const MAX_CONSENTS = 512;

/**
 * The vault's automations (PRD V2.17), behind the `scripts` flag and an open vault: tells the app
 * which scripts this computer allows, shows what they say and ask, lists their commands, and
 * reports the window's events to them.
 */
export function useScriptTools(input: ScriptToolsInput): ScriptTools {
  const copy = useDict().scripts;
  const flag = useFeatureFlag('scripts');
  const bridge = window.doku.scripts;
  const enabled = flag && input.root !== null && bridge !== undefined;
  const [state, setState] = useState<ScriptsState | null>(null);
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState<{ id: number; file: string; label: string } | null>(null);
  const [write, setWrite] = useState<ScriptWriteRequest | null>(null);
  /** Stopped scripts the person asked to start again, sent with the next configuration. */
  const [retry, setRetry] = useState<string[]>([]);
  const lastRequest = useRef('');
  const live = useRef({ input, copy, state });
  live.current = { input, copy, state };

  const root = enabled ? input.root : null;
  // The settings object changes with every save: the request changes only with what may run.
  const allowedKey = JSON.stringify(
    root === null ? [] : input.consents.filter((consent) => consent.root === root).map(({ file, hash, writes }) => ({ file, hash, writes })),
  );
  const allowed = useMemo(() => JSON.parse(allowedKey) as Pick<ScriptConsent, 'file' | 'hash' | 'writes'>[], [allowedKey]);
  // Opening the scripts window reads the folder again: a script changed on disk shows as such.
  const [reads, setReads] = useState(0);

  // The app runs exactly the scripts allowed for the open vault (none when off or without one).
  useEffect(() => {
    if (!bridge) return;
    let current = true;
    const request = { root, allowed, locale: input.locale, ...(retry.length > 0 ? { retry } : {}) };
    // The app ends the questions of a running script when this changes (see the scripts channel).
    const key = JSON.stringify([root, allowed, retry]);
    if (key !== lastRequest.current) {
      lastRequest.current = key;
      setPrompt(null);
      setWrite(null);
    }
    bridge
      .configure(request)
      .then((next) => current && setState(next))
      .catch(() => current && setState(null))
      .finally(() => current && retry.length > 0 && setRetry([]));
    return () => {
      current = false;
    };
  }, [bridge, root, allowed, input.locale, reads, retry]);

  useEffect(() => {
    if (!bridge) return undefined;
    return bridge.onPush((push) => {
      const { input: current, copy: text } = live.current;
      switch (push.kind) {
        case 'state':
          setState(push.state);
          return;
        case 'notify':
          current.notify(fill(text.notice, { script: push.file, text: push.text }));
          return;
        case 'error':
          current.notify(fill(text.failedNotice, { script: push.file, message: scriptErrorText(text, push.error) }));
          return;
        case 'prompt':
          setPrompt({ id: push.id, file: push.file, label: push.label });
          return;
        case 'confirm-write':
          setWrite({ id: push.id, file: push.file, path: push.path, creates: push.creates });
      }
    });
  }, [bridge]);

  const consentFor = useCallback(
    (file: string) => (root === null ? undefined : input.consents.find((consent) => consent.root === root && consent.file === file)),
    [input.consents, root],
  );

  const setConsent = useCallback(
    (script: ScriptInfo, change: { allowed: boolean } | { writes: ScriptWrites }) => {
      if (root === null) return;
      const before = consentFor(script.file);
      const others = input.consents.filter((consent) => !(consent.root === root && consent.file === script.file));
      if ('allowed' in change && !change.allowed) return input.onConsentsChange(others);
      const writes = 'writes' in change ? change.writes : (before?.writes ?? 'ask');
      // A yes is for the text the dialog showed: a later change waits for a new one.
      input.onConsentsChange([...others, { root, file: script.file, hash: script.hash, writes }].slice(-MAX_CONSENTS));
    },
    [consentFor, input, root],
  );

  // Allowed scripts that are there and could run; at the limit, no other may be allowed.
  const runnable = (state?.scripts ?? []).filter((script) => script.status !== 'too-large' && consentFor(script.file) !== undefined).length;

  const commands = useMemo<RunnableCommand[]>(() => {
    if (!enabled || !state || !bridge) return [];
    return state.scripts.flatMap((script) =>
      script.status !== 'running'
        ? []
        : script.commands.map((command) => ({
            id: `script:${script.file}#${command.id}` as const,
            category: 'vault' as const,
            label: command.name,
            categoryLabel: copy.commandCategory,
            run: () => void bridge.run({ file: script.file, command: command.id }),
          })),
    );
  }, [bridge, copy.commandCategory, enabled, state]);

  const anyRunning = () => live.current.state?.scripts.some((script) => script.status === 'running') ?? false;

  const noteSaved = useCallback(
    (hostPath: string, auto: boolean) => {
      const path = toVaultPath(hostPath, root);
      if (!bridge || !path || !/\.md$/i.test(path) || path.startsWith('.doku/') || !anyRunning()) return;
      void bridge.emit({ event: 'note:saved', payload: { path, auto } }).catch(() => undefined);
    },
    [bridge, root],
  );

  const journalCreated = useCallback(
    (hostPath: string, date: string) => {
      const path = toVaultPath(hostPath, root);
      if (!bridge || !path || !anyRunning()) return;
      void bridge.emit({ event: 'journal:created', payload: { path, date } }).catch(() => undefined);
    },
    [bridge, root],
  );

  const handlers: CommandHandlers = enabled
    ? {
        'vault.scripts': () => {
          setReads((count) => count + 1);
          setOpen(true);
        },
      }
    : {};

  const overlay = enabled ? (
    <>
      <ScriptsSettings
        open={open}
        onClose={() => setOpen(false)}
        state={state}
        isAllowed={(file) => consentFor(file) !== undefined}
        canAllowMore={runnable < MAX_RUNNING_SCRIPTS}
        onAllow={(script, yes) => setConsent(script, { allowed: yes })}
        onStartAgain={(script) => setRetry((files) => [...new Set([...files, script.file])])}
        onWrites={(script, writes) => setConsent(script, { writes })}
        onOpenGuide={() => {
          setOpen(false);
          input.openGuide();
        }}
        onOpenNote={(path) => {
          setOpen(false);
          input.openNote(path);
        }}
      />
      <ScriptPromptDialog
        request={prompt}
        onAnswer={(id, value) => {
          setPrompt(null);
          void bridge?.answer({ id, value });
        }}
      />
      <ScriptWriteDialog
        request={write}
        onAnswer={(id, value) => {
          setWrite(null);
          void bridge?.answer({ id, value });
        }}
      />
    </>
  ) : null;

  return { enabled, handlers, commands, overlay, noteSaved, journalCreated };
}
