/**
 * The vault's automations, app side (PRD V2.17; PLAN K14).
 *
 * Owns: which scripts run (those this computer allowed, each with the exact
 * text it was allowed with), their state and last error, the commands they
 * registered, the record of their writes, and the answer to every call they
 * make. A script's text comes from the vault and may come from anyone: it
 * runs only after a yes on this computer, inside the sandbox, and its writes
 * ask the person first unless they said otherwise for that script.
 *
 * Requests (configure, events, commands) run one after the other; a script's
 * calls are answered as they come.
 */
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { promises as fs } from 'node:fs';
import {
  ScriptCommandIdSchema,
  type ScriptActivity,
  type ScriptError,
  type ScriptEmitRequest,
  type ScriptInfo,
  type ScriptRunRequest,
  type ScriptsConfigureRequest,
  type ScriptsState,
  type ScriptWrites,
} from '@doku/schemas';
import { describeScript, PersonWait, ScriptHostError, type ScriptCallName, type ScriptFailure } from './api.js';
import {
  MAX_RUNNING_SCRIPTS,
  MAX_SCRIPT_ASKS,
  MAX_SCRIPT_COMMANDS,
  MAX_SCRIPT_CONSOLE_LINES,
  MAX_SCRIPT_CONSOLE_SESSION_LINES,
  MAX_SCRIPT_LABEL_LENGTH,
  MAX_SCRIPT_NOTICES,
  MAX_SCRIPT_WRITE_LENGTH,
  SCRIPT_LOG_LENGTH,
} from './limits.js';
import type { ScriptCallAnswer, ScriptEngine } from './ScriptWorkerClient.js';
import { VaultError } from '../vault/VaultService.js';

/** What the scripts may reach of the open vault. */
export interface ScriptVault {
  /** Real path of the open vault, null when none is open. */
  root(): Promise<string | null>;
  scripts(): Promise<{ file: string; source: string | null; size: number }[]>;
  notes(): Promise<{ path: string; title: string }[]>;
  /** Whether the vault is fully indexed: a list or a query answered before would leave notes out. */
  indexed?(): Promise<boolean>;
  /** Calls back every time a vault becomes fully indexed; returns how to stop. */
  onIndexed?(listener: () => void): () => void;
  read(path: string): Promise<string>;
  /** The note a write to `path` would change (normalized), whether it exists; refuses what may not be written. */
  target(path: string): Promise<{ path: string; exists: boolean }>;
  write(path: string, content: string): Promise<{ created: boolean }>;
  query(text: string): Promise<unknown>;
  render(name: string, vars: Record<string, string | number | boolean>, locale: string): Promise<string>;
}

/** The window the scripts speak to. */
export interface ScriptUi {
  state(state: ScriptsState): void;
  notify(file: string, text: string): void;
  error(file: string, error: ScriptError): void;
  /** The text the person typed, or null when they cancelled. */
  prompt(file: string, label: string): Promise<string | null>;
  /** Whether the person lets `file` write the note at `path`. */
  confirmWrite(file: string, path: string, creates: boolean): Promise<boolean>;
}

export interface ScriptLogger {
  info(event: string, context?: Record<string, unknown>): void;
  warn(event: string, context?: Record<string, unknown>): void;
}

export interface ScriptsServiceOptions {
  vault: ScriptVault;
  ui: ScriptUi;
  logger?: ScriptLogger;
  /** Builds the engine; `answer` is the service's, `onStopped` says every script is gone. */
  engine: (answer: ScriptCallAnswer, onStopped: (reason: 'timeout' | 'crash') => void) => ScriptEngine;
}

const MAX_TEMPLATE_VARS = 100;

/** Messages a script reads when the vault says no; never a host path. */
const VAULT_REFUSALS: Partial<Record<string, string>> = {
  'not-found': 'there is no such note',
  'outside-vault': 'that path is not in the vault',
  'invalid-request': 'that is not a Markdown note Doku can write',
  'no-vault-open': 'no vault is open',
};

export function scriptHash(source: string): string {
  return createHash('sha256').update(source, 'utf8').digest('hex');
}

