import { isMarkdownPath, noteTitleFromPath, vaultPathBasename, vaultPathDirname } from '../vault/paths';
import { rebaseMarkdownLinks } from './links';
import { PathAllocator, safeSegment } from './names';
import { emptyReport, reportIssue, type ImportEntry, type ImportFile, type ImportPlan, type ImportReport, isSystemFile } from './types';

/**
 * Notion exports, "Markdown & CSV" (PRD V2.19): the id Notion adds to every name
 * (`Page 0123…cdef.md`) is taken off, links between pages are written for the new names, and each
 * database becomes a folder of notes, one per row, its columns as properties, plus a note that
 * shows the rows in a table (`doku-query`).
 */

const NOTION_ID = / ?[0-9a-f]{32}(?=$|\.[^./]+$|_all\.csv$)/i;

/** A name without Notion's id (`Tasks 0123…cdef.csv` → `Tasks.csv`, `Tasks 0123…_all.csv` → `Tasks.csv`). */
export function cleanNotionName(segment: string): string {
  return segment.replace(NOTION_ID, '').replace(/_all\.csv$/i, '.csv');
}

/** RFC 4180 CSV: quoted fields, doubled quotes, line breaks inside quotes, a leading BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i++) {
    const c = source[i]!;
    if (quoted) {
      if (c === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
      continue;
    }
    if (c === '"' && field === '') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && source[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((cell) => cell !== ''));
}

/** A column name as a Doku property key: lower case, words joined by `-`. */
export function propertyKey(header: string, index: number): string {
  const key = header
    .normalize('NFC')
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}\p{M}\-./?!]/gu, '')
    .replace(/^[^\p{L}\p{N}]+/u, '');
  return key === '' ? `property-${index + 1}` : key;
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/** A Notion date (`December 19, 2026`, `2026/12/19`, with an optional time) as ISO, or null. */
export function notionDate(value: string): string | null {
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = /\s+(\d{1,2}):(\d{2})(?:\s*([AP]M))?(?:\s*\(?[A-Z]{2,5}\)?)?$/i.exec(value);
  const datePart = time ? value.slice(0, time.index) : value;
  let y = 0;
  let m = 0;
  let d = 0;
  const named = /^([A-Za-z]+) (\d{1,2}), (\d{4})$/.exec(datePart.trim());
  const slashed = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(datePart.trim());
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart.trim());
  if (named) {
    m = MONTHS.indexOf(named[1]!.toLowerCase()) + 1;
    d = Number(named[2]);
    y = Number(named[3]);
  } else if (slashed || iso) {
    const parts = (slashed ?? iso)!;
    y = Number(parts[1]);
    m = Number(parts[2]);
    d = Number(parts[3]);
  } else return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = `${y}-${pad(m)}-${pad(d)}`;
  if (!time) return date;
  let hours = Number(time[1]);
  const pm = time[3]?.toUpperCase() === 'PM';
  if (time[3]) hours = (hours % 12) + (pm ? 12 : 0);
  return `${date}T${pad(hours)}:${time[2]}`;
}

type Column = { header: string; key: string; type: 'title' | 'boolean' | 'number' | 'date' | 'links' | 'list' | 'text' };

const LIST_COLUMNS = new Set(['tags', 'tag', 'labels', 'categories', 'category']);
/** `Page A (Page%20A%20hex.md)` or `Page A (https://www.notion.so/…)`: a relation or a link to a page. */
const RELATION = /([^,()]+?) \(((?:[^()]|\([^()]*\))+)\)/g;

function columnTypes(headers: string[], rows: string[][]): Column[] {
  return headers.map((header, index) => {
    const key = propertyKey(header, index);
    if (index === 0) return { header, key, type: 'title' };
    const values = rows.map((row) => (row[index] ?? '').trim()).filter((value) => value !== '');
    const all = (test: (value: string) => boolean) => values.length > 0 && values.every(test);
    if (all((value) => value === 'Yes' || value === 'No')) return { header, key, type: 'boolean' };
    if (all((value) => /^-?\d+(?:\.\d+)?$/.test(value))) return { header, key, type: 'number' };
    if (all((value) => notionDate(value) !== null)) return { header, key, type: 'date' };
    if (all((value) => new RegExp(`^(?:${RELATION.source})(?:, ${RELATION.source})*$`).test(value))) return { header, key, type: 'links' };
    if (LIST_COLUMNS.has(key)) return { header, key, type: 'list' };
    return { header, key, type: 'text' };
  });
}

const quote = (value: string) => JSON.stringify(value);

