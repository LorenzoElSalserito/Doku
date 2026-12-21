import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const source = (path: string) => fileURLToPath(new URL(`./packages/${path}`, import.meta.url));

export default defineConfig({
  resolve: {
    // Same aliases as apps/desktop/electron.vite.config.ts: the internal packages are read from
    // source, so the tests also run where node_modules cannot hold the workspace symlinks (exFAT).
    alias: {
      '@doku/schemas': source('schemas/src/index.ts'),
      '@doku/application': source('application/src/index.ts'),
      '@doku/domain': source('domain/src/index.ts'),
      '@doku/infrastructure': source('infrastructure/src/index.ts'),
      '@doku/ui/tokens.css?raw': `${source('ui/src/tokens/tokens.css')}?raw`,
      '@doku/ui': source('ui/src/index.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['apps/**/*.test.ts', 'apps/**/*.test.tsx', 'packages/**/*.test.ts', 'packages/**/*.test.tsx'],
    exclude: ['**/node_modules/**', '**/out/**', '**/build/**'],
    setupFiles: ['./vitest.setup.ts'],
  },
});
