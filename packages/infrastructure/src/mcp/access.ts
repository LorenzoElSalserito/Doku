/**
 * What Doku shares with an AI assistant, read from the app's settings file.
 * The server asks at every request, so a choice made in Preferences counts at
 * once; anything unreadable means "not shared".
 */
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { AssistantSettingsSchema, type AssistantAccess } from '@doku/schemas';

/** The access given to `vaultRoot` (a real path), or null when the vault is not shared. */
export async function readAssistantAccess(dataDir: string, vaultRoot: string): Promise<AssistantAccess | null> {
  try {
    const settings = JSON.parse(await fs.readFile(join(dataDir, 'settings.json'), 'utf-8')) as { assistants?: unknown };
    const { vaults } = AssistantSettingsSchema.parse(settings.assistants);
    for (const vault of vaults) {
      const root = await fs.realpath(vault.rootPath).catch(() => null);
      if (root === vaultRoot) return vault.access;
    }
  } catch {
    // No settings yet, or a file being written: not shared.
  }
  return null;
}
