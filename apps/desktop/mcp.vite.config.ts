import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { builtinModules } from 'node:module';
import { defineConfig } from 'vite';

const HERE = __dirname;
const { version } = JSON.parse(readFileSync(resolve(HERE, '../../package.json'), 'utf8')) as { version: string };
const BUILTINS = new Set(builtinModules.flatMap((name) => [name, `node:${name}`]));

/**
 * The MCP server as one self-contained CommonJS file: the app copies it out of
 * its package and assistants start it in Node mode, where Electron's own
 * modules do not exist. An import of anything but Node stops the build.
 */
export default defineConfig({
  root: HERE,
  define: { __DOKU_APP_VERSION__: JSON.stringify(version) },
  resolve: {
    alias: {
      '@doku/schemas': resolve(HERE, '../../packages/schemas/src/index.ts'),
      '@doku/application': resolve(HERE, '../../packages/application/src/index.ts'),
      '@doku/domain': resolve(HERE, '../../packages/domain/src/index.ts'),
    },
  },
  ssr: { noExternal: true },
  build: {
    ssr: resolve(HERE, 'src/main/mcpServer.ts'),
    outDir: resolve(HERE, 'out/main/mcp'),
    emptyOutDir: true,
    target: 'node22',
    minify: false,
    rollupOptions: {
      external: (id) => {
        if (BUILTINS.has(id)) return true;
        if (id === 'electron') throw new Error('The MCP server must not import Electron');
        return false;
      },
      output: { format: 'cjs', entryFileNames: 'doku-mcp.cjs', inlineDynamicImports: true },
    },
  },
});
