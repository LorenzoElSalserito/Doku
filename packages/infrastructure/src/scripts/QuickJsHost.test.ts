import { describe, expect, it } from 'vitest';
import { describeScript, PersonWait, ScriptHostError, type ScriptCallName } from './api.js';
import { loadQuickJs, ScriptSandbox, type ScriptHost } from './QuickJsHost.js';

const calls: { name: ScriptCallName; args: unknown[] }[] = [];

const recording =
  (answers: Partial<Record<ScriptCallName, (args: unknown[]) => unknown>> = {}): ScriptHost =>
  (name, args) => {
    calls.push({ name, args });
    const answer = answers[name];
    return answer ? answer(args) : null;
  };

async function sandbox(source: string, host: ScriptHost = recording(), limits?: { timeoutMs: number; memoryBytes: number }) {
  calls.length = 0;
  return ScriptSandbox.create(await loadQuickJs(), 'test.js', source, host, limits);
}

describe('ScriptSandbox', () => {
  it('runs a script with the doku API and nothing else of the host', async () => {
    const { sandbox: box, failure } = await sandbox(`
      const seen = [typeof require, typeof process, typeof fetch, typeof globalThis.__dokuHost, typeof XMLHttpRequest, typeof doku.notes.read];
      doku.ui.notify(seen.join(','));
    `);
    expect(failure).toBeNull();
    expect(calls).toEqual([{ name: 'ui.notify', args: ['undefined,undefined,undefined,undefined,undefined,function'] }]);
    box.dispose();
  });

  it('cannot change the API it was given', async () => {
    const { sandbox: box, failure } = await sandbox(`'use strict'; doku.notes.write = () => 1;`);
    expect(failure?.kind).toBe('error');
    expect(failure?.message).toMatch(/read-only|not writable|TypeError/i);
    box.dispose();
  });

  it('stops a script that runs past its time limit, and can still run it afterwards', async () => {
    const { sandbox: box, failure } = await sandbox(
      `doku.commands.register('spin', 'Spin', () => { while (true) {} }); doku.commands.register('ok', 'OK', () => doku.ui.notify('ok'));`,
      recording(),
      { timeoutMs: 150, memoryBytes: 32 * 1024 * 1024 },
    );
    expect(failure).toBeNull();
    const started = performance.now();
    expect(box.command('spin')).toEqual({ kind: 'timeout', message: 'interrupted' });
    expect(performance.now() - started).toBeLessThan(1_500);
    expect(box.command('ok')).toBeNull();
    expect(calls.at(-1)).toEqual({ name: 'ui.notify', args: ['ok'] });
    box.dispose();
  });

  it('stops a script that takes more memory than its limit', async () => {
    const { sandbox: box, failure } = await sandbox(`const kept = []; let text = 'x'; while (true) { text += text; kept.push(text); }`, recording(), {
      timeoutMs: 5_000,
      memoryBytes: 8 * 1024 * 1024,
    });
    expect(failure?.kind).toBe('memory');
    box.dispose();
  });

  it('stops endless recursion as a memory failure', async () => {
    const { sandbox: box, failure } = await sandbox(`const down = (n) => down(n + 1) + 1; down(0);`);
    expect(failure).toEqual({ kind: 'memory', message: 'stack overflow' });
    box.dispose();
  });

  it('survives the engine itself failing under a script, and stops only that script', async () => {
    const { sandbox: box, failure } = await sandbox(
      `doku.commands.register('deep', 'Deep', () => { let o = {}; for (let i = 0; i < 1e6; i++) o = { o }; JSON.stringify(o); });`,
    );
    expect(failure).toBeNull();
    expect(box.command('deep')?.kind).toBe('memory');
    expect(box.command('deep')).toEqual({ kind: 'error', message: 'the script is not running' });
    box.dispose();
    const { failure: next } = await sandbox(`doku.ui.notify('still fine');`);
    expect(next).toBeNull();
    expect(calls).toEqual([{ name: 'ui.notify', args: ['still fine'] }]);
  });

  it('gives back the time the person takes, and counts the rest of the host’s', async () => {
    const busy = (ms: number) => {
      const until = performance.now() + ms;
      while (performance.now() < until) {
        // the host working, or the person thinking
      }
    };
    const limits = { timeoutMs: 200, memoryBytes: 32 * 1024 * 1024 };
    const person = recording({
      'ui.prompt': () => {
        busy(300);
        return new PersonWait('yes', 300);
      },
      'notes.write': () => {
        busy(300);
        throw new ScriptHostError('the write was not allowed', 300);
      },
    });
    const asked = await sandbox(
      `let said = 'no'; try { doku.notes.write('A.md', 'x'); } catch (error) { said = error.message; }
       doku.ui.notify(doku.ui.prompt('Go?') + doku.ui.prompt('Sure?') + ' ' + said);`,
      person,
      limits,
    );
    expect(asked.failure).toBeNull();
    expect(calls.at(-1)).toEqual({ name: 'ui.notify', args: ['yesyes the write was not allowed'] });
    asked.sandbox.dispose();

    // The vault answering slowly is the script's time: past the limit, the next call is refused and the script stops.
    const slow = recording({
      'vault.list': () => {
        busy(300);
        return [];
      },
    });
    const listed = await sandbox(`doku.vault.list(); doku.vault.list(); for (;;) {}`, slow, limits);
    expect(listed.failure).toEqual({ kind: 'timeout', message: 'interrupted' });
    expect(calls.filter((call) => call.name === 'vault.list')).toHaveLength(1);
    listed.sandbox.dispose();
  });

  it('allows a bounded number of calls per invocation', async () => {
    const { sandbox: box, failure } = await sandbox(
      `let made = 0; try { for (;;) { doku.vault.list(); made++; } } catch (error) { doku.ui.notify(made + ' ' + error.message); }`,
    );
    expect(failure).toEqual({ kind: 'error', message: 'too many calls' });
    expect(calls.filter((call) => call.name === 'vault.list')).toHaveLength(10_000);
    box.dispose();
  });

  it('gives every call to the host, so each write is seen, and returns its answers', async () => {
    const host = recording({ 'notes.read': ([path]) => `text of ${String(path)}`, 'notes.write': () => null });
    const { sandbox: box, failure } = await sandbox(`doku.notes.write('Log.md', doku.notes.read('A.md') + '!');`, host);
    expect(failure).toBeNull();
    expect(calls).toEqual([
      { name: 'notes.read', args: ['A.md'] },
      { name: 'notes.write', args: ['Log.md', 'text of A.md!'] },
    ]);
    box.dispose();
  });

  it('turns a refusal of the host into an error the script can catch', async () => {
    const host = recording({
      'notes.write': () => {
        throw new ScriptHostError('the write was not allowed');
      },
      'vault.list': () => {
        throw new Error('internal detail /home/someone');
      },
    });
    const { sandbox: box, failure } = await sandbox(
      `try { doku.notes.write('A.md', 'x'); } catch (error) { doku.ui.notify(error.message); }
       try { doku.vault.list(); } catch (error) { doku.ui.notify(error.message); }`,
      host,
    );
    expect(failure).toBeNull();
    expect(calls.filter((call) => call.name === 'ui.notify').map((call) => call.args[0])).toEqual(['the write was not allowed', 'the call failed']);
    box.dispose();
  });

  it('checks arguments before they reach the host', async () => {
    const { sandbox: box, failure } = await sandbox(`doku.notes.read(42);`);
    expect(failure).toEqual({ kind: 'error', message: 'TypeError: path must be a string' });
    expect(calls).toEqual([]);
    box.dispose();
  });

  it('registers commands and runs them; runs event handlers with their data', async () => {
    const { sandbox: box, failure } = await sandbox(`
      doku.commands.register('hello', 'Say hello', () => doku.ui.notify('hello'));
      doku.events.on('note:saved', (note) => doku.ui.notify('saved ' + note.path));
      doku.events.on('note:saved', (note) => doku.ui.notify('again ' + note.path));
    `);
    expect(failure).toBeNull();
    expect(calls).toEqual([{ name: 'commands.register', args: ['hello', 'Say hello'] }]);
    expect(box.command('hello')).toBeNull();
    expect(box.event('note:saved', { path: 'A.md' })).toBeNull();
    expect(box.event('journal:created', { path: 'journals/x.md' })).toBeNull();
    expect(calls.slice(1).map((call) => call.args[0])).toEqual(['hello', 'saved A.md', 'again A.md']);
    expect(box.command('missing')).toEqual({ kind: 'error', message: 'unknown command: missing' });
    box.dispose();
  });

  it('refuses an unknown event and reports a rejected async handler', async () => {
    const { failure } = await sandbox(`doku.events.on('window:closed', () => {});`);
    expect(failure).toEqual({ kind: 'error', message: 'TypeError: unknown event: window:closed' });
    const { sandbox: box } = await sandbox(`doku.events.on('vault:opened', async () => { throw new Error('later'); });`);
    expect(box.event('vault:opened', { name: 'Notes' })).toBeNull();
    expect(calls).toEqual([{ name: 'script.error', args: ['later'] }]);
    box.dispose();
  });

  it('keeps each script apart: one interpreter does not see another', async () => {
    const engine = await loadQuickJs();
    const one = ScriptSandbox.create(engine, 'one.js', `globalThis.shared = 'one';`, recording());
    const two = ScriptSandbox.create(engine, 'two.js', `doku.ui.notify(typeof shared);`, recording());
    expect(calls.at(-1)).toEqual({ name: 'ui.notify', args: ['undefined'] });
    one.sandbox.dispose();
    two.sandbox.dispose();
  });

  it('routes console output to the host', async () => {
    const { sandbox: box } = await sandbox(`console.log('a', 1); console.error('b');`);
    expect(calls).toEqual([
      { name: 'console', args: ['log', 'a 1'] },
      { name: 'console', args: ['error', 'b'] },
    ]);
    box.dispose();
  });
});

describe('describeScript', () => {
  it('reads the first paragraph of the leading comment', () => {
    expect(describeScript('/**\n * Adds a line to the log.\n * Second line.\n *\n * Details.\n */\ncode()')).toBe('Adds a line to the log. Second line.');
    expect(describeScript('// Counts words.\n// In every note.\nconst x = 1;')).toBe('Counts words. In every note.');
    expect(describeScript('﻿/* Short. */')).toBe('Short.');
    expect(describeScript('const x = 1; // not a description')).toBe('');
    expect(describeScript(`// ${'x'.repeat(400)}`)).toHaveLength(300);
  });
});
