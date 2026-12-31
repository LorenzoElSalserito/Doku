/**
 * IPC of the vault's automations (PRD V2.17; PLAN K14.2).
 *
 * Builds the `ScriptsService` over the vault host (the scripts reach the vault
 * only through it) and over the window that configured them: messages,
 * errors and questions go to that window, and its answers come back through
 * `scripts:answer`. A question the window does not answer in time, or a window
 * that closes, counts as "no".
 */
import { ipcMain, type IpcMainInvokeEvent, type WebContents } from 'electron';
import {
  ScriptAnswerSchema,
  ScriptEmitSchema,
  ScriptRunSchema,
  ScriptsConfigureSchema,
  type ScriptsPush,
} from '@doku/schemas';
import { IPC_CHANNELS } from './channels.js';
import type { SessionLogger } from '../logging/sessionLogger.js';
import type { VaultHost } from '../vault/vaultHost.js';
import { SCRIPT_ASK_TIMEOUT_MS } from '../scripts/limits.js';
import { ScriptsService, type ScriptUi, type ScriptVault } from '../scripts/ScriptsService.js';
import { ScriptWorkerClient } from '../scripts/ScriptWorkerClient.js';

const MAX_LISTED_NOTES = 100_000;

export function registerScriptsChannel(host: VaultHost, workerPath: string, logger?: SessionLogger): () => Promise<void> {
  let target: WebContents | null = null;
  let nextQuestion = 1;
  const questions = new Map<number, (value: string | boolean | null) => void>();
  /** Unanswered questions get no (a cancelled prompt, a refused write). */
  const dropQuestions = () => [...questions.values()].forEach((settle) => settle(null));
  let lastRequest: string | null = null;

  const push = (message: ScriptsPush) => {
    if (target && !target.isDestroyed()) target.send(IPC_CHANNELS.scriptsPush, message);
  };

  const ask = <T extends string | boolean | null>(build: (id: number) => ScriptsPush, fallback: T, accept: (value: unknown) => value is T) =>
    new Promise<T>((resolve) => {
      if (!target || target.isDestroyed()) return resolve(fallback);
      const id = nextQuestion++;
      const timer = setTimeout(() => settle(fallback), SCRIPT_ASK_TIMEOUT_MS);
      const settle = (value: unknown) => {
        clearTimeout(timer);
        questions.delete(id);
        resolve(accept(value) ? value : fallback);
      };
      questions.set(id, settle);
      push(build(id));
    });

  const vault: ScriptVault = {
    root: async () => (await host.call('current'))?.rootPath ?? null,
    scripts: () => host.call('scripts'),
    // A status that cannot be read stops nothing: the calls that follow say what is wrong.
    indexed: () => host.call('status').then(({ state }) => state !== 'loading-cache' && state !== 'indexing', () => true),
    onIndexed: (listener) => {
      // `ready` comes again at every change of a note: only the end of a pass counts.
      let building = true;
      return host.onStatus(({ state }) => {
        if (state === 'loading-cache' || state === 'indexing') building = true;
        else if (building && state !== 'idle') {
          building = false;
          listener();
        }
      });
    },
    notes: async () => (await host.call('listNotes', { limit: MAX_LISTED_NOTES, offset: 0 })).map(({ path, title }) => ({ path, title })),
    read: async (path) => (await host.call('read', path)).content,
    target: (path) => host.call('scriptTarget', path),
    write: (path, content) => host.call('scriptWrite', path, content),
    // `(…)` is the simple syntax (`(task TODO)`), anything else the structured one.
    query: (text) => host.call('query', { syntax: text.trimStart().startsWith('(') ? 'simple' : 'doku', text, weekStart: 1 }),
    render: (name, vars, locale) => host.call('templateRender', name, vars, locale),
  };

  const ui: ScriptUi = {
    state: (state) => push({ kind: 'state', state }),
    notify: (file, text) => push({ kind: 'notify', file, text }),
    error: (file, error) => push({ kind: 'error', file, error }),
    prompt: (file, label) =>
      ask((id) => ({ kind: 'prompt', id, file, label }), null as string | null, (value): value is string | null => value === null || typeof value === 'string'),
    confirmWrite: (file, path, creates) =>
      ask((id) => ({ kind: 'confirm-write', id, file, path, creates }), false, (value): value is boolean => typeof value === 'boolean'),
  };

  const service = new ScriptsService({
    vault,
    ui,
    logger,
    engine: (answer, onStopped) => new ScriptWorkerClient(workerPath, answer, onStopped),
  });

  // A window that closes, reloads or crashes answers nothing more. After a reload its first
  // configuration also ends what was asked in between, before the new page listened.
  const watched = new WeakSet<WebContents>();
  const watch = (sender: WebContents) => {
    if (watched.has(sender)) return;
    watched.add(sender);
    const gone = () => {
      if (target !== sender) return;
      dropQuestions();
      lastRequest = null;
    };
    sender.once('destroyed', gone);
    sender.on('render-process-gone', gone);
    sender.on('did-start-loading', gone);
  };

  const handle = (channel: string, task: (raw: unknown, event: IpcMainInvokeEvent) => Promise<unknown>) => {
    ipcMain.handle(channel, async (event, raw: unknown) => {
      try {
        return await task(raw, event);
      } catch (error) {
        logger?.warn('scripts:request-failed', { channel, reason: error instanceof Error ? error.name : 'unknown' });
        throw new Error('invalid-request');
      }
    });
  };

  handle(IPC_CHANNELS.scriptsConfigure, async (raw, event) => {
    const request = ScriptsConfigureSchema.parse(raw);
    if (target !== event.sender) {
      // Questions asked of the window that configured the scripts before go unanswered: no.
      dropQuestions();
      target = event.sender;
      lastRequest = null;
      watch(event.sender);
    }
    // A change of vault or of what may run ends the question a running script waits on, so the
    // change is not held behind it (the script then gets no to every further question).
    const key = JSON.stringify([request.root, request.allowed, request.retry ?? []]);
    if (key !== lastRequest) dropQuestions();
    lastRequest = key;
    return service.configure(request);
  });
  handle(IPC_CHANNELS.scriptsEmit, async (raw, event) => {
    if (event.sender !== target) return;
    void service.emit(ScriptEmitSchema.parse(raw)).catch((error: unknown) => logger?.warn('scripts:emit-failed', { reason: error instanceof Error ? error.name : 'unknown' }));
  });
  handle(IPC_CHANNELS.scriptsRun, async (raw, event) => {
    if (event.sender !== target) return;
    void service.run(ScriptRunSchema.parse(raw)).catch((error: unknown) => logger?.warn('scripts:run-failed', { reason: error instanceof Error ? error.name : 'unknown' }));
  });
  handle(IPC_CHANNELS.scriptsAnswer, async (raw, event) => {
    const answer = ScriptAnswerSchema.parse(raw);
    if (event.sender === target) questions.get(answer.id)?.(answer.value);
  });

  return async () => {
    for (const channel of [IPC_CHANNELS.scriptsConfigure, IPC_CHANNELS.scriptsEmit, IPC_CHANNELS.scriptsRun, IPC_CHANNELS.scriptsAnswer]) {
      ipcMain.removeHandler(channel);
    }
    dropQuestions();
    await service.dispose();
  };
}
