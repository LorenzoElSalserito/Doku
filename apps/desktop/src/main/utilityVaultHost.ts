/**
 * VaultHost backed by an Electron `utilityProcess` (PRD V2.4.1 [SHOULD]).
 *
 * Owns: the child process, request ids and pending promises.
 * If the process cannot start or dies, every pending call fails with
 * `index-failed` and `createVaultHost` falls back to an in-process host, so
 * the vault keeps working (slower first pass, same behaviour).
 */
import { existsSync } from 'node:fs';
import { utilityProcess, type UtilityProcess } from 'electron';
import {
  InProcessVaultHost,
  VaultError,
  type SessionLogger,
  type VaultHost,
  type VaultHostMessage,
  type VaultMethod,
  type VaultMethods,
  type VaultRequestMessage,
} from '@doku/infrastructure';
import { EMPTY_INDEX_STATUS, type IndexStatus, type VaultChange } from '@doku/application';

class UtilityVaultHost implements VaultHost {
  private nextId = 1;
  private readonly pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
  private readonly statusListeners = new Set<(status: IndexStatus) => void>();
  private readonly changeListeners = new Set<(change: VaultChange) => void>();
  private alive = true;

  constructor(
    private readonly child: UtilityProcess,
    logger?: SessionLogger,
  ) {
    child.on('message', (message: VaultHostMessage) => this.receive(message));
    child.on('exit', (code) => {
      this.alive = false;
      logger?.warn('vault:index-process-exited', { code });
      for (const { reject } of this.pending.values()) reject(new VaultError('index-failed'));
      this.pending.clear();
      const status: IndexStatus = { ...EMPTY_INDEX_STATUS, state: 'error', error: 'index-failed' };
      this.statusListeners.forEach((listener) => listener(status));
    });
  }

  call<M extends VaultMethod>(method: M, ...args: VaultMethods[M]['args']): Promise<VaultMethods[M]['result']> {
    if (!this.alive) return Promise.reject(new VaultError('index-failed'));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (value: unknown) => void, reject });
      this.child.postMessage({ type: 'request', id, method, args } satisfies VaultRequestMessage);
    });
  }

  onStatus(listener: (status: IndexStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  onChange(listener: (change: VaultChange) => void): () => void {
    this.changeListeners.add(listener);
    return () => this.changeListeners.delete(listener);
  }

  async dispose(): Promise<void> {
    if (this.alive) {
      // Lets the service flush its cache before the process goes away.
      await this.call('close').catch(() => undefined);
      this.child.kill();
    }
  }

  private receive(message: VaultHostMessage): void {
    if (message.type === 'status') {
      this.statusListeners.forEach((listener) => listener(message.status));
      return;
    }
    if (message.type === 'change') {
      this.changeListeners.forEach((listener) => listener(message.change));
      return;
    }
    const entry = this.pending.get(message.id);
    if (!entry) return;
    this.pending.delete(message.id);
    if (message.ok) entry.resolve(message.result);
    else entry.reject(new VaultError(message.code as VaultError['code']));
  }
}

/** Starts the index process at `workerPath`, or falls back to the main process. */
export function createVaultHost(workerPath: string, logger?: SessionLogger): VaultHost {
  if (process.env.DOKU_INDEX_IN_PROCESS !== '1' && existsSync(workerPath)) {
    try {
      const child = utilityProcess.fork(workerPath, [], { serviceName: 'Doku Index' });
      logger?.info('vault:index-process-started');
      return new UtilityVaultHost(child, logger);
    } catch (error) {
      logger?.warn('vault:index-process-fallback', { reason: String(error) });
    }
  }
  logger?.info('vault:index-in-process');
  return new InProcessVaultHost();
}
