/**
 * The automations worker thread (PRD V2.17): holds one `ScriptSandbox` per
 * running script and runs what the app asks, one request at a time.
 *
 * A script's call to `doku.*` must return a value, but the app answers
 * asynchronously (the vault, a dialog). The worker posts the call, then
 * sleeps on a shared flag (`Atomics.wait`) until the app has put the answer
 * on the `replies` port and raised the flag; it reads the answer with
 * `receiveMessageOnPort`. The main thread never waits on the worker.
 */
import { receiveMessageOnPort, type MessagePort } from 'node:worker_threads';
import { PersonWait, ScriptHostError, type ScriptCallName, type ScriptFailure } from './api.js';
import { SCRIPT_ASK_TIMEOUT_MS } from './limits.js';
import { loadQuickJs, ScriptSandbox } from './QuickJsHost.js';

/** What the app asks the worker. */
export type ScriptWorkerRequest =
  | { type: 'load'; id: number; file: string; source: string }
  | { type: 'unload'; id: number; file: string }
  | { type: 'command'; id: number; file: string; command: string }
  | { type: 'event'; id: number; file: string; event: string; payload: unknown };

/** What the worker tells the app. */
export type ScriptWorkerMessage =
  | { type: 'call'; file: string; name: ScriptCallName; args: unknown[] }
  | { type: 'done'; id: number; failure: ScriptFailure | null };

/** The app's answer to one call, on the `replies` port; `waited`: ms the person took to answer. */
export type ScriptCallReply = { value: unknown; waited?: number } | { error: string; waited?: number };

export interface ScriptWorkerData {
  /** One Int32: 1 once an answer is waiting on `replies`. */
  signal: SharedArrayBuffer;
  replies: MessagePort;
}

interface Port {
  postMessage(message: ScriptWorkerMessage): void;
  on(event: 'message', listener: (message: ScriptWorkerRequest) => void): void;
}

export function runScriptWorker(port: Port, data: ScriptWorkerData): void {
  const flag = new Int32Array(data.signal);
  const sandboxes = new Map<string, ScriptSandbox>();

  const host = (file: string) => (name: ScriptCallName, args: unknown[]): unknown => {
    Atomics.store(flag, 0, 0);
    port.postMessage({ type: 'call', file, name, args });
    const giveUp = Date.now() + SCRIPT_ASK_TIMEOUT_MS + 5_000;
    for (;;) {
      const received = receiveMessageOnPort(data.replies);
      if (received) {
        Atomics.store(flag, 0, 0);
        const reply = received.message as ScriptCallReply;
        if ('error' in reply) throw new ScriptHostError(reply.error, reply.waited);
        return reply.waited ? new PersonWait(reply.value, reply.waited) : reply.value;
      }
      const left = giveUp - Date.now();
      if (left <= 0) throw new ScriptHostError('the app did not answer');
      // Raised before the message was readable (should not happen): lower it and wait again.
      if (Atomics.wait(flag, 0, 0, left) === 'not-equal') Atomics.store(flag, 0, 0);
    }
  };

  const handle = async (request: ScriptWorkerRequest): Promise<ScriptFailure | null> => {
    switch (request.type) {
      case 'load': {
        sandboxes.get(request.file)?.dispose();
        sandboxes.delete(request.file);
        const { sandbox, failure } = ScriptSandbox.create(await loadQuickJs(), request.file, request.source, host(request.file));
        if (failure) sandbox.dispose();
        else sandboxes.set(request.file, sandbox);
        return failure;
      }
      case 'unload':
        sandboxes.get(request.file)?.dispose();
        sandboxes.delete(request.file);
        return null;
      case 'command': {
        const sandbox = sandboxes.get(request.file);
        return sandbox ? sandbox.command(request.command) : { kind: 'error', message: 'the script is not running' };
      }
      case 'event': {
        const sandbox = sandboxes.get(request.file);
        return sandbox ? sandbox.event(request.event, request.payload) : null;
      }
    }
  };

  // One request at a time, in order: a script never runs twice at once.
  let queue: Promise<void> = Promise.resolve();
  port.on('message', (request) => {
    queue = queue.then(async () => {
      let failure: ScriptFailure | null;
      try {
        failure = await handle(request);
      } catch (error) {
        failure = { kind: 'error', message: String(error instanceof Error ? error.message : error) };
      }
      port.postMessage({ type: 'done', id: request.id, failure });
    });
  });
}
