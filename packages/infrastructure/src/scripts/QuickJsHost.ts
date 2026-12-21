/**
 * One vault script in its own QuickJS interpreter (PRD V2.17; TRD TR-SC-01).
 *
 * Owns: the interpreter (its own runtime, so its memory limit is its own),
 * the clock of each invocation and the one host function the `doku` API is
 * built on. The interpreter has no Node, network, file system or DOM: all it
 * can reach is `host`, called synchronously with a call name and arguments.
 * An invocation's time includes the vault's answers; only the time the
 * person spends deciding (a `PersonWait`) is given back to its clock.
 */
import { newQuickJSWASMModuleFromVariant, type QuickJSContext, type QuickJSHandle, type QuickJSRuntime, type QuickJSWASMModule } from 'quickjs-emscripten-core';
import * as singlefile from '@jitl/quickjs-singlefile-cjs-release-sync';
import { PersonWait, SCRIPT_PRELUDE, ScriptHostError, type ScriptCallName, type ScriptFailure } from './api.js';
import { MAX_SCRIPT_CALLS, MAX_SCRIPT_MESSAGE_BYTES, SCRIPT_MEMORY_BYTES, SCRIPT_STACK_BYTES, SCRIPT_TIMEOUT_MS } from './limits.js';

/**
 * Answers one call of a script; throws `ScriptHostError` for an error the script should see.
 * A `PersonWait` answer gives the time the person took back to the script.
 */
export type ScriptHost = (name: ScriptCallName, args: unknown[]) => unknown;

export interface ScriptSandboxLimits {
  timeoutMs: number;
  memoryBytes: number;
}

const DEFAULT_LIMITS: ScriptSandboxLimits = { timeoutMs: SCRIPT_TIMEOUT_MS, memoryBytes: SCRIPT_MEMORY_BYTES };

type Variant = Parameters<typeof newQuickJSWASMModuleFromVariant>[0];

/**
 * A QuickJS engine (WebAssembly inside the bundle) of its own, one per script:
 * if the engine itself fails (the thread's stack runs out inside it), only
 * that script's memory is suspect, and it is dropped whole. About 8 ms each.
 */
export function loadQuickJs(): Promise<QuickJSWASMModule> {
  // The package is CommonJS: depending on the loader its variant is `default` or `default.default`.
  const imported = singlefile as unknown as { default: Variant & { default?: Variant } };
  return newQuickJSWASMModuleFromVariant(imported.default.default ?? imported.default);
}

export class ScriptSandbox {
  private deadline: number | null = null;
  /** Calls made in the current invocation. */
  private calls = 0;
  /** A call came after the invocation's time was up: whatever ends it is a timeout. */
  private late = false;
  private disposed = false;
  /** The engine failed under the script: its state is not trusted again, not even to free it. */
  private broken = false;

  private constructor(
    private readonly runtime: QuickJSRuntime,
    private readonly context: QuickJSContext,
    private readonly limits: ScriptSandboxLimits,
  ) {}

  /**
   * A new interpreter for the script `file` with `host` behind its API; runs
   * the script's top level (where it registers commands and handlers).
   */
  static create(
    engine: QuickJSWASMModule,
    file: string,
    source: string,
    host: ScriptHost,
    limits: ScriptSandboxLimits = DEFAULT_LIMITS,
  ): { sandbox: ScriptSandbox; failure: ScriptFailure | null } {
    const runtime = engine.newRuntime();
    runtime.setMemoryLimit(limits.memoryBytes);
    runtime.setMaxStackSize(SCRIPT_STACK_BYTES);
    const context = runtime.newContext();
    const sandbox = new ScriptSandbox(runtime, context, limits);
    runtime.setInterruptHandler(() => sandbox.deadline !== null && performance.now() > sandbox.deadline);
    const bridge = context.newFunction('__dokuHost', (nameHandle, argsHandle) => sandbox.answer(host, nameHandle, argsHandle));
    context.setProp(context.global, '__dokuHost', bridge);
    bridge.dispose();
    const prelude = sandbox.run(() => context.evalCode(SCRIPT_PRELUDE, 'doku-prelude.js'));
    if (prelude) {
      sandbox.dispose();
      throw new Error(`the script prelude failed: ${prelude.message}`);
    }
    const failure = sandbox.run(() => context.evalCode(source, file));
    return { sandbox, failure };
  }

  /** Runs the registered command `id`; null when it finished. */
  command(id: string): ScriptFailure | null {
    return this.dispatch('command', id, 'null');
  }

