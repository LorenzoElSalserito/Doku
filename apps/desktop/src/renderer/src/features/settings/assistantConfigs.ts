/** Ready-to-paste configurations that let an AI assistant start Doku's server for one vault (`name`: `assistantServerName`). */
import type { AssistantLaunch, Platform } from '@doku/application';

export type AssistantFormat = 'claude' | 'codex' | 'json';

export interface NamedVault {
  rootPath: string;
  name: string;
}

const slugOf = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-|-$/g, '');

/** Six characters that tell one path from another (FNV-1a). */
function pathMark(path: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < path.length; index += 1) hash = Math.imul(hash ^ path.charCodeAt(index), 0x01000193) >>> 0;
  return hash.toString(36).padStart(7, '0').slice(-6);
}

/**
 * Name of the server in the assistant: one per vault, with the characters every assistant accepts.
 * A second server with the same name would take the place of the first, so a vault whose name says
 * nothing in those characters, or is also the name of one of `others`, is told by its path too.
 */
export function assistantServerName({ rootPath, name }: NamedVault, others: readonly NamedVault[] = []): string {
  const slug = slugOf(name);
  const shared = others.some((vault) => vault.rootPath !== rootPath && slugOf(vault.name) === slug);
  return ['doku', slug, slug && !shared ? '' : pathMark(rootPath)].filter(Boolean).join('-');
}

/** One word of a terminal command. */
function shellWord(word: string, platform: Platform): string {
  if (/^[\w@%+=:,./-]+$/.test(word)) return word;
  if (platform !== 'win32') return `'${word.replace(/'/g, `'\\''`)}'`;
  // Windows paths never contain a double quote. A backslash before the closing one would escape
  // it, and PowerShell reads `$` and the backtick inside double quotes.
  const path = word.replace(/\\+$/, '$&$&');
  return /[$`]/.test(path) ? `'${path.replace(/'/g, "''")}'` : `"${path}"`;
}

export function assistantConfig(
  format: AssistantFormat,
  name: string,
  { command, args, env }: AssistantLaunch,
  platform: Platform,
): string {
  if (format === 'claude') {
    const variables = Object.entries(env).flatMap(([key, value]) => ['-e', `${key}=${value}`]);
    return ['claude', 'mcp', 'add', '--scope', 'user', name, ...variables, '--', command, ...args]
      .map((word) => shellWord(word, platform))
      .join(' ');
  }
  if (format === 'codex') {
    // A TOML basic string is written like a JSON one.
    const pairs = Object.entries(env).map(([key, value]) => `${key} = ${JSON.stringify(value)}`);
    return [
      `[mcp_servers.${name}]`,
      `command = ${JSON.stringify(command)}`,
      `args = [${args.map((arg) => JSON.stringify(arg)).join(', ')}]`,
      `env = { ${pairs.join(', ')} }`,
    ].join('\n');
  }
  return JSON.stringify({ mcpServers: { [name]: { command, args, env } } }, null, 2);
}
