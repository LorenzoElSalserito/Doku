import { z } from 'zod';

/** What an AI assistant may do in one vault. A vault that is not listed is not shared at all. */
export const AssistantAccessSchema = z.enum(['read', 'write']);
export type AssistantAccess = z.infer<typeof AssistantAccessSchema>;

/** The vaults this computer shares with AI assistants (MCP server); none by default. */
export const AssistantSettingsSchema = z.object({
  vaults: z
    .array(z.object({ rootPath: z.string().min(1).max(4096), access: AssistantAccessSchema }))
    .max(64)
    .default([]),
});
export type AssistantSettings = z.infer<typeof AssistantSettingsSchema>;

export const DEFAULT_ASSISTANT_SETTINGS: AssistantSettings = { vaults: [] };

/** How an assistant starts the server of one vault: a program, its arguments and its environment. */
export const AssistantLaunchSchema = z.object({
  command: z.string().min(1),
  args: z.array(z.string()),
  env: z.record(z.string(), z.string()),
});
export type AssistantLaunch = z.infer<typeof AssistantLaunchSchema>;
