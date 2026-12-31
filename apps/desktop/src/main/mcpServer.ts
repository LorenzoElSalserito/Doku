/** Entry of `out/main/mcp/doku-mcp.cjs`, built on its own as one file with no import of Electron (mcp.vite.config.ts). */
import { runAssistantServer } from '../../../../packages/infrastructure/src/mcp/main.js';

declare const __DOKU_APP_VERSION__: string;

runAssistantServer(__DOKU_APP_VERSION__).then(
  (code) => process.exit(code),
  (error: unknown) => {
    process.stderr.write(`[Doku MCP] ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  },
);
