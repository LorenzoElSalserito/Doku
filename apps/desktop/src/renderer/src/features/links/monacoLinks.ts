/**
 * Note links in Monaco (PRD V2.5.2; PLAN K2.2):
 * - completion after `[[` (titles and aliases), `((` (blocks with an id),
 *   `#` (tags) and `::` (property keys), with the closing brackets handled;
 * - decorations: resolved links underlined, missing ones dashed and muted,
 *   ambiguous ones dotted, `((id))` followed by the block text;
 * - Ctrl/Cmd+click follows a link.
 * Decorations only use inline classes and injected text, so wrapping and the
 * locked horizontal scroll stay as in v1.
 */
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import type { NoteSummary } from '@doku/application';
import { isBlockId, noteHrefTarget, parseWikiInner, type WrittenLink } from './linkSyntax.js';
import type { LinkStatus } from './previewLinks.js';

export interface EditorLinkSource {
  /** Vault path of the edited note (completion and resolution are relative to it). */
  notePath: string;
  statusOf: (link: Pick<WrittenLink, 'kind' | 'target'>) => LinkStatus;
  /** `newPane` with Shift: beside the open note. */
  activate: (link: WrittenLink, options: { newPane: boolean }) => void;
  /** Text of block `id`, when known, shown after `((id))`. */
  blockText: (id: string) => string | undefined;
  labels: { aliasOf: string; block: string; followHint: string; missing: string };
}

interface FoundLink {
  link: WrittenLink;
  range: monaco.IRange;
}

const sources = new WeakMap<monaco.editor.ITextModel, EditorLinkSource>();
let providerRegistered = false;

/** Note list for `[[` completion, refreshed when the vault changes. */
let noteCache: { at: number; notes: NoteSummary[] } | null = null;
const NOTE_CACHE_MS = 5000;

async function vaultNotes(): Promise<NoteSummary[]> {
  if (noteCache && Date.now() - noteCache.at < NOTE_CACHE_MS) return noteCache.notes;
  const notes: NoteSummary[] = [];
  for (let offset = 0; offset < 20000; offset += 1000) {
    const page = await window.doku.index.listNotes({ limit: 1000, offset }).catch(() => []);
    notes.push(...page);
    if (page.length < 1000) break;
  }
  noteCache = { at: Date.now(), notes };
  return notes;
}

/** Forgets cached completion data (after a change in the vault). */
export function invalidateLinkCompletion(): void {
  noteCache = null;
}

