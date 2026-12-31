/**
 * Owns: what a session log may say about a person's documents. Its last lines
 *   go into the bug report, so it carries no text, no title and no file name.
 * Exposes: `createLogRedactor`, `OwnFolder`, `consoleKind`.
 *
 * Text, titles and secrets are replaced by their length. A path inside one of
 * Doku's own folders keeps its end (`<app>/dist/main/index.js`); any other path,
 * and the bare name of a file, becomes a code (`…/3fa9c1d2.md`), the same for the
 * same file within a session. Of a web address only the site stays.
 */
import { createHash, randomBytes } from 'node:crypto';
import { posix } from 'node:path';

export interface OwnFolder {
  name: string;
  dir: string;
  /** Only the entries whose path from `dir` matches are Doku's; the rest may be a person's, even inside a wider folder of Doku. */
  only?: RegExp;
}

const PRIVATE_KEY = /content|body|raw|text|password|token|secret|title/i;
/** A name, or a path with no root: nothing in the value says that it is a file's. */
const FILE_KEY = /^(?:file|fileName|name)$|path$/i;
const ERROR_NAME = /^\w*(?:Error|Exception)$/;
/** The slash of a closing tag starts no path. */
const ABSOLUTE = String.raw`(?:file:\/{2,}|[A-Za-z]:[\\/]+|\\{2,}|\/(?![\w-]+>))(?=[^\s/\\])`;
/** As Node writes it in an error; up to the last quote of the line, because a name may hold one. */
const QUOTED = new RegExp(`(['"\`])(${ABSOLUTE}[^\\n]*)\\1`, 'g');
/** A line of a stack: the code of the app, not a document. */
const STACK_FRAME = new RegExp(`(?<=^\\s*at\\b[^\\n]*[\\s(])(${ABSOLUTE}[^\\n]*?)(:\\d+:\\d+)`, 'gm');
const WHOLE = new RegExp(`^(?:${ABSOLUTE}|//(?=[^\\s/]))[^\\n]*$`);
/** Something follows the first path: a second one, or the end of a quoted name. */
const MORE_THAN_ONE = new RegExp(`['"\`]|(?:[\\s,;=]|(?<=\\w{2}):)${ABSOLUTE}`);
const ADDRESS = /\b([a-z][a-z\d+.-]+):\/\/([^\s"`<>]+)/gi;
/** Longer than any message or stack worth keeping: what is over is left out. */
const MAX_TEXT = 20_000;
/** V8 quotes the text it could not read. */
const JSON_ERROR = /(?:\.\.\.)?"[\s\S]*" ?(?:\.\.\.)? is not valid JSON/;

export function createLogRedactor(ownFolders: readonly OwnFolder[]): (value: unknown) => unknown {
  const salt = randomBytes(8);
  const own = ownFolders
    .filter(({ dir }) => dir.length > 1)
    .map((folder) => ({ ...folder, dir: normalize(folder.dir).replace(/\/$/, '') }))
    .sort((a, b) => b.dir.length - a.dir.length);
  /** A path starts anywhere but inside a word, an address, or what this redactor has already written. */
  const written = own.map(({ name }) => `<${name}>`).join('|') || '…';
  const barePath = new RegExp(`(?<![\\w/\\\\…]|${written})${ABSOLUTE}[^\\n]*`, 'g');

  const shorten = (path: string): string => {
    const clean = normalize(path.startsWith('file://') ? decodeFileUrl(path) : path);
    const folder = MORE_THAN_ONE.test(path) ? undefined : own.find(({ dir }) => clean === dir || clean.startsWith(`${dir}/`));
    if (folder) {
      const inside = clean.slice(folder.dir.length + 1);
      if (!inside) return `<${folder.name}>`;
      if (!folder.only || folder.only.test(inside)) return `<${folder.name}>/${inside}`;
    }
    const extension = posix.extname(clean);
    const code = createHash('sha256').update(salt).update(clean).digest('hex').slice(0, 8);
    return `…/${code}${/^\.\w{1,8}$/.test(extension) ? extension : ''}`;
  };

  /** Without quotes nothing says where a path ends: one of Doku's ends at the first space, a person's takes the line. */
  const bare = (text: string): string => {
    let said = '';
    let from = 0;
    for (;;) {
      barePath.lastIndex = from;
      const found = barePath.exec(text);
      if (!found) return said + text.slice(from);
      const first = found[0].match(/^\S+/)![0];
      const short = shorten(first);
      const path = short.startsWith('<') ? first : found[0];
      said += text.slice(from, found.index) + (path === first ? short : shorten(path));
      from = found.index + path.length;
    }
  };

  const inText = (text: string): string =>
    WHOLE.test(text) && !MORE_THAN_ONE.test(text) && !/:\d+:\d+\)?$/.test(text)
      ? shorten(text)
      : bare(
          (text.includes(' is not valid JSON') ? text.replace(JSON_ERROR, '… is not valid JSON') : text)
            .replace(ADDRESS, siteOnly)
            .replace(QUOTED, (_, quote: string, path: string) => `${quote}${shorten(path)}${quote}`)
            .replace(STACK_FRAME, (_, path: string, place: string) => `${codeFile(shorten(path), path)}${place}`),
        );

  const redact = (value: unknown, within: readonly object[] = []): unknown => {
    if (typeof value === 'string') return inText(value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}…` : value);
    if (!value || typeof value !== 'object') return value;
    if (within.includes(value)) return '…';
    const inside = [...within, value];
    if (Array.isArray(value)) return value.map((item) => redact(item, inside));
    if (value instanceof Error) return redact({ name: value.name, message: value.message, stack: value.stack });
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => {
        if (PRIVATE_KEY.test(key)) return [key, summarize(item)];
        const isFile = typeof item === 'string' && item !== '' && FILE_KEY.test(key) && !ERROR_NAME.test(item);
        return [key, isFile ? shorten(item) : redact(item, inside)];
      }),
    );
  };
  return (value) => redact(value);
}

/** What the browser itself writes on the console, always with these words: a formula can print any other, `Loading the` included. */
const BROWSER_SAYS =
  /^(?:Unable to preventDefault inside passive event listener|Loading the (?:image|script|stylesheet|font)|Refused to (?:load|execute|apply|connect|display|frame)|Failed to load resource|ResizeObserver loop (?:completed|limit)|Uncaught (?:\(in promise\) )?(?:Eval|Range|Reference|Syntax|Type|URI|Aggregate)?Error)\b/;

/**
 * The kind of a message on the console of a window. Nothing else of it is kept:
 * the libraries that draw formulas, diagrams and pictures write there pieces
 * of the note they are reading. Its level, file and line say the rest.
 */
export function consoleKind(message: string): string {
  return BROWSER_SAYS.exec(message)?.[0] ?? '…';
}

/** One spelling for a path: `/` only, none doubled, no `..`. */
const normalize = (path: string): string => posix.normalize(path.replace(/\\/g, '/'));

/** The site of a web address, without the name and password it may carry; of any other address only its kind. */
function siteOnly(address: string, scheme: string, rest: string): string {
  if (/^file$/i.test(scheme)) return address;
  const end = rest.match(/[)\]'.,;:]*$/)![0];
  const [authority, ...page] = rest.slice(0, rest.length - end.length).split(/(?=[/?#])/);
  const site = authority!.split('@').pop()!;
  if (/^localhost\b/.test(site)) return address;
  return /^https?$/i.test(scheme) ? `${scheme}://${site}${page.length ? '/…' : ''}${end}` : `${scheme}://…${end}`;
}

/** Without what follows `#` or `?`: a link to a heading leaves there its title. In a file name they are `%23` and `%3F`. */
function decodeFileUrl(url: string): string {
  const path = url.split(/[?#]/)[0]!.replace(/^file:\/\/(?=\/)/, '').replace(/^\/(?=[A-Za-z]:)/, '');
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

/** A frame outside Doku's folders keeps the name of its source file: without it the stack says nothing. */
function codeFile(shortened: string, path: string): string {
  const name = posix.basename(normalize(path));
  return shortened.startsWith('…') && /\.[cm]?[jt]sx?$/.test(name) ? `…/${name}` : shortened;
}

function summarize(value: unknown): unknown {
  return typeof value === 'string'
    ? { redacted: true, length: value.length }
    : { redacted: true, type: Array.isArray(value) ? 'array' : typeof value };
}
