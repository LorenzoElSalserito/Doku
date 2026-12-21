/**
 * Link destinations as Markdown writes them: a file path that readers
 * (Doku, other editors, browsers) take back to the same file.
 */

/** `%`, `#` and `?` would be read as an escape, a heading and a query: they are written encoded. */
export function escapeDestinationPath(path: string): string {
  return path.replace(/%/g, '%25').replace(/#/g, '%23').replace(/\?/g, '%3F');
}

/** A destination written for `path` (vault-relative, from the note's folder) with `fragment`. */
export function writeDestination(path: string, fragment: string | null): string {
  const hash = fragment ? `#${fragment}` : '';
  if (/[\s()<>]/.test(path)) {
    // Angle brackets hold spaces and parentheses as they are; they cannot hold `<`, `>` or a line break.
    if (!/[<>\n]/.test(path)) return `<${escapeDestinationPath(path)}${hash}>`;
    return `${path.split('/').map((segment) => (segment === '..' ? segment : encodeURIComponent(segment))).join('/')}${hash}`;
  }
  return `${escapeDestinationPath(path)}${hash}`;
}