  /** Runs the handlers of `event` with `payload`; null when they finished. */
  event(event: string, payload: unknown): ScriptFailure | null {
    return this.dispatch('event', event, JSON.stringify(payload ?? null));
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.broken) return; // its engine is dropped with it
    this.context.dispose();
    this.runtime.dispose();
  }

  private dispatch(kind: 'command' | 'event', id: string, payload: string): ScriptFailure | null {
    if (this.disposed || this.broken) return { kind: 'error', message: 'the script is not running' };
    const context = this.context;
    return this.run(() => {
      const dispatch = context.getProp(context.global, '__dokuDispatch');
      const args = [context.newString(kind), context.newString(id), context.newString(payload)];
      try {
        return context.callFunction(dispatch, context.undefined, ...args);
      } finally {
        dispatch.dispose();
        args.forEach((handle) => handle.dispose());
      }
    });
  }

  /** Runs `step` and the promise jobs it leaves, within the time limit; the failure, or null. */
  private run(step: () => { error?: QuickJSHandle; value?: QuickJSHandle }): ScriptFailure | null {
    this.deadline = performance.now() + this.limits.timeoutMs;
    this.calls = 0;
    this.late = false;
    try {
      const result = step();
      if (result.error) return this.ended(result.error);
      result.value?.dispose();
      while (this.runtime.hasPendingJob()) {
        const jobs = this.runtime.executePendingJobs();
        if (jobs.error) return this.ended(jobs.error);
      }
      return null;
    } catch (error) {
      // The engine itself gave up (the thread's stack, or its memory, ran out inside it).
      this.broken = true;
      const message = String(error instanceof Error ? error.message : error);
      return { kind: /memory|stack/i.test(message) ? 'memory' : 'error', message };
    } finally {
      this.deadline = null;
    }
  }

  /** The failure an error ends the invocation with: a timeout once a call came too late. */
  private ended(handle: QuickJSHandle): ScriptFailure {
    if (!this.late) return this.failure(handle);
    handle.dispose();
    return { kind: 'timeout', message: 'interrupted' };
  }

  private failure(handle: QuickJSHandle): ScriptFailure {
    let dumped: unknown;
    try {
      dumped = this.context.dump(handle);
    } catch {
      dumped = null;
    } finally {
      handle.dispose();
    }
    const error = (dumped ?? {}) as { name?: unknown; message?: unknown };
    const message = typeof error.message === 'string' ? error.message : String(dumped);
    if (error.name === 'InternalError' && message === 'interrupted') return { kind: 'timeout', message };
    if (error.name === 'InternalError' && /out of memory|stack overflow|string too long/i.test(message)) return { kind: 'memory', message };
    return { kind: 'error', message: typeof error.name === 'string' && error.name !== 'Error' ? `${error.name}: ${message}` : message };
  }

  /** One host call: arguments in, `{value}` or `{error}` out (as JSON). */
  private answer(host: ScriptHost, nameHandle: QuickJSHandle, argsHandle: QuickJSHandle): QuickJSHandle {
    const context = this.context;
    let reply: string;
    try {
      // Out of time or of calls: no more host work for this invocation.
      if (this.deadline === null || performance.now() > this.deadline) {
        this.late = true;
        throw new ScriptHostError('the script ran out of time');
      }
      if (++this.calls > MAX_SCRIPT_CALLS) throw new ScriptHostError('too many calls');
      const name = context.getString(nameHandle) as ScriptCallName;
      const raw = context.getString(argsHandle);
      if (raw.length > MAX_SCRIPT_MESSAGE_BYTES) throw new ScriptHostError('the call is too large');
      const args = JSON.parse(raw) as unknown;
      if (!Array.isArray(args)) throw new ScriptHostError('invalid call');
      let value = host(name, args);
      if (value instanceof PersonWait) {
        this.deadline += Math.max(0, value.ms);
        value = value.value;
      }
      reply = JSON.stringify({ value: value === undefined ? null : value });
      if (reply.length > MAX_SCRIPT_MESSAGE_BYTES) throw new ScriptHostError('the answer is too large');
    } catch (error) {
      if (error instanceof ScriptHostError && this.deadline !== null) this.deadline += Math.max(0, error.waited);
      reply = JSON.stringify({ error: error instanceof ScriptHostError ? error.message : 'the call failed' });
    }
    return context.newString(reply);
  }
}