function registerProvider(): void {
  if (providerRegistered) return;
  providerRegistered = true;
  monaco.languages.registerCompletionItemProvider('markdown', {
    triggerCharacters: ['[', '(', '#', ':'],
    provideCompletionItems: async (model, position) => {
      const source = sources.get(model);
      if (!source) return { suggestions: [] };
      const line = model.getLineContent(position.lineNumber);
      const before = line.slice(0, position.column - 1);
      const after = line.slice(position.column - 1);

      const wiki = /\[\[([^\][|#]*)$/.exec(before);
      if (wiki) return { suggestions: await noteSuggestions(wiki[1]!, position, after, source) };

      const ref = /\(\(([A-Za-z0-9_-]*)$/.exec(before);
      if (ref) return { suggestions: await blockSuggestions(ref[1]!, position, after, source) };

      const tag = /(?:^|\s)#([\p{L}\p{N}_\-/]*)$/u.exec(before);
      if (tag) return { suggestions: await tagSuggestions(tag[1]!, position) };

      const property = /^(\s*(?:[-*+]\s+)?)::$/.exec(before);
      if (property) return { suggestions: await propertySuggestions(position, property[1]!.length) };

      return { suggestions: [] };
    },
  });
}

function rangeBack(position: monaco.Position, length: number): monaco.IRange {
  return {
    startLineNumber: position.lineNumber,
    endLineNumber: position.lineNumber,
    startColumn: position.column - length,
    endColumn: position.column,
  };
}

async function noteSuggestions(
  query: string,
  position: monaco.Position,
  after: string,
  source: EditorLinkSource,
): Promise<monaco.languages.CompletionItem[]> {
  const notes = await vaultNotes();
  const closing = after.startsWith(']]') ? '' : ']]';
  const range = rangeBack(position, query.length);
  const titleCount = new Map<string, number>();
  for (const note of notes) titleCount.set(note.title.toLowerCase(), (titleCount.get(note.title.toLowerCase()) ?? 0) + 1);
  const items: monaco.languages.CompletionItem[] = [];
  for (const note of notes) {
    if (note.path === source.notePath) continue;
    const unique = titleCount.get(note.title.toLowerCase()) === 1;
    const target = unique ? note.title : note.path.replace(/\.(md|markdown|mdown)$/i, '');
    items.push({
      label: { label: note.title, description: unique ? undefined : note.path },
      kind: monaco.languages.CompletionItemKind.File,
      insertText: `${target}${closing}`,
      filterText: note.title,
      detail: note.path,
      range,
    });
    for (const alias of note.aliases) {
      items.push({
        label: { label: alias, description: source.labels.aliasOf.replace('{{title}}', note.title) },
        kind: monaco.languages.CompletionItemKind.Reference,
        insertText: unique ? `${alias}${closing}` : `${target}|${alias}${closing}`,
        filterText: alias,
        detail: note.path,
        range,
      });
    }
  }
  return items;
}

async function blockSuggestions(
  query: string,
  position: monaco.Position,
  after: string,
  source: EditorLinkSource,
): Promise<monaco.languages.CompletionItem[]> {
  const blocks = await window.doku.index.blocks({ query, limit: 30 }).catch(() => []);
  const closing = after.startsWith('))') ? '' : '))';
  return blocks.map((block) => ({
    label: { label: block.text || block.id, description: `${block.title} · ${source.labels.block}` },
    kind: monaco.languages.CompletionItemKind.Reference,
    insertText: `${block.id}${closing}`,
    filterText: `${block.text} ${block.id}`,
    detail: `((${block.id}))`,
    range: rangeBack(position, query.length),
  }));
}

async function tagSuggestions(query: string, position: monaco.Position): Promise<monaco.languages.CompletionItem[]> {
  const { tags } = await window.doku.index.vocabulary().catch(() => ({ tags: [], propertyKeys: [] }));
  return tags.map((tag, index) => ({
    label: { label: `#${tag.name}`, description: String(tag.count) },
    kind: monaco.languages.CompletionItemKind.Keyword,
    insertText: tag.name.includes(' ') ? `[[${tag.name}]]` : tag.name,
    filterText: tag.name,
    sortText: String(index).padStart(5, '0'),
    range: rangeBack(position, query.length),
  }));
}

async function propertySuggestions(
  position: monaco.Position,
  indent: number,
): Promise<monaco.languages.CompletionItem[]> {
  const { propertyKeys } = await window.doku.index.vocabulary().catch(() => ({ tags: [], propertyKeys: [] }));
  // `::` typed at the start of a line becomes `key:: `.
  const range: monaco.IRange = {
    startLineNumber: position.lineNumber,
    endLineNumber: position.lineNumber,
    startColumn: indent + 1,
    endColumn: position.column,
  };
  return propertyKeys.map((key, index) => ({
    label: { label: `${key.name}::`, description: String(key.count) },
    kind: monaco.languages.CompletionItemKind.Property,
    insertText: `${key.name}:: `,
    filterText: `::${key.name}`,
    sortText: String(index).padStart(5, '0'),
    range,
  }));
}

/** Every link written in `model`, outside fenced and inline code. */
export function findLinks(model: Pick<monaco.editor.ITextModel, 'getLineCount' | 'getLineContent'>): FoundLink[] {
  const found: FoundLink[] = [];
  let fence: string | null = null;
  for (let lineNumber = 1; lineNumber <= model.getLineCount(); lineNumber += 1) {
    const raw = model.getLineContent(lineNumber);
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(raw)?.[1];
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      continue;
    }
    if (marker) {
      fence = marker;
      continue;
    }
    const line = raw.replace(/`+[^`]*`+/g, (m) => ' '.repeat(m.length));
    const range = (start: number, length: number): monaco.IRange => ({
      startLineNumber: lineNumber,
      endLineNumber: lineNumber,
      startColumn: start + 1,
      endColumn: start + length + 1,
    });
    for (const match of line.matchAll(/(!?)\[\[([^\]\n]+)\]\]/g)) {
      const parts = parseWikiInner(match[2]!);
      if (parts.target === '') continue;
      found.push({ link: { kind: match[1] ? 'embed' : 'wiki', ...parts }, range: range(match.index!, match[0].length) });
    }
    for (const match of line.matchAll(/\(\(([^)\s]+)\)\)/g)) {
      if (!isBlockId(match[1]!)) continue;
      found.push({
        link: { kind: 'blockRef', target: match[1]!, heading: null, blockId: match[1]!, alias: null },
        range: range(match.index!, match[0].length),
      });
    }
    for (const match of line.matchAll(/(?<!!)\[([^\]\n]*)\]\(\s*(<[^>]+>|[^)\s]+)[^)]*\)/g)) {
      const href = match[2]!.startsWith('<') ? match[2]!.slice(1, -1) : match[2]!;
      const note = noteHrefTarget(href);
      if (!note) continue;
      found.push({
        link: { kind: 'markdown', target: note.target, heading: note.heading, blockId: null, alias: match[1] || null },
        range: range(match.index!, match[0].length),
      });
    }
  }
  return found;
}

/**
 * Attaches link completion, decorations and Ctrl/Cmd+click to `editor`.
 * `getSource` is read on every use, so the caller can swap the source (other
 * note, new statuses) and call `refresh` on the returned handle.
 */
export function attachNoteLinks(
  editor: monaco.editor.IStandaloneCodeEditor,
  getSource: () => EditorLinkSource | null,
): { refresh: () => void; dispose: () => void } {
  registerProvider();
  const decorations = editor.createDecorationsCollection();
  let links: FoundLink[] = [];

  const refresh = () => {
    const model = editor.getModel();
    const source = getSource();
    if (!model) return;
    if (!source) {
      sources.delete(model);
      links = [];
      decorations.clear();
      return;
    }
    sources.set(model, source);
    links = findLinks(model);
    decorations.set(
      links.map(({ link, range }) => {
        const status = source.statusOf(link);
        const blockText = link.kind === 'blockRef' ? source.blockText(link.target) : undefined;
        return {
          range,
          options: {
            inlineClassName: `doku-editor-link doku-editor-link--${status}`,
            hoverMessage: { value: status === 'missing' ? `${source.labels.missing} · ${source.labels.followHint}` : source.labels.followHint },
            ...(blockText
              ? { after: { content: ` ${truncate(blockText, 80)}`, inlineClassName: 'doku-editor-blockref-text' } }
              : {}),
          },
        };
      }),
    );
  };

  let timer = 0;
  const contentListener = editor.onDidChangeModelContent(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(refresh, 150);
  });
  const modelListener = editor.onDidChangeModel(() => refresh());
  const mouseListener = editor.onMouseDown((event) => {
    if (!(event.event.ctrlKey || event.event.metaKey) || !event.target.position) return;
    const source = getSource();
    const position = event.target.position;
    const hit = links.find(
      ({ range }) =>
        range.startLineNumber === position.lineNumber &&
        range.startColumn <= position.column &&
        position.column <= range.endColumn,
    );
    if (!source || !hit) return;
    event.event.preventDefault();
    event.event.stopPropagation();
    source.activate(hit.link, { newPane: event.event.shiftKey });
  });
  refresh();

  return {
    refresh,
    dispose: () => {
      window.clearTimeout(timer);
      contentListener.dispose();
      modelListener.dispose();
      mouseListener.dispose();
      decorations.clear();
      const model = editor.getModel();
      if (model) sources.delete(model);
    },
  };
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}