export class ScriptsService {
  private readonly vault: ScriptVault;
  private readonly ui: ScriptUi;
  private readonly logger: ScriptLogger | undefined;
  private readonly engine: ScriptEngine;
  private root: string | null = null;
  private locale = 'en';
  private infos: ScriptInfo[] = [];
  /** Running scripts, with the hash they were loaded with. */
  private readonly loaded = new Map<string, string>();
  /** Scripts whose calls are answered: running, or loading. */
  private readonly active = new Set<string>();
  private activity: ScriptActivity[] = [];
  private work: Promise<unknown> = Promise.resolve();
  /** The last configuration asked for: applied again when the vault is fully indexed. */
  private request: ScriptsConfigureRequest | null = null;
  /** Set once a configuration found the vault still being indexed. */
  private stopWaiting: (() => void) | null = null;
  /** `vault:opened` has still to be sent for this vault. */
  private opening = false;
  /** The scripts that already heard it. */
  private readonly heard = new Set<string>();
  /** What the invocation running now has used: questions (and whether one got a no), messages, log lines. */
  private turn = { asks: 0, refused: false, notices: 0, console: 0, early: false };
  /** A script is running: what it changes reaches the window once, when it returns (no flood of updates). */
  private invoking = false;
  private stale = false;
  /** `console` lines logged per script while the app runs. */
  private readonly consoleLines = new Map<string, number>();

  constructor(options: ScriptsServiceOptions) {
    this.vault = options.vault;
    this.ui = options.ui;
    this.logger = options.logger;
    this.engine = options.engine(
      (file, name, args) => this.answer(file, name, args),
      (reason) => this.stopped(reason),
    );
  }

  state(): ScriptsState {
    return { root: this.root, scripts: this.infos.map((info) => ({ ...info, commands: [...info.commands] })), activity: [...this.activity] };
  }

  /** The scripts of the vault at `request.root` this window allows run; the rest stop. */
  configure(request: ScriptsConfigureRequest): Promise<ScriptsState> {
    // A script that failed is started again once, not at every new index.
    this.request = { ...request, retry: [] };
    return this.serially(async () => {
      this.locale = request.locale ?? 'en';
      const open = await this.vault.root();
      const asked = request.root === null ? null : await fs.realpath(request.root).catch(() => null);
      const root = asked !== null && asked === open ? open : null;
      if (root !== this.root) {
        this.opening = root !== null;
        this.heard.clear();
        // Another vault: nothing of the last one (states, errors, writes) carries over.
        await this.unloadAll();
        this.infos = [];
        this.activity = [];
      }
      this.root = root;
      if (root === null) return this.publish();
      const files = await this.vault.scripts().catch(() => []);
      const allowed = new Map((request.allowed ?? []).map((consent) => [consent.file, consent]));
      const retry = new Set(request.retry ?? []);
      const previous = new Map(this.infos.map((info) => [info.file, info]));
      const infos: ScriptInfo[] = [];
      let running = 0;
      for (const { file, source, size } of files) {
        const hash = source === null ? '' : scriptHash(source);
        // Past the number that may run at once, a script counts as not allowed.
        const consent = running < MAX_RUNNING_SCRIPTS ? allowed.get(file) : undefined;
        const writes: ScriptWrites = consent?.writes ?? 'ask';
        const before = previous.get(file);
        // A script that failed stays stopped until it is allowed again, started again or its text changes.
        const failed = before?.status === 'failed' && before.hash === hash && !retry.has(file);
        const status = source === null ? 'too-large' : !consent ? 'off' : consent.hash !== hash ? 'changed' : failed ? 'failed' : 'running';
        if (status === 'running' || status === 'failed') running++;
        infos.push({
          file,
          description: source === null ? '' : describeScript(source),
          hash,
          size,
          status,
          error: before?.hash === hash && !retry.has(file) ? before.error : null,
          writes,
          commands: this.loaded.get(file) === hash ? (before?.commands ?? []) : [],
        });
      }
      this.infos = infos;
      // Stop what should not run (any more, or with this text), start what should.
      for (const [file, hash] of [...this.loaded]) {
        const info = this.info(file);
        if (!info || info.status !== 'running' || info.hash !== hash) await this.unload(file);
      }
      // A script may list the notes as soon as it starts: it starts when the list is whole.
      const wait = () => {
        for (const info of infos) if (info.status === 'running' && !this.loaded.has(info.file)) info.status = 'waiting';
        return this.publish();
      };
      if (await this.indexing()) return wait();
      for (const info of infos) {
        if (info.status !== 'running' || this.loaded.has(info.file)) continue;
        const source = files.find((entry) => entry.file === info.file)?.source ?? '';
        this.active.add(info.file);
        info.commands = [];
        const failure = await this.invoke(() => this.engine.load(info.file, source));
        if (failure) {
          this.active.delete(info.file);
          // The vault was closed or opened again while it started: not its fault.
          if (this.turn.early) {
            await this.unload(info.file);
            await this.configureAgain();
            return wait();
          }
          this.fail(info, failure);
        } else {
          this.loaded.set(info.file, info.hash);
          info.error = null;
        }
      }
      // The window gets the scripts' state first; the event runs after, like any other.
      if (this.opening) void this.serially(() => this.announce(root)).catch(() => undefined);
      this.opening = false;
      return this.publish();
    });
  }

