const { defineConfig } = require('@playwright/test');

/** Interface budgets (tests/bench): one worker, never in parallel with anything else. */
module.exports = defineConfig({
  testDir: './tests/bench',
  fullyParallel: false,
  workers: 1,
  timeout: 300_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list'], ...(process.env.GITHUB_ACTIONS ? [['github']] : [])],
  use: {
    trace: 'retain-on-failure',
  },
});
