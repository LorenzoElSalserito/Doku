/**
 * A static website of the vault (PRD V2.18): one page per note, at the
 * note's path with `.html`, so pictures and files keep their relative links.
 * Links between notes become links between pages; every page knows the
 * pages that link to it; the files the pages use are listed for copying.
 *
 * Pure: the notes arrive printable (embeds expanded, queries resolved), the
 * other files through a `FileCatalog`.
 */
import { applyTextEdits, type TextEdit } from '../links/rename';
import { createLinkCatalog, isNoteLink, resolveLink } from '../links/resolve';
import { linkSpanAt } from '../links/spans';
import { noteBody } from '../markdown/frontmatter';
import { parseNote } from '../markdown/parse';
import { escapeDestinationPath } from '../links/destination';
import { joinVaultPath, vaultPathDirname } from '../vault/paths';
import { normalizeNoteLinks, type FileCatalog } from './markdown';

export interface SiteSource {
  path: string;
  title: string;
  aliases?: readonly string[];
  tags?: readonly string[];
  content: string;
}

export interface SitePage {
  path: string;
  /** Where the page is written, relative to the site folder. */
  htmlPath: string;
  title: string;
  tags: readonly string[];
  /** The note with its links pointing at pages and files of the site. */
  markdown: string;
  /** Pages that link here, by title. */
  backlinks: { htmlPath: string; title: string }[];
}

export interface SitePlan {
  pages: SitePage[];
  /** Vault paths of the files the pages show or link to. */
  attachments: string[];
}

const NOTE_EXTENSION = /\.(md|markdown|mdown)$/i;
const EXTERNAL = /^[A-Za-z][A-Za-z0-9+.-]*:|^\/|^#/;
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/**
 * `sources` become pages; `reserved` are the paths the site writes itself
 * (its `index.html`), which no page takes.
 */
export function planSite(sources: readonly SiteSource[], files: FileCatalog, reserved: readonly string[] = ['index.html']): SitePlan {
  const catalog = createLinkCatalog(sources);
  const htmlPaths = new Map<string, string>();
  const taken = new Set(reserved.map((path) => path.toLowerCase()));
  for (const source of sources) {
    const base = source.path.replace(NOTE_EXTENSION, '');
    let html = `${base}.html`;
    for (let n = 2; taken.has(html.toLowerCase()); n += 1) html = `${base} (${n}).html`;
    taken.add(html.toLowerCase());
    htmlPaths.set(source.path, html);
  }

  const backlinks = new Map<string, Set<string>>();
  const attachments = new Set<string>();
  const pages = sources.map((source): SitePage => {
    // The properties are the note's data, not its text: the page shows the body.
    const body = withoutTitle(noteBody(source.content.replace(/\r\n?/g, '\n')), source.title);
    for (const link of parseNote(source.path, body).links) {
      const resolved = resolveLink(link, source.path, catalog);
      if (resolved.status !== 'resolved' || resolved.path === source.path || !htmlPaths.has(resolved.path)) continue;
      const set = backlinks.get(resolved.path) ?? new Set<string>();
      set.add(source.path);
      backlinks.set(resolved.path, set);
    }
    const relative = normalizeNoteLinks(source.path, body, { style: 'relative', catalog, files });
    return {
      path: source.path,
      htmlPath: htmlPaths.get(source.path)!,
      title: source.title,
      tags: source.tags ?? [],
      markdown: toPages(source.path, relative, { catalog, htmlPaths, files, taken }, attachments),
      backlinks: [],
    };
  });

  const titles = new Map(sources.map((source) => [source.path, source.title]));
  for (const page of pages) {
    page.backlinks = [...(backlinks.get(page.path) ?? [])]
      .map((path) => ({ htmlPath: htmlPaths.get(path)!, title: titles.get(path)! }))
      .sort((a, b) => collator.compare(a.title, b.title));
  }
  return { pages, attachments: [...attachments].sort() };
}

/** Markdown links to notes of the site point at their pages; links to files are noted for copying. */
function toPages(
  path: string,
  text: string,
  site: {
    catalog: ReturnType<typeof createLinkCatalog>;
    htmlPaths: ReadonlyMap<string, string>;
    files: FileCatalog;
    /** Paths the site writes, lower case. */
    taken: ReadonlySet<string>;
  },
  attachments: Set<string>,
): string {
  const lines = text.split('\n');
  const edits: TextEdit[] = [];
  for (const link of parseNote(path, text).links) {
    if (link.kind === 'blockRef' || link.kind === 'wiki') continue;
    const lineText = lines[link.line] ?? '';
    const span = linkSpanAt(lineText, link);
    if (!span || span.syntax !== 'paren' || EXTERNAL.test(link.target)) continue;
    if (isNoteLink(link)) {
      const resolved = resolveLink({ kind: 'markdown', target: link.target }, path, site.catalog);
      if (resolved.status !== 'resolved' || !site.htmlPaths.has(resolved.path)) continue;
      const written = lineText.slice(span.targetStart, span.targetEnd);
      const own = site.htmlPaths.get(resolved.path)!.split('/').pop()!;
      const folder = written.includes('/') ? written.slice(0, written.lastIndexOf('/') + 1) : '';
      const name = span.angle ? escapeDestinationPath(own) : encodeURIComponent(own).replace(/\(/g, '%28').replace(/\)/g, '%29');
      edits.push({ line: link.line, start: span.targetStart, end: span.targetEnd, text: `${folder}${name}` });
      continue;
    }
    const file = joinVaultPath(vaultPathDirname(path), link.target);
    // A file of the vault the site would overwrite with a page or its own files is left out.
    if (file && site.files.has(file) && !site.taken.has(file.toLowerCase())) attachments.add(file);
  }
  return applyTextEdits(text, edits);
}

/** The page prints the title itself: a first `# Title` of the note is not repeated. */
function withoutTitle(text: string, title: string): string {
  const lines = text.split('\n');
  const first = lines.findIndex((line) => line.trim() !== '');
  const heading = first >= 0 ? /^ {0,3}#[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/.exec(lines[first]!) : null;
  if (!heading || heading[1]!.trim().toLowerCase() !== title.trim().toLowerCase()) return text;
  return lines.slice(first + 1).join('\n').replace(/^\n+/, '');
}