  private async announce(root: string): Promise<void> {
    if (this.root !== root) return;
    // A vault opened again meanwhile: who has not heard it yet hears it when the new index is complete.
    if (!(await this.indexing()) && !(await this.dispatch('vault:opened', { name: basename(root) }, this.heard))) return;
    this.opening = true;
    await this.configureAgain();
  }

  /** Applies the last configuration again: when the vault is fully indexed, or now if it already is. */
  private async configureAgain(): Promise<void> {
    this.listen();
    if (!(await this.indexing())) this.applyRequest();
  }

  private applyRequest(): void {
    if (this.request) void this.configure(this.request).catch(() => undefined);
  }

  private listen(): void {
    this.stopWaiting ??= this.vault.onIndexed?.(() => this.applyRequest()) ?? null;
  }

  /** Whether the vault is still being indexed: then the configuration is applied again when it is done. */
  private async indexing(): Promise<boolean> {
    if ((await this.vault.indexed?.()) !== false) return false;
    this.listen();
    // It may have finished before anyone listened.
    return (await this.vault.indexed?.()) === false;
  }

  /** An event the window saw (a note saved, a journal created). */
  emit(request: ScriptEmitRequest): Promise<void> {
    return this.serially(async () => void (await this.dispatch(request.event, request.payload)));
  }

  /** Runs a command a script registered. */
  run(request: ScriptRunRequest): Promise<void> {
    return this.serially(async () => {
      const info = this.info(request.file);
      if (!info || !this.loaded.has(request.file) || !info.commands.some((command) => command.id === request.command)) return;
      const failure = await this.invoke(() => this.engine.command(request.file, request.command));
      if (failure) this.fail(info, failure);
      this.publish();
    });
  }

  async dispose(): Promise<void> {
    this.stopWaiting?.();
    await this.work.catch(() => undefined);
    this.loaded.clear();
    this.active.clear();
    await this.engine.dispose();
  }

  /** With `heard`, only to the scripts not in it, and answers whether one could not take it because the vault was not ready. */
  private async dispatch(event: string, payload: unknown, heard?: Set<string>): Promise<boolean> {
    let failed = false;
    let missed = false;
    for (const file of [...this.loaded.keys()]) {
      if (heard?.has(file)) continue;
      const failure = await this.invoke(() => this.engine.event(file, event, payload));
      if (heard && failure && this.turn.early) {
        missed = true;
        continue;
      }
      heard?.add(file);
      const info = this.info(file);
      if (failure && info) {
        this.fail(info, failure);
        failed = true;
      }
    }
    if (failed || this.stale) this.publish();
    return missed;
  }

  /** Records a failure, tells the window; a script out of memory is stopped (its engine is spent). */
  private fail(info: ScriptInfo, failure: ScriptFailure): void {
    info.error = { kind: failure.kind, message: failure.message.slice(0, 1000) };
    this.logger?.warn('scripts:failed', { file: info.file, kind: failure.kind });
    this.ui.error(info.file, info.error);
    if (failure.kind === 'memory' || !this.loaded.has(info.file)) {
      info.status = 'failed';
      this.loaded.delete(info.file);
      this.active.delete(info.file);
      void this.engine.unload(info.file);
    }
  }

