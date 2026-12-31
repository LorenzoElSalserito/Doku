/**
 * How an AI assistant starts Doku's MCP server on this computer. The server is
 * one file, copied to a fixed folder of the app's data because an AppImage is
 * mounted somewhere else at every start; it runs in the app's own executable
 * in Node mode, so nothing else has to be installed.
 */
import { promises as fs, realpathSync } from 'node:fs';
import { join } from 'node:path';
import type { AssistantLaunch } from '@doku/schemas';

const SERVER_FILE = 'doku-mcp.cjs';

/**
 * Where the system denies user namespaces (Ubuntu 24.04 and later) the starter
 * inside an AppImage puts `--no-sandbox` before everything else, which Node
 * mode refuses. It leaves the arguments alone when it finds the option already
 * there: after the server file it only reaches the server, which ignores it.
 */
const APPIMAGE_ARGUMENTS = ['--no-sandbox'];

export interface AssistantServerOptions {
  /** The server file shipped with the app. */
  source: string;
  /** Folder of the app's data that never moves. */
  userDataDir: string;
  /** Where Doku keeps its settings: the server reads there what is shared. */
  dataDir: string;
  execPath: string;
  /** Path of the AppImage the app runs from, when it does. */
  appImage?: string;
}

/** Puts this version's server in place and returns its path. */
export async function installAssistantServer(options: AssistantServerOptions): Promise<string> {
  const folder = join(options.userDataDir, 'mcp');
  const target = join(folder, SERVER_FILE);
  const source = await fs.readFile(options.source);
  const current = await fs.readFile(target).catch(() => null);
  if (current?.equals(source)) return target;
  await fs.mkdir(folder, { recursive: true });
  // Through a second file: an assistant starting the server now never reads half of it.
  const temp = `${target}.${process.pid}.tmp`;
  await fs.writeFile(temp, source);
  await fs.rename(temp, target);
  return target;
}

/**
 * The AppImage this very program runs from. A program started by another
 * AppImage inherits its variables: they count only when the program is inside
 * the folder they name.
 */
export function ownAppImage({ env, execPath }: { env: NodeJS.ProcessEnv; execPath: string }): string | undefined {
  if (!env.APPDIR) return undefined;
  let folder = env.APPDIR;
  try {
    // The temporary folder may be a link; the program's own path never holds one.
    folder = realpathSync(folder);
  } catch {
    // The folder of another program, already closed.
  }
  return execPath.startsWith(`${folder}/`) ? env.APPIMAGE : undefined;
}

export async function assistantLaunch(options: AssistantServerOptions, vaultRoot: string): Promise<AssistantLaunch> {
  return {
    command: options.appImage ?? options.execPath,
    args: [await installAssistantServer(options), '--vault', vaultRoot, ...(options.appImage ? APPIMAGE_ARGUMENTS : [])],
    env: { ELECTRON_RUN_AS_NODE: '1', DOKU_DATA_DIR: options.dataDir },
  };
}
