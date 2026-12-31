import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CrashStateManager } from './crashState.js';

describe('CrashStateManager', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'doku-crash-state-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const start = async () => {
    const manager = new CrashStateManager(dir);
    await manager.markBootstrapStarted();
    return manager;
  };

  it('starts in safe mode after a start that never ended well', async () => {
    expect((await start()).isInSafeMode()).toBe(false);
    expect((await start()).isInSafeMode()).toBe(true);
  });

  it('has a normal exit on the disk before the app is gone', async () => {
    const first = await start();
    first.markBootstrapHealthy();
    expect(JSON.parse(readFileSync(join(dir, 'crash-state.json'), 'utf-8'))).toMatchObject({ consecutiveCrashes: 0 });
    expect((await start()).isInSafeMode()).toBe(false);
  });
});
