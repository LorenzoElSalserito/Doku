import { Worker } from 'node:worker_threads';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PersonWait, ScriptHostError, type ScriptCallName } from './api.js';
import { ScriptWorkerClient } from './ScriptWorkerClient.js';
import { bundleScriptWorker } from './workerBundle.testkit.js';

// The real worker, bundled the way the app ships it (one file, QuickJS inside).
let workerPath = '';
let remove = () => {};

beforeAll(async () => {
  ({ path: workerPath, remove } = await bundleScriptWorker());
}, 60_000);

afterAll(() => remove());

function client(answers: Partial<Record<ScriptCallName, (args: unknown[]) => unknown>> = {}) {
  const calls: { file: string; name: ScriptCallName; args: unknown[] }[] = [];
  const stopped: string[] = [];
  const engine = new ScriptWorkerClient(
    workerPath,
    async (file, name, args) => {
      calls.push({ file, name, args });
      const answer = answers[name];
      return answer ? await answer(args) : null;
    },
    (reason) => stopped.push(reason),
  );
  return { engine, calls, stopped };
}

describe('ScriptWorkerClient with the real worker', () => {
  it('loads a script, answers its calls across threads, and runs its commands', async () => {
    const { engine, calls } = client({
      'notes.read': async ([path]) => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        return `text of ${String(path)}`;
      },
      'notes.write': ([path]) => {
        if (path === 'No.md') throw new ScriptHostError('the write was not allowed');
        return null;
      },
    });
    expect(
      await engine.load(
        'a.js',
        `doku.commands.register('copy', 'Copy', () => {
           doku.notes.write('B.md', doku.notes.read('A.md'));
           try { doku.notes.write('No.md', 'x'); } catch (error) { doku.ui.notify(error.message); }
         });`,
      ),
    ).toBeNull();
    expect(await engine.command('a.js', 'copy')).toBeNull();
    expect(calls.map(({ file, name, args }) => [file, name, ...args])).toEqual([
      ['a.js', 'commands.register', 'copy', 'Copy'],
      ['a.js', 'notes.read', 'A.md'],
      ['a.js', 'notes.write', 'B.md', 'text of A.md'],
      ['a.js', 'notes.write', 'No.md', 'x'],
      ['a.js', 'ui.notify', 'the write was not allowed'],
    ]);
    await engine.dispose();
  }, 30_000);

  it('reports a script past its limit without stopping the others', async () => {
    const { engine, stopped } = client();
    expect(await engine.load('spin.js', `doku.events.on('note:saved', () => { while (true) {} });`)).toBeNull();
    expect(await engine.load('fine.js', `doku.commands.register('ok', 'OK', () => doku.ui.notify('ok'));`)).toBeNull();
    expect(await engine.event('spin.js', 'note:saved', { path: 'A.md' })).toEqual({ kind: 'timeout', message: 'interrupted' });
    expect(await engine.command('fine.js', 'ok')).toBeNull();
    expect(stopped).toEqual([]);
    await engine.dispose();
  }, 30_000);

  it('does not count a slow answer (the person deciding) against the script', async () => {
    const { engine } = client({ 'ui.prompt': () => new Promise((resolve) => setTimeout(() => resolve(new PersonWait('yes', 2_500)), 2_500)) });
    expect(await engine.load('ask.js', `doku.commands.register('ask', 'Ask', () => doku.ui.notify(doku.ui.prompt('Sure?')));`)).toBeNull();
    expect(await engine.command('ask.js', 'ask')).toBeNull();
    await engine.dispose();
  }, 30_000);

  it('stops a worker that stays busy past every limit, and says so', async () => {
    const stopped: string[] = [];
    // A worker stuck for good (the engine never giving control back).
    const engine = new ScriptWorkerClient(workerPath, async () => null, (reason) => stopped.push(reason), (_path, options) =>
      new Worker('while (true) {}', { ...options, eval: true }),
    );
    const started = Date.now();
    expect(await engine.load('a.js', '')).toEqual({ kind: 'timeout', message: 'the script did not stop in time' });
    expect(Date.now() - started).toBeLessThan(8_000);
    expect(stopped).toEqual(['timeout']);
    await engine.dispose();
  }, 30_000);

  it('starts a fresh worker after one is lost, with no script loaded', async () => {
    const workers: Worker[] = [];
    const stopped: string[] = [];
    const engine = new ScriptWorkerClient(
      workerPath,
      async () => null,
      (reason) => stopped.push(reason),
      (path, options) => {
        const worker = new Worker(path, options);
        workers.push(worker);
        return worker;
      },
    );
    expect(await engine.load('a.js', `doku.commands.register('x', 'X', () => {});`)).toBeNull();
    await workers[0]!.terminate();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(stopped).toEqual(['crash']);
    expect(await engine.command('a.js', 'x')).toEqual({ kind: 'error', message: 'the script is not running' });
    expect(workers).toHaveLength(2);
    await engine.dispose();
  }, 30_000);
});