  /** The worker was lost: every script stopped. */
  private stopped(reason: 'timeout' | 'crash'): void {
    for (const file of this.loaded.keys()) {
      const info = this.info(file);
      if (!info) continue;
      info.status = 'failed';
      info.error = { kind: 'stopped', message: reason };
    }
    this.loaded.clear();
    this.active.clear();
    this.logger?.warn('scripts:stopped', { reason });
    this.publish();
  }

  private async unload(file: string): Promise<void> {
    this.loaded.delete(file);
    this.active.delete(file);
    await this.engine.unload(file);
  }

  private async unloadAll(): Promise<void> {
    for (const file of [...this.loaded.keys()]) await this.unload(file);
  }

  private info(file: string): ScriptInfo | undefined {
    return this.infos.find((info) => info.file === file);
  }

  private publish(): ScriptsState {
    this.stale = false;
    const state = this.state();
    this.ui.state(state);
    return state;
  }

  /** One invocation of a script (load, command, event): its own budgets, its changes sent at the end. */
  private async invoke<T>(call: () => Promise<T>): Promise<T> {
    this.turn = { asks: 0, refused: false, notices: 0, console: 0, early: false };
    this.invoking = true;
    try {
      return await call();
    } finally {
      this.invoking = false;
    }
  }

  /** The state changed: sent now, or when the running script returns. */
  private changed(): void {
    if (this.invoking) this.stale = true;
    else this.publish();
  }

  /** A question to the person: at most a few per invocation, and none after a no. */
  private async ask<T>(question: () => Promise<T>, said: (answer: T) => boolean): Promise<PersonWait> {
    if (this.turn.refused) throw new ScriptHostError('the person already said no');
    if (++this.turn.asks > MAX_SCRIPT_ASKS) throw new ScriptHostError('too many questions');
    const started = Date.now();
    const answer = await question();
    if (!said(answer)) this.turn.refused = true;
    return new PersonWait(answer, Date.now() - started);
  }

  /** A command may still run after its vault was closed: it neither reads nor writes in the next one. */
  private async needsItsVault(waited = 0): Promise<void> {
    if ((await this.vault.root()) === this.root) return;
    this.turn.early = true;
    throw new ScriptHostError('another vault is open', waited);
  }

  /** What `read` finds in a complete index: checked after it too, since the vault may be opened again in between. */
  private async fromWholeIndex<T>(read: () => Promise<T>): Promise<T> {
    await this.needsWholeIndex();
    const found = await read();
    await this.needsWholeIndex();
    return found;
  }

  /** Refuses a list or a query the index would answer in part: a script that writes in every note must not skip some. */
  private async needsWholeIndex(): Promise<void> {
    if ((await this.vault.indexed?.()) !== false) return;
    this.turn.early = true;
    throw new ScriptHostError('the vault is still being indexed: try again in a moment');
  }

  /** Whether a message of this invocation is still shown (a few at most). */
  private notice(): boolean {
    return ++this.turn.notices <= MAX_SCRIPT_NOTICES;
  }

  private serially<T>(step: () => Promise<T>): Promise<T> {
    const next = this.work.then(step, step);
    this.work = next.catch(() => undefined);
    return next;
  }

  /** One call of a script (`doku.*`). */
  private async answer(file: string, name: ScriptCallName, args: unknown[]): Promise<unknown> {
    const info = this.info(file);
    if (!info || !this.active.has(file)) throw new ScriptHostError('the script is not running');
    try {
      if (/^(vault|notes|index|templates)\./.test(name)) await this.needsItsVault();
      return await this.answerFor(info, name, args);
    } catch (error) {
      if (error instanceof ScriptHostError) throw error;
      if (error instanceof VaultError) throw new ScriptHostError(VAULT_REFUSALS[error.code] ?? 'the vault refused the call');
      this.logger?.warn('scripts:call-failed', { file, call: name });
      throw new ScriptHostError('the call failed');
    }
  }

