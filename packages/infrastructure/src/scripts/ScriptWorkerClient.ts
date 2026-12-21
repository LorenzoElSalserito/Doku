/**
 * The app's side of the automations worker (PRD V2.17).
 *
 * Owns: the worker thread, request ids, the shared flag and the `replies`
 * port of the call bridge (see `scriptWorker.ts`), and a watchdog. Answers
 * each call of a script with `answer`, then wakes the worker. A worker that
 * stays busy past a script's limit outside any call (the engine stuck, never
 * expected) is stopped; so is one that dies. Either way every pending request
 * resolves with a failure and `onStopped` tells the owner that no script is
 * loaded any more; the next request starts a fresh worker.
 */
import { MessageChannel, Worker, type MessagePort, type WorkerOptions } from 'node:worker_threads';
import { PersonWait, ScriptHostError, type ScriptCallName, type ScriptFailure } from './api.js';
import { SCRIPT_TIMEOUT_MS, SCRIPT_WATCHDOG_GRACE_MS } from './limits.js';
import type { ScriptCallReply, ScriptWorkerData, ScriptWorkerMessage, ScriptWorkerRequest } from './scriptWorker.js';

/** Runs scripts somewhere: the worker in the app, an in-thread stand-in in tests. */
export interface ScriptEngine {
  load(file: string, source: string): Promise<ScriptFailure | null>;
  unload(file: string): Promise<void>;
  command(file: string, command: string): Promise<ScriptFailure | null>;
  event(file: string, event: string, payload: unknown): Promise<ScriptFailure | null>;
  dispose(): Promise<void>;
}

export type ScriptCallAnswer = (file: string, name: ScriptCallName, args: unknown[]) => Promise<unknown>;

type Spawn = (path: string, options: WorkerOptions) => Worker;

type Request = ScriptWorkerRequest extends infer R ? (R extends { id: number } ? Omit<R, 'id'> : never) : never;

export class ScriptWorkerClient implements ScriptEngine {
  private worker: Worker | null = null;
  private flag: Int32Array | null = null;
  private replies: MessagePort | null = null;
  private nextId = 1;
  private readonly pending = new Map<number, (failure: ScriptFailure | null) => void>();
  private inCall = false;
  private lastActivity = 0;
  private watchdog: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly workerPath: string,
    private readonly answer: ScriptCallAnswer,
    private readonly onStopped: (reason: 'timeout' | 'crash') => void,
    private readonly spawn: Spawn = (path, options) => new Worker(path, options),
  ) {}

  load(file: string, source: string): Promise<ScriptFailure | null> {
    return this.request({ type: 'load', file, source });
  }

  async unload(file: string): Promise<void> {
    if (this.worker) await this.request({ type: 'unload', file });
  }

  command(file: string, command: string): Promise<ScriptFailure | null> {
    return this.request({ type: 'command', file, command });
  }

  event(file: string, event: string, payload: unknown): Promise<ScriptFailure | null> {
    return this.request({ type: 'event', file, event, payload });
  }

  async dispose(): Promise<void> {
    const worker = this.worker;
    this.stop({ kind: 'error', message: 'the scripts were stopped' });
    await worker?.terminate();
  }

  private request(request: Request): Promise<ScriptFailure | null> {
    const worker = this.worker ?? this.start();
    const id = this.nextId++;
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      this.lastActivity = Date.now();
      worker.postMessage({ ...request, id } as ScriptWorkerRequest);
    });
  }

  private start(): Worker {
    const signal = new SharedArrayBuffer(4);
    const channel = new MessageChannel();
    const data: ScriptWorkerData = { signal, replies: channel.port2 };
    // A deeper stack than the default, so the engine's own limit trips first.
    const worker = this.spawn(this.workerPath, {
      workerData: data,
      transferList: [channel.port2],
      resourceLimits: { stackSizeMb: 8, maxOldGenerationSizeMb: 1024 },
    });
    this.worker = worker;
    this.flag = new Int32Array(signal);
    this.replies = channel.port1;
    worker.on('message', (message: ScriptWorkerMessage) => this.receive(worker, message));
    worker.on('error', () => this.lost(worker));
    worker.on('exit', () => this.lost(worker));
    this.watchdog = setInterval(() => {
      if (this.pending.size === 0 || this.inCall) return;
      if (Date.now() - this.lastActivity > SCRIPT_TIMEOUT_MS + SCRIPT_WATCHDOG_GRACE_MS) {
        this.stop({ kind: 'timeout', message: 'the script did not stop in time' });
        void worker.terminate();
        this.onStopped('timeout');
      }
    }, 250);
    this.watchdog.unref?.();
    return worker;
  }

  private receive(worker: Worker, message: ScriptWorkerMessage): void {
    if (worker !== this.worker) return;
    if (message.type === 'done') {
      this.lastActivity = Date.now();
      const resolve = this.pending.get(message.id);
      this.pending.delete(message.id);
      resolve?.(message.failure);
      return;
    }
    this.inCall = true;
    const flag = this.flag!;
    const replies = this.replies!;
    void this.answer(message.file, message.name, message.args)
      .then(
        (value): ScriptCallReply =>
          value instanceof PersonWait ? { value: value.value ?? null, waited: value.ms } : { value: value === undefined ? null : value },
        (error: unknown): ScriptCallReply =>
          error instanceof ScriptHostError ? { error: error.message, waited: error.waited } : { error: 'the call failed' },
      )
      .then((reply) => {
        if (worker !== this.worker) return;
        replies.postMessage(reply);
        Atomics.store(flag, 0, 1);
        Atomics.notify(flag, 0);
        this.inCall = false;
        this.lastActivity = Date.now();
      });
  }

  private lost(worker: Worker): void {
    if (worker !== this.worker) return;
    this.stop({ kind: 'error', message: 'the scripts stopped' });
    this.onStopped('crash');
  }

  /** Forgets the worker: pending requests resolve with `failure`. */
  private stop(failure: ScriptFailure): void {
    if (this.watchdog) clearInterval(this.watchdog);
    this.watchdog = null;
    this.worker = null;
    this.flag = null;
    this.replies?.close();
    this.replies = null;
    this.inCall = false;
    const waiting = [...this.pending.values()];
    this.pending.clear();
    waiting.forEach((resolve) => resolve(failure));
  }
}
