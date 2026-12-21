/**
 * The `doku` API a vault script sees (PRD V2.17), and the shapes that cross
 * between the sandbox and the app.
 *
 * Inside QuickJS every call is synchronous: `doku.notes.read(path)` returns
 * the text. The sandbox turns each call into one host call (`ScriptCallName`
 * and JSON arguments); the app answers it, waiting for the vault or the person
 * when it must, while the script's own clock is stopped.
 */

import { MAX_SCRIPT_HANDLERS } from './limits.js';

/** Every host call a script can make. */
export const SCRIPT_CALLS = [
  'vault.list',
  'notes.read',
  'notes.write',
  'index.query',
  'ui.notify',
  'ui.prompt',
  'commands.register',
  'templates.render',
  'console',
  'script.error',
] as const;
export type ScriptCallName = (typeof SCRIPT_CALLS)[number];

/** Events a script can listen to with `doku.events.on`. */
export const SCRIPT_EVENTS = ['note:saved', 'journal:created', 'vault:opened'] as const;

/** Why a script stopped: its limits, or an error of its own. */
export type ScriptFailureKind = 'timeout' | 'memory' | 'error';

export interface ScriptFailure {
  kind: ScriptFailureKind;
  message: string;
}

/** An error the app gives a script as a thrown `Error` (a note that is not there, a write refused). */
export class ScriptHostError extends Error {
  /** `waited`: ms of the call the person spent deciding (given back to the script's clock). */
  constructor(
    message: string,
    readonly waited = 0,
  ) {
    super(message);
    this.name = 'ScriptHostError';
  }
}

/**
 * An answer part of which was the person deciding (a prompt, a write to confirm): those `ms`
 * are given back to the script's clock; the rest of a call's time counts.
 */
export class PersonWait {
  constructor(
    readonly value: unknown,
    readonly ms: number,
  ) {}
}

/**
 * The description a script gives itself: its first comment, before any code
 * (`/** … *\/`, `/* … *\/` or `//` lines), first paragraph, one line.
 */
export function describeScript(source: string): string {
  const text = source.replace(/^\uFEFF/, '').trimStart();
  let body = '';
  if (text.startsWith('/*')) {
    const end = text.indexOf('*/');
    body = (end < 0 ? text.slice(2) : text.slice(2, end))
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*\*+\s?/, '').trim())
      .join('\n');
  } else if (text.startsWith('//')) {
    const lines: string[] = [];
    for (const line of text.split(/\r?\n/)) {
      if (!line.trimStart().startsWith('//')) break;
      lines.push(line.trimStart().replace(/^\/\/+\s?/, '').trim());
    }
    body = lines.join('\n');
  }
  const paragraph = body.replace(/^\s*\*?\s*/, '').split(/\n\s*\n/)[0] ?? '';
  const line = paragraph.replace(/\s+/g, ' ').trim();
  return line.length > 300 ? `${line.slice(0, 299)}…` : line;
}

/**
 * Evaluated in each script's own interpreter before the script: builds the
 * frozen `doku` object over the one host function, then removes that
 * function from the global scope. `__dokuDispatch` runs a registered command
 * or the handlers of an event; a promise a handler returns reports its
 * rejection as the script's error.
 */
export const SCRIPT_PRELUDE = String.raw`(() => {
  'use strict';
  const host = globalThis.__dokuHost;
  delete globalThis.__dokuHost;
  const call = (name, args) => {
    const reply = JSON.parse(host(name, JSON.stringify(args)));
    if (reply.error !== undefined) throw new Error(reply.error);
    return reply.value;
  };
  const text = (value, what) => {
    if (typeof value !== 'string') throw new TypeError(what + ' must be a string');
    return value;
  };
  const fn = (value, what) => {
    if (typeof value !== 'function') throw new TypeError(what + ' must be a function');
    return value;
  };
  const report = (error) => {
    try { call('script.error', [String(error && error.message !== undefined ? error.message : error)]); } catch (ignored) {}
  };
  const settle = (result) => {
    if (result && typeof result.then === 'function') result.then(undefined, report);
  };
  const EVENTS = ${JSON.stringify(SCRIPT_EVENTS)};
  const commands = new Map();
  const handlers = new Map();
  const doku = Object.freeze({
    vault: Object.freeze({ list: () => call('vault.list', []) }),
    notes: Object.freeze({
      read: (path) => call('notes.read', [text(path, 'path')]),
      write: (path, content) => call('notes.write', [text(path, 'path'), text(content, 'text')]),
    }),
    index: Object.freeze({ query: (query) => call('index.query', [text(query, 'query')]) }),
    ui: Object.freeze({
      notify: (message) => { call('ui.notify', [String(message)]); },
      prompt: (label) => call('ui.prompt', [String(label)]),
    }),
    commands: Object.freeze({
      register: (id, name, run) => {
        text(id, 'id');
        text(name, 'name');
        fn(run, 'the command');
        call('commands.register', [id, name]);
        commands.set(id, run);
      },
    }),
    events: Object.freeze({
      on: (event, run) => {
        if (!EVENTS.includes(event)) throw new TypeError('unknown event: ' + String(event));
        fn(run, 'the handler');
        if (!handlers.has(event)) handlers.set(event, []);
        if (handlers.get(event).length >= ${MAX_SCRIPT_HANDLERS}) throw new RangeError('too many handlers for ' + event);
        handlers.get(event).push(run);
      },
    }),
    templates: Object.freeze({
      render: (name, vars) => call('templates.render', [text(name, 'name'), vars === undefined ? {} : vars]),
    }),
  });
  Object.defineProperty(globalThis, 'doku', { value: doku, enumerable: true });
  const log = (level) => (...parts) => { call('console', [level, parts.map((part) => String(part)).join(' ')]); };
  Object.defineProperty(globalThis, 'console', {
    value: Object.freeze({ log: log('log'), info: log('log'), debug: log('log'), warn: log('warn'), error: log('error') }),
  });
  Object.defineProperty(globalThis, '__dokuDispatch', {
    value: (kind, id, payload) => {
      if (kind === 'command') {
        const run = commands.get(id);
        if (!run) throw new Error('unknown command: ' + id);
        settle(run());
        return;
      }
      const data = JSON.parse(payload);
      for (const run of handlers.get(id) || []) settle(run(data));
    },
  });
})();`;
