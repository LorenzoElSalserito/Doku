/**
 * IPC of the AI assistant server: the window asks how to start it for a vault.
 * The permission itself is an app setting; the server reads it by itself.
 */
import { ipcMain } from 'electron';
import { VaultOpenRequestSchema } from '@doku/schemas';
import type { SessionLogger } from '../logging/sessionLogger.js';
import { assistantLaunch, installAssistantServer, type AssistantServerOptions } from '../mcp/launch.js';
import type { SettingsRepository } from '../settings/settingsRepository.js';
import { IPC_CHANNELS } from './channels.js';

export function registerAssistantsChannel(
  repo: SettingsRepository,
  options: AssistantServerOptions,
  logger?: SessionLogger,
): () => void {
  ipcMain.handle(IPC_CHANNELS.assistantsLaunch, async (_event, raw: unknown) => {
    try {
      return await assistantLaunch(options, VaultOpenRequestSchema.parse(raw));
    } catch (error) {
      logger?.warn('assistants:launch-failed', { reason: error instanceof Error ? error.name : 'unknown' });
      throw new Error('assistants-unavailable');
    }
  });
  // After an update the assistants already set up get the new server at the app's first start.
  void repo
    .read()
    .then((settings) => (settings.assistants.vaults.length > 0 ? installAssistantServer(options) : null))
    .catch((error: unknown) =>
      logger?.warn('assistants:install-failed', { reason: error instanceof Error ? error.name : 'unknown' }),
    );
  return () => ipcMain.removeHandler(IPC_CHANNELS.assistantsLaunch);
}
