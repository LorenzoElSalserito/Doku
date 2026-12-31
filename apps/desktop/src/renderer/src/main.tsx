import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import editorWorkerUrl from 'monaco-editor/esm/vs/editor/editor.worker?worker&url';
import '@doku/ui';
import './styles/app.css';
import { BootstrapRoot } from './app/BootstrapRoot.js';
import { uncaughtError } from './app/uncaughtError.js';

function logRendererBootstrap(event: string, context?: Record<string, unknown>): void {
  void window.doku.system.logEvent(event, context);
}

window.addEventListener('error', (event) => {
  logRendererBootstrap('renderer-global-error', {
    // Without an error the browser itself wrote the message.
    ...(event.error ? { error: uncaughtError(event.error) } : { message: event.message }),
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
  });
});

window.addEventListener('unhandledrejection', (event) => {
  logRendererBootstrap('renderer-unhandled-rejection', { reason: uncaughtError(event.reason) });
});

if (!window.doku.system.safeMode) {
  (globalThis as typeof globalThis & {
    MonacoEnvironment?: {
      getWorker: () => Worker;
      getWorkerUrl: () => string;
    };
  })
    .MonacoEnvironment = {
    getWorker: () => new EditorWorker(),
    getWorkerUrl: () => editorWorkerUrl,
  };
}

const container = document.getElementById('root');
if (!container) throw new Error('Root container #root missing in index.html');

logRendererBootstrap('renderer-entry', { safeMode: window.doku.system.safeMode });

createRoot(container).render(
  <StrictMode>
    <BootstrapRoot />
  </StrictMode>,
);
