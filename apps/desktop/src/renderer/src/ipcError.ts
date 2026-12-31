/** What a call to the main process failed with, without the prefix Electron puts before the message. */
export function ipcErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message.replace(/^Error invoking remote method '[^']*': (?:[A-Za-z]*Error: )?/, '') : fallback;
}
