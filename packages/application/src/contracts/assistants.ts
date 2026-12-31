import type { AssistantLaunch } from '@doku/schemas';

export type { AssistantAccess, AssistantLaunch, AssistantSettings } from '@doku/schemas';

/** AI assistants on this computer (MCP server), as the window reaches them. */
export interface AssistantsBridge {
  /** How an assistant starts the server of the vault at `rootPath`; rejects when the server cannot be put in place. */
  launch(rootPath: string): Promise<AssistantLaunch>;
}