/** Front matter lines for a row: one property per column but the title. */
function frontMatter(columns: Column[], row: string[], titleOf: (target: string, label: string) => string): string[] {
  const lines: string[] = [];
  columns.forEach((column, index) => {
    if (column.type === 'title') return;
    const value = (row[index] ?? '').trim();
    if (value === '') return;
    switch (column.type) {
      case 'boolean':
        lines.push(`${column.key}: ${value === 'Yes'}`);
        break;
      case 'number':
        lines.push(`${column.key}: ${value}`);
        break;
      case 'date':
        lines.push(`${column.key}: ${notionDate(value)}`);
        break;
      case 'links': {
        const links = [...value.matchAll(RELATION)].map((m) => quote(`[[${titleOf(m[2]!.trim(), m[1]!.trim())}]]`));
        lines.push(`${column.key}:`, ...links.map((link) => `  - ${link}`));
        break;
      }
      case 'list':
        lines.push(`${column.key}:`, ...value.split(/,\s*/).filter(Boolean).map((item) => `  - ${quote(item)}`));
        break;
      default:
        lines.push(`${column.key}: ${quote(value)}`);
    }
  });
  return lines;
}

/** A row page's text without the `# Title` heading's property lines Notion writes under it (the columns, now in the front matter). */
function withoutPropertyLines(text: string, headers: Set<string>): string {
  const lines = text.split('\n');
  let i = 0;
  if (lines[i]?.startsWith('# ')) i++;
  while (lines[i] === '') i++;
  const start = i;
  while (i < lines.length) {
    const m = /^([^:]+): /.exec(lines[i]!) ?? /^([^:]+):$/.exec(lines[i]!);
    if (!m || !headers.has(m[1]!.trim())) break;
    i++;
  }
  if (i === start) return text;
  while (lines[i] === '') i++;
  return [...lines.slice(0, start), ...lines.slice(i)].join('\n');
}

/** The entries of one Notion archive, without the `Export-…` folder some exports put everything in. */
function unwrap(entries: readonly ImportEntry[]): ImportEntry[] {
  const tops = new Set(entries.map((entry) => entry.path.split('/')[0]));
  if (tops.size !== 1 || !entries.every((entry) => entry.path.includes('/'))) return [...entries];
  const [top] = tops;
  if (!/^Export-[0-9a-f-]+$/i.test(top!)) return [...entries];
  return entries.map((entry) => ({ ...entry, path: entry.path.slice(top!.length + 1) }));
}