  private async answerFor(info: ScriptInfo, name: ScriptCallName, args: unknown[]): Promise<unknown> {
    const text = (index: number, what: string, max = MAX_SCRIPT_WRITE_LENGTH): string => {
      const value = args[index];
      if (typeof value !== 'string') throw new ScriptHostError(`${what} must be a string`);
      if (value.length > max) throw new ScriptHostError(`${what} is too long`);
      return value;
    };
    switch (name) {
      case 'vault.list':
        return this.fromWholeIndex(() => this.vault.notes());
      case 'notes.read':
        return this.vault.read(text(0, 'path', 4096));
      case 'notes.write':
        return this.write(info, text(0, 'path', 4096), text(1, 'text'));
      case 'index.query':
        return this.fromWholeIndex(() => this.vault.query(text(0, 'query', 20_000)));
      case 'ui.notify': {
        const message = text(0, 'message', 100_000).slice(0, MAX_SCRIPT_LABEL_LENGTH);
        if (this.notice()) this.ui.notify(info.file, message);
        return null;
      }
      case 'ui.prompt': {
        const label = text(0, 'label', 100_000).slice(0, MAX_SCRIPT_LABEL_LENGTH);
        return this.ask(() => this.ui.prompt(info.file, label), (answer) => answer !== null);
      }
      case 'commands.register': {
        const id = text(0, 'id', 64);
        const label = text(1, 'name', 100_000).trim().slice(0, 100);
        if (!ScriptCommandIdSchema.safeParse(id).success) throw new ScriptHostError('a command id has letters, digits and _ . : - only');
        if (!label) throw new ScriptHostError('a command needs a name');
        const existing = info.commands.find((command) => command.id === id);
        if (existing?.name === label) return null;
        if (existing) existing.name = label;
        else if (info.commands.length >= MAX_SCRIPT_COMMANDS) throw new ScriptHostError('too many commands');
        else info.commands.push({ id, name: label });
        if (this.loaded.has(info.file)) this.changed();
        return null;
      }
      case 'templates.render':
        return this.vault.render(text(0, 'name', 4096), templateVars(args[1]), this.locale);
      case 'console': {
        const logged = this.consoleLines.get(info.file) ?? 0;
        if (++this.turn.console > MAX_SCRIPT_CONSOLE_LINES || logged >= MAX_SCRIPT_CONSOLE_SESSION_LINES) return null;
        this.consoleLines.set(info.file, logged + 1);
        this.logger?.info('scripts:console', { file: info.file, level: String(args[0]), text: String(args[1] ?? '').slice(0, 1000) });
        return null;
      }
      case 'script.error':
        info.error = { kind: 'error', message: String(args[0] ?? '').slice(0, 1000) };
        if (this.notice()) {
          this.ui.error(info.file, info.error);
          this.changed();
        }
        return null;
      default:
        throw new ScriptHostError('unknown call');
    }
  }

  private async write(info: ScriptInfo, raw: string, content: string): Promise<PersonWait | null> {
    // The note as the vault names it (`a/../b.md` is `b.md`): what the person is asked about, and what is written.
    const { path, exists } = await this.vault.target(raw);
    let waited: PersonWait | null = null;
    if (info.writes === 'ask') {
      waited = await this.ask(() => this.ui.confirmWrite(info.file, path, !exists), (yes) => yes);
      if (!waited.value) throw new ScriptHostError('the write was not allowed', waited.ms);
    }
    // The person may have taken their time to answer.
    await this.needsItsVault(waited?.ms);
    await this.vault.write(path, content);
    this.activity = [{ time: Date.now(), file: info.file, path }, ...this.activity].slice(0, SCRIPT_LOG_LENGTH);
    this.logger?.info('scripts:write', { file: info.file, length: content.length });
    this.changed();
    return waited && new PersonWait(null, waited.ms);
  }
}

/** `templates.render` variables: a plain object of strings, numbers and booleans. */
function templateVars(raw: unknown): Record<string, string | number | boolean> {
  if (raw === null || raw === undefined) return {};
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new ScriptHostError('vars must be an object');
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length > MAX_TEMPLATE_VARS) throw new ScriptHostError('too many vars');
  const vars: Record<string, string | number | boolean> = {};
  for (const [key, value] of entries) {
    if (typeof value === 'string') vars[key] = value.slice(0, 100_000);
    else if (typeof value === 'number' || typeof value === 'boolean') vars[key] = value;
    else throw new ScriptHostError(`var ${key} must be a string, a number or a boolean`);
  }
  return vars;
}
