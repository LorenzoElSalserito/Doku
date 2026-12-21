import type { WebContents } from 'electron';

/**
 * The paths a window has chosen in a system dialog, by purpose. A channel that writes or reads
 * a folder takes only one of these, never a path the window makes up: a window that has gone
 * wrong cannot point an import or an export at any folder of the computer.
 */
export class PickedPaths<Purpose extends string> {
  private readonly picked = new WeakMap<WebContents, Map<Purpose, Set<string>>>();

  remember(sender: WebContents, purpose: Purpose, path: string | null): string | null {
    if (path === null) return null;
    let byPurpose = this.picked.get(sender);
    if (!byPurpose) this.picked.set(sender, (byPurpose = new Map()));
    const paths = byPurpose.get(purpose) ?? new Set<string>();
    paths.add(path);
    byPurpose.set(purpose, paths);
    return path;
  }

  has(sender: WebContents, purpose: Purpose, path: string): boolean {
    return this.picked.get(sender)?.get(purpose)?.has(path) ?? false;
  }
}
