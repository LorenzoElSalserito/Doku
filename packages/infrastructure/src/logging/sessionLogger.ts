import { promises as fs, appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createLogRedactor, type OwnFolder } from './logPrivacy.js';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type LogContext = Record<string, unknown>;

export interface SessionLoggerInfo {
  sessionId: string;
  logFilePath: string;
  startedAt: string;
}

interface SessionLoggerOptions {
  logsDir: string;
  sessionId?: string;
  startedAt?: Date;
  processName?: string;
  appVersion?: string;
  /** Doku's own folders: paths inside them stay readable, every other path is a person's. */
  ownFolders?: readonly OwnFolder[];
}

export class SessionLogger {
  private readonly filePath: string;
  private readonly logsDir: string;
  private readonly sessionId: string;
  private readonly startedAt: string;
  private readonly processName: string;
  private readonly appVersion?: string;
  private readonly redact: (value: unknown) => unknown;
  private sequence = 0;
  private writeQueue: Promise<void> = Promise.resolve();
  private closed = false;

  constructor(options: SessionLoggerOptions) {
    const startedAt = options.startedAt ?? new Date();
    this.logsDir = options.logsDir;
    this.sessionId = options.sessionId ?? formatSessionId(startedAt);
    this.startedAt = startedAt.toISOString();
    this.processName = options.processName ?? process.type ?? 'node';
    this.appVersion = options.appVersion;
    this.redact = createLogRedactor([...(options.ownFolders ?? []), { name: 'logs', dir: options.logsDir }]);
    this.filePath = join(options.logsDir, `session-${this.sessionId}.log`);
  }

  info(event: string, context?: LogContext): void {
    this.write('info', event, context);
  }

  warn(event: string, context?: LogContext): void {
    this.write('warn', event, context);
  }

  error(event: string, context?: LogContext): void {
    this.write('error', event, context);
  }

  debug(event: string, context?: LogContext): void {
    this.write('debug', event, context);
  }

  // Synchronous variant. Use only on hot paths where the async queue may be
  // lost (signal handlers, uncaughtException, just before suspected-fatal
  // native calls). Bypasses the writeQueue so the entry hits disk even if the
  // process is killed microseconds later.
  writeSync(level: LogLevel, event: string, context: LogContext = {}): void {
    const payload = this.payloadFor(level, event, context);
    try {
      mkdirSync(dirname(this.filePath), { recursive: true });
      appendFileSync(this.filePath, payload, 'utf-8');
    } catch {
      // Logging must never break application flow.
    }
  }

  getInfo(): SessionLoggerInfo {
    return {
      sessionId: this.sessionId,
      logFilePath: this.filePath,
      startedAt: this.startedAt,
    };
  }

  async flush(): Promise<void> {
    await this.writeQueue;
  }

  /** Writes what is waiting, then drops every later entry: one would make the folder again. Only `writeSync` still writes. */
  async close(): Promise<void> {
    this.closed = true;
    await this.writeQueue;
  }

  async readTail(maxChars = 12_000): Promise<string> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      return raw.length > maxChars ? raw.slice(raw.length - maxChars) : raw;
    } catch {
      return '';
    }
  }

  async pruneOlderThan(maxAgeMs: number): Promise<void> {
    const threshold = Date.now() - maxAgeMs;

    try {
      const entries = await fs.readdir(this.logsDir, { withFileTypes: true });
      await Promise.all(
        entries
          .filter((entry) => entry.isFile() && /^session-.+\.log$/.test(entry.name))
          .map(async (entry) => {
            const path = join(this.logsDir, entry.name);
            const stats = await fs.stat(path);
            if (stats.mtimeMs < threshold && path !== this.filePath) {
              await fs.rm(path, { force: true });
            }
          }),
      );
    } catch {
      // Log retention must not block app startup.
    }
  }

  private write(level: LogLevel, event: string, context: LogContext = {}): void {
    if (this.closed) return;
    const payload = this.payloadFor(level, event, context);

    this.writeQueue = this.writeQueue
      .then(async () => {
        await fs.mkdir(dirname(this.filePath), { recursive: true });
        await fs.appendFile(this.filePath, payload, 'utf-8');
      })
      .catch(() => {
        // Logging must never break application flow.
      });
  }

  /** The entry without its context when that cannot be written, such as a getter that throws. */
  private payloadFor(level: LogLevel, event: string, context: LogContext): string {
    try {
      return this.buildPayload(level, event, context);
    } catch {
      return this.buildPayload(level, event, { unwritable: true });
    }
  }

  private buildPayload(level: LogLevel, event: string, context: LogContext): string {
    const entry = {
      timestamp: new Date().toISOString(),
      sequence: ++this.sequence,
      level,
      event,
      sessionId: this.sessionId,
      process: {
        name: this.processName,
        pid: process.pid,
        platform: process.platform,
        arch: process.arch,
        node: process.versions.node,
        electron: process.versions.electron,
        chrome: process.versions.chrome,
        appVersion: this.appVersion,
        uptimeMs: Math.round(process.uptime() * 1000),
      },
      context: this.redact(context),
    };
    return `${JSON.stringify(entry)}\n`;
  }
}

export function serializeErrorForLog(error: unknown): LogContext {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return {
    value: String(error),
  };
}

function formatSessionId(date: Date): string {
  return date.toISOString().replace(/[:.]/g, '-');
}
