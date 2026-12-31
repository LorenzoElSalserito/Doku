import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { e2eCommand } = require('../../scripts/run-e2e.cjs');
const run = (platform, env) => e2eCommand({ platform, env, args: ['a.spec.js'], node: 'node', cli: 'cli.js' });

test('on Linux the e2e suite moves to a virtual display by itself', () => {
  const { command, args, env } = run('linux', { DISPLAY: ':0', WAYLAND_DISPLAY: 'wayland-0', XAUTHORITY: '/run/user/1000/.mutter-Xwaylandauth' });
  assert.deepEqual([command, ...args], ['xvfb-run', '-a', 'node', 'cli.js', 'test', 'a.spec.js']);
  assert.equal(env.WAYLAND_DISPLAY, undefined);
  assert.equal(env.ELECTRON_OZONE_PLATFORM_HINT, 'x11');
});

test('a suite already on a virtual display does not open a second one', () => {
  const { command, args, env } = run('linux', { DISPLAY: ':99', XAUTHORITY: '/tmp/xvfb-run.Ab12Cd/Xauthority', WAYLAND_DISPLAY: 'wayland-0' });
  assert.deepEqual([command, ...args], ['node', 'cli.js', 'test', 'a.spec.js']);
  assert.equal(env.WAYLAND_DISPLAY, undefined);
});

test('Windows and macOS use the display they have', () => {
  for (const platform of ['win32', 'darwin']) {
    const env = { Path: 'x' };
    assert.deepEqual(run(platform, env), { command: 'node', args: ['cli.js', 'test', 'a.spec.js'], env });
  }
});

test('every script that opens windows goes through it', () => {
  const { scripts } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  for (const [name, command] of Object.entries(scripts)) assert.doesNotMatch(command, /(^|[ &])playwright test/, name);
  assert.match(scripts['test:e2e'], /node scripts\/run-e2e\.cjs$/);
});