export function planNotionImport(input: readonly ImportEntry[]): ImportPlan {
  const report: ImportReport = emptyReport('notion');
  // Notion never writes hidden folders: one in an archive (`.doku`, `.git`) is left out, never seeded into the vault.
  const hidden = new Set<string>();
  const entries = unwrap(input).filter((entry) => {
    const segments = entry.path.split('/');
    const dotted = segments.slice(0, -1).findIndex((segment) => segment.startsWith('.'));
    if (dotted >= 0) {
      const folder = segments.slice(0, dotted + 1).join('/');
      if (!hidden.has(folder)) reportIssue(report, 'skipped', { code: 'app-file-skipped', path: folder });
      hidden.add(folder);
      return false;
    }
    return !isSystemFile(entry.path);
  });
  const allocator = new PathAllocator();
  const clean = (path: string) => path.split('/').map((segment) => safeSegment(cleanNotionName(segment))).join('/');

  // Databases: the `_all.csv` when there is one (every row, not one view's).
  const csvs = new Map<string, ImportEntry>();
  for (const entry of entries) {
    if (!/\.csv$/i.test(entry.path)) continue;
    const key = clean(entry.path).toLowerCase();
    if (!csvs.has(key) || /_all\.csv$/i.test(entry.path)) csvs.set(key, entry);
  }
  const dropped = new Set(entries.filter((entry) => /\.csv$/i.test(entry.path) && csvs.get(clean(entry.path).toLowerCase()) !== entry).map((entry) => entry.path));

  const moves = new Map<string, string>();
  const allocate = (source: string, wanted: string) => {
    const path = allocator.allocate(wanted);
    if (path !== wanted) reportIssue(report, 'warnings', { code: 'renamed', path: source, detail: path });
    moves.set(source, path);
    return path;
  };
  for (const entry of entries) {
    if (dropped.has(entry.path)) continue;
    const cleaned = clean(entry.path);
    allocate(entry.path, /\.csv$/i.test(entry.path) ? cleaned.replace(/\.csv$/i, '.md') : cleaned);
  }
  // The `.csv` of a view points at the database note too.
  for (const path of dropped) moves.set(path, moves.get(csvs.get(clean(path).toLowerCase())!.path)!);
  // A database that cannot be read, or has no columns, gets no note: links to it stay as written.
  const tables = new Map<string, string[][]>();
  for (const csv of csvs.values()) {
    const table = csv.text === undefined ? [] : parseCsv(csv.text);
    if (table[0]?.some((header) => header.trim() !== '')) {
      tables.set(csv.path, table);
      continue;
    }
    const note = moves.get(csv.path);
    for (const [source, path] of moves) if (path === note) moves.delete(source);
  }

  // A relation names its page by file (`Page%20A%200123….md`, maybe with a folder): found by file name.
  const byFileName = new Map<string, string>();
  for (const [source, path] of moves) byFileName.set(vaultPathBasename(source).toLowerCase(), path);
  const titleOfTarget = (target: string, label: string): string => {
    let decoded = target;
    try {
      decoded = decodeURIComponent(target);
    } catch {
      // keep it
    }
    const path = byFileName.get(vaultPathBasename(decoded).toLowerCase());
    return path ? noteTitleFromPath(path) : safeSegment(cleanNotionName(label));
  };

  const files: ImportFile[] = [];
  const rowPages = new Set<string>();
  for (const csv of csvs.values()) {
    const table = tables.get(csv.path);
    if (!table) {
      if (csv.text === undefined) reportIssue(report, 'skipped', { code: 'unreadable', path: csv.path });
      continue;
    }
    const [headers = [], ...rows] = table;
    const columns = columnTypes(headers, rows);
    const notePath = moves.get(csv.path)!;
    // The row pages Notion wrote, in the database's folder, by title.
    const sourceFolder = csv.path.replace(/(?:_all)?\.csv$/i, '');
    const pages = entries.filter((entry) => isMarkdownPath(entry.path) && vaultPathDirname(entry.path) === sourceFolder);
    // Where the rows are in the new vault (the database note may have had to change its name).
    const folder = pages.length > 0 ? vaultPathDirname(moves.get(pages[0]!.path)!) : clean(sourceFolder);
    const byTitle = new Map<string, ImportEntry[]>();
    for (const page of pages) {
      const title = cleanNotionName(noteTitleFromPath(page.path)).toLowerCase();
      byTitle.set(title, [...(byTitle.get(title) ?? []), page]);
    }
    const headerSet = new Set(headers.map((header) => header.trim()));
    for (const row of rows) {
      const title = (row[0] ?? '').trim() || 'Untitled';
      const page = byTitle.get(safeSegment(title).toLowerCase())?.shift() ?? byTitle.get(title.toLowerCase())?.shift();
      const properties = frontMatter(columns, row, titleOfTarget);
      const head = properties.length > 0 ? `---\n${properties.join('\n')}\n---\n` : '';
      if (page) {
        rowPages.add(page.path);
        const path = moves.get(page.path)!;
        const body = page.text === undefined ? '' : rebaseMarkdownLinks(withoutPropertyLines(page.text, headerSet), page.path, path, (source) => moves.get(source) ?? null);
        files.push({ path, content: `${head}${body}` });
      } else {
        const path = allocator.allocate(`${folder}/${safeSegment(title)}.md`);
        reportIssue(report, 'warnings', { code: 'row-without-page', path: csv.path, detail: title });
        files.push({ path, content: `${head}# ${title}\n` });
      }
      report.notes++;
    }
    const where = `  - path startswith ${quote(`${folder}/`)}`;
    const shown = columns.filter((column) => column.type !== 'title').slice(0, 8).map((column) => column.key);
    const name = noteTitleFromPath(notePath);
    files.push({
      path: notePath,
      content: `# ${name}\n\n\`\`\`doku-query\nfrom: notes\nwhere:\n${where}\nview: table\ncolumns: [${['title', ...shown].join(', ')}]\n\`\`\`\n`,
    });
    report.notes++;
    report.databases++;
  }

  for (const entry of entries) {
    if (/\.csv$/i.test(entry.path) || rowPages.has(entry.path)) continue;
    const path = moves.get(entry.path)!;
    if (!isMarkdownPath(entry.path)) {
      files.push({ path, from: entry.path });
      report.attachments++;
      continue;
    }
    if (entry.text === undefined) {
      reportIssue(report, 'skipped', { code: 'unreadable', path: entry.path });
      continue;
    }
    files.push({ path, content: rebaseMarkdownLinks(entry.text, entry.path, path, (source) => moves.get(source) ?? null) });
    report.notes++;
  }
  return { files, report };
}
