import { placePictures } from '@doku/domain';
import { extractLinkTargets } from '../links/linkSyntax.js';
import { toFileUrl } from '../workspace/fileUrl.js';

/**
 * The note as the PDF export receives it: its pictures point at their files on disk, the
 * ones the preview shows, because the export renders the note from a folder of its own.
 * `![[picture.png]]` is found by the index, as the preview finds it; a relative picture is
 * read from the note's folder on disk, as the preview's URL reads it. Without a path the text
 * is unchanged.
 */
export async function withNotePictures(
  content: string,
  documentPath: string | undefined,
  vault: { root: string; notePath: string } | null,
): Promise<string> {
  const notePath = documentPath?.replace(/\\/g, '/');
  if (!notePath) return content;
  const embedded = vault ? await embeddedPictures(content, vault) : new Map<string, string>();
  return placePictures(vault?.notePath ?? notePath, content, {
    embedded: (target) => embedded.get(target) ?? null,
    relative: (target) => besideNote(notePath, target),
  });
}

/** Where the vault has each picture the note embeds with `![[…]]`; asks the index only when there are some. */
async function embeddedPictures(content: string, vault: { root: string; notePath: string }): Promise<Map<string, string>> {
  const links = extractLinkTargets(content).filter((link) => link.kind === 'embed');
  if (links.length === 0) return new Map();
  const answers = await window.doku.index.resolveLinks({ from: vault.notePath, links }).catch(() => []);
  const root = vault.root.replace(/\\/g, '/').replace(/\/+$/, '');
  const found = new Map<string, string>();
  links.forEach((link, index) => {
    const answer = answers[index];
    if (answer?.status === 'resolved') found.set(link.target, `${root}/${answer.path}`);
  });
  return found;
}

/** The file `target` names relative to the note at `notePath`, on disk: what the preview's URL loads. */
export function besideNote(notePath: string, target: string): string | null {
  try {
    const written = encodeURI(target).replace(/#/g, '%23').replace(/\?/g, '%3F');
    const path = decodeURIComponent(new URL(written, toFileUrl(notePath)).pathname);
    // `file:///C:/…` has the path `/C:/…`: a Windows path starts at the drive.
    return /^\/[A-Za-z]:\//.test(path) ? path.slice(1) : path;
  } catch {
    return null;
  }
}
