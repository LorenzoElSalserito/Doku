#!/usr/bin/env node
/**
 * Runs Playwright, on Linux always on a virtual display.
 *
 * Electron windows opened on the real display can bring down a Wayland session,
 * and whoever starts the suite from an IDE or by hand forgets the prefix: here
 * `xvfb-run -a` is added unless the suite is already under it (CI, a wrapper).
 *
 *   node scripts/run-e2e.cjs [arguments for `playwright test`]
 */
const { spawnSync } = require('node:child_process');

function e2eCommand({ platform, env, args, node = process.execPath, cli = require.resolve('@playwright/test/cli') }) {
  const playwright = [cli, 'test', ...args];
  if (platform !== 'linux') return { command: node, args: playwright, env };

  const virtual = { ...env, ELECTRON_OZONE_PLATFORM_HINT: 'x11' };
  delete virtual.WAYLAND_DISPLAY;
  // `xvfb-run` gives its display an authority file of its own.
  return /\/xvfb-run\.[^/]+\//.test(env.XAUTHORITY ?? '')
    ? { command: node, args: playwright, env: virtual }
    : { command: 'xvfb-run', args: ['-a', node, ...playwright], env: virtual };
}

if (require.main === module) {
  const { command, args, env } = e2eCommand({ platform: process.platform, env: process.env, args: process.argv.slice(2) });
  const { status, error } = spawnSync(command, args, { stdio: 'inherit', env });
  if (error) {
    console.error(
      error.code === 'ENOENT' && command === 'xvfb-run'
        ? 'xvfb-run is missing: the e2e suite never runs on the real display. Install xvfb.'
        : error.message,
    );
  }
  process.exit(status ?? 1);
}

module.exports = { e2eCommand };
