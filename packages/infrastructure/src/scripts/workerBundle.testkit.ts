/**
 * Test helper: the automations worker bundled the way the app ships it (one
 * CommonJS file, QuickJS inside), so tests run scripts on a real thread.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';

export async function bundleScriptWorker(): Promise<{ path: string; remove: () => void }> {
  const folder = mkdtempSync(join(tmpdir(), 'doku-script-worker-'));
  const path = join(folder, 'worker.cjs');
  await build({
    stdin: {
      contents: `import { parentPort, workerData } from 'node:worker_threads';
        import { runScriptWorker } from ${JSON.stringify(join(__dirname, 'scriptWorker.ts'))};
        runScriptWorker(parentPort, workerData);`,
      resolveDir: __dirname,
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: path,
    logLevel: 'silent',
  });
  return { path, remove: () => rmSync(folder, { recursive: true, force: true }) };
}
