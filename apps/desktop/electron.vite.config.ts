import { cpSync, createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { join, normalize, resolve } from 'node:path';
import { defineConfig, externalizeDepsPlugin } from 'electron-vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { dictionaries } from './src/renderer/src/i18n/dictionaries/index.js';

const HERE = __dirname;
const ROOT_PACKAGE = JSON.parse(readFileSync(resolve(HERE, '../../package.json'), 'utf8')) as {
  version: string;
};
/** The splash window shows the app icon from a data: page, so it is embedded in the main bundle. */
const SPLASH_ICON_BASE64 = readFileSync(resolve(HERE, 'src/assets/icon.png')).toString('base64');
/** The splash's one line of text, per language, taken from the app's dictionaries. */
const SPLASH_LOADING_LABELS = Object.fromEntries(
  Object.entries(dictionaries).map(([language, dictionary]) => [language, dictionary.app.loading]),
);

const aliases = {
  '@doku/schemas': resolve(HERE, '../../packages/schemas/src/index.ts'),
  '@doku/application': resolve(HERE, '../../packages/application/src/index.ts'),
  '@doku/domain': resolve(HERE, '../../packages/domain/src/index.ts'),
  '@doku/infrastructure': resolve(HERE, '../../packages/infrastructure/src/index.ts'),
  // Before the package itself: the token sheet the exported website wears (`?raw`).
  '@doku/ui/tokens.css?raw': `${resolve(HERE, '../../packages/ui/src/tokens/tokens.css')}?raw`,
  '@doku/ui': resolve(HERE, '../../packages/ui/src/index.ts'),
};

/** pdf.js data read at run time: CMaps, standard fonts, image decoders (PRD V2.15). */
const PDFJS_ROOT = [resolve(HERE, 'node_modules/pdfjs-dist'), resolve(HERE, '../../node_modules/pdfjs-dist')].find((dir) =>
  existsSync(dir),
);
const PDFJS_ASSETS = ['cmaps', 'standard_fonts', 'wasm'];

/**
 * Copies the pdf.js data folders next to the renderer as `pdfjs/<folder>/` (served the same way
 * by the dev server): part of the bundle, never fetched from the network.
 */
function pdfjsAssets(): Plugin {
  return {
    name: 'doku-pdfjs-assets',
    configureServer(server) {
      server.middlewares.use('/pdfjs', (request, response, next) => {
        const relative = normalize(decodeURIComponent((request.url ?? '').split('?')[0]!)).replace(/^([/\\])+/, '');
        const [folder] = relative.split(/[/\\]/);
        const file = PDFJS_ROOT && folder && PDFJS_ASSETS.includes(folder) ? join(PDFJS_ROOT, relative) : null;
        if (!file || !file.startsWith(PDFJS_ROOT!) || !existsSync(file) || !statSync(file).isFile()) return next();
        createReadStream(file).pipe(response);
      });
    },
    writeBundle(options) {
      if (!PDFJS_ROOT) throw new Error('pdfjs-dist is not installed');
      for (const folder of PDFJS_ASSETS) {
        cpSync(join(PDFJS_ROOT, folder), join(options.dir!, 'pdfjs', folder), { recursive: true });
      }
      cpSync(join(PDFJS_ROOT, 'LICENSE'), join(options.dir!, 'pdfjs', 'LICENSE'));
    },
  };
}

const WORKSPACE_PACKAGES = [
  '@doku/schemas',
  '@doku/application',
  '@doku/domain',
  '@doku/infrastructure',
  '@doku/ui',
  'zod',
];

export default defineConfig({
  main: {
    root: HERE,
    plugins: [externalizeDepsPlugin({ exclude: WORKSPACE_PACKAGES })],
    define: {
      __DOKU_SPLASH_ICON_BASE64__: JSON.stringify(SPLASH_ICON_BASE64),
      __DOKU_SPLASH_LOADING_LABELS__: JSON.stringify(SPLASH_LOADING_LABELS),
    },
    build: {
      outDir: resolve(HERE, 'out/main'),
      rollupOptions: {
        input: {
          index: resolve(HERE, 'src/main/index.ts'),
          indexWorker: resolve(HERE, 'src/main/indexWorker.ts'),
          scriptWorker: resolve(HERE, 'src/main/scriptWorker.ts'),
        },
      },
    },
    resolve: { alias: aliases },
  },
  preload: {
    root: HERE,
    plugins: [externalizeDepsPlugin({ exclude: WORKSPACE_PACKAGES })],
    build: {
      outDir: resolve(HERE, 'out/preload'),
      rollupOptions: {
        input: { index: resolve(HERE, 'src/preload/index.ts') },
      },
    },
    resolve: { alias: aliases },
  },
  renderer: {
    root: resolve(HERE, 'src/renderer'),
    plugins: [react(), pdfjsAssets()],
    define: {
      __DOKU_APP_VERSION__: JSON.stringify(ROOT_PACKAGE.version),
    },
    worker: { format: 'es' },
    build: {
      outDir: resolve(HERE, 'out/renderer'),
      emptyOutDir: true,
      rollupOptions: {
        input: { index: resolve(HERE, 'src/renderer/index.html') },
      },
    },
    resolve: { alias: aliases },
  },
});
