import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { CALLOUT_TYPES, parseOutline, TASK_KEYWORD_RE, type PlanningKind } from '@doku/domain';
import type { Dictionary } from '../../i18n/keys.js';
import { MARKDOWN_ACTION_SPECS, type MarkdownActionSpec } from '../workspace/markdownActions.js';

/**
 * The `/` and `<` menus of the editor (PRD V2.6.4): typed at the start of a
 * line or after a space, they list what can be inserted (tasks, dates,
 * references and embeds, the formatting bar's blocks, callouts) and filter
 * as you type. Nothing is offered inside code.
 */

export type SlashItemId = keyof Dictionary['slash']['items'];

export interface EditorSlashSource {
  labels: Dictionary['slash'];
  formatting: Dictionary['workspace']['quickActions'];
  /** Today, for the date items (injected for tests). */
  now?: () => Date;
  /**
   * Opens a calendar for the SCHEDULED or DEADLINE date of the block under
   * the caret; without it the items insert today's date.
   */
  pickDate?: (kind: PlanningKind) => void;
  /** Opens the template picker (PRD V2.11); without it there is no `/template`. */
  pickTemplate?: () => void;
}

const sources = new WeakMap<monaco.editor.ITextModel, EditorSlashSource>();
/** Per model, the editor command that calls `pickDate`. */
const pickCommands = new WeakMap<monaco.editor.ITextModel, string>();
/** Per model, the editor command that calls `pickTemplate`. */
const templateCommands = new WeakMap<monaco.editor.ITextModel, string>();
let registered = false;

const TASK_MARKERS = ['TODO', 'DOING', 'LATER', 'NOW', 'DONE'] as const;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function shiftDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** `$`, `}` and `\` are snippet syntax: written as text they need escaping. */
function escapeSnippet(text: string): string {
  return text.replace(/[\\$}]/g, (char) => `\\${char}`);
}

/** The formatting bar's insert as a snippet, its selection as the first tab stop. */
export function actionSnippet(spec: MarkdownActionSpec): string {
  if (spec.kind === 'surround') {
    return `${escapeSnippet(spec.before ?? '')}\${1:${escapeSnippet(spec.placeholder ?? '')}}${escapeSnippet(spec.after ?? '')}`;
  }
  const text = spec.text ?? '';
  const start = spec.selectionStartOffset;
  const end = spec.selectionEndOffset;
  if (start === undefined || end === undefined) return `${escapeSnippet(text)}$0`;
  return `${escapeSnippet(text.slice(0, start))}\${1:${escapeSnippet(text.slice(start, end))}}${escapeSnippet(text.slice(end))}`;
}

/** Indentation that keeps a new line inside the current block or list item. */
export function continuationIndent(line: string): string {
  const match = /^([ \t]*)(?:([-*+]|\d{1,9}[.)])([ \t]+))?/.exec(line)!;
  return match[1]! + (match[2] ? ' '.repeat(match[2].length + match[3]!.length) : '');
}

/** Column (0-based) where the text of `line` starts, after any list marker. */
function contentColumn(line: string): number {
  return continuationIndent(line).length;
}

interface MenuContext {
  model: monaco.editor.ITextModel;
  position: monaco.Position;
  line: string;
  /** The typed trigger and filter (`/tod`), as a range. */
  range: monaco.IRange;
  source: EditorSlashSource;
}

function snippetItem(
  context: MenuContext,
  id: string,
  label: string,
  detail: string,
  snippet: string,
  options: Partial<monaco.languages.CompletionItem> = {},
): monaco.languages.CompletionItem {
  const indent = continuationIndent(context.line);
  return {
    label: { label, description: detail },
    kind: monaco.languages.CompletionItemKind.Snippet,
    filterText: `${context.model.getValueInRange(context.range).charAt(0)}${id} ${label}`,
    insertText: snippet.replace(/\n/g, `\n${indent}`),
    insertTextRules:
      monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet |
      monaco.languages.CompletionItemInsertTextRule.KeepWhitespace,
    range: context.range,
    ...options,
  };
}

const TRIGGER_SUGGEST = { id: 'editor.action.triggerSuggest', title: '' };

function taskItems(context: MenuContext): monaco.languages.CompletionItem[] {
  const { line, position, range } = context;
  const start = contentColumn(line);
  const existing = TASK_KEYWORD_RE.exec(line.slice(start));
  const atStart = range.startColumn - 1 === start;
  return TASK_MARKERS.map((marker) => {
    const label = context.source.labels.items[marker.toLowerCase() as SlashItemId];
    const edits: monaco.languages.TextEdit[] = [];
    if (!atStart) {
      edits.push({
        range: new monaco.Range(position.lineNumber, start + 1, position.lineNumber, start + 1 + (existing?.[0].length ?? 0)),
        text: `${marker} `,
      });
    }
    return {
      ...snippetItem(context, marker.toLowerCase(), label, marker, atStart ? `${marker} ` : ''),
      kind: monaco.languages.CompletionItemKind.Keyword,
      additionalTextEdits: edits,
    };
  });
}

function dateItems(context: MenuContext): monaco.languages.CompletionItem[] {
  const { labels } = context.source;
  const today = (context.source.now ?? (() => new Date()))();
  const link = (date: Date) => `[[${isoDate(date)}]]`;
  const stamp = (date: Date) => `<${isoDate(date)} ${WEEKDAYS[date.getDay()]}>`;
  const time = `${pad(today.getHours())}:${pad(today.getMinutes())}`;
  // SCHEDULED and DEADLINE go on their own line under the block.
  const endColumn = context.model.getLineMaxColumn(context.position.lineNumber);
  const atLineEnd = context.range.endColumn === endColumn;
  const planned = (id: 'scheduled' | 'deadline', keyword: PlanningKind) => {
    const pick = context.source.pickDate ? pickCommands.get(context.model) : undefined;
    if (pick) {
      // The typed `/sched` goes away and the calendar opens on the block.
      return snippetItem(context, id, labels.items[id], `${keyword}:`, '', {
        command: { id: pick, title: '', arguments: [keyword] },
      });
    }
    const text = `\n${keyword}: ${stamp(today)}`;
    return snippetItem(
      context,
      id,
      labels.items[id],
      `${keyword}:`,
      atLineEnd ? escapeSnippet(text) : '',
      atLineEnd
        ? {}
        : {
            additionalTextEdits: [
              {
                range: new monaco.Range(context.position.lineNumber, endColumn, context.position.lineNumber, endColumn),
                text: text.replace(/\n/g, `\n${continuationIndent(context.line)}`),
              },
            ],
          },
    );
  };
  return [
    snippetItem(context, 'today', labels.items.today, link(today), escapeSnippet(link(today))),
    snippetItem(context, 'tomorrow', labels.items.tomorrow, link(shiftDays(today, 1)), escapeSnippet(link(shiftDays(today, 1)))),
    snippetItem(context, 'yesterday', labels.items.yesterday, link(shiftDays(today, -1)), escapeSnippet(link(shiftDays(today, -1)))),
    snippetItem(context, 'time', labels.items.time, time, time),
    planned('scheduled', 'SCHEDULED'),
    planned('deadline', 'DEADLINE'),
  ];
}

function referenceItems(context: MenuContext): monaco.languages.CompletionItem[] {
  const { labels } = context.source;
  const reopen = { command: TRIGGER_SUGGEST };
  return [
    snippetItem(context, 'page', labels.items.pageReference, '[[ ]]', '[[$1]]', reopen),
    snippetItem(context, 'block', labels.items.blockReference, '(( ))', '(($1))', reopen),
    snippetItem(context, 'pageembed', labels.items.pageEmbed, '{{embed [[ ]]}}', '{{embed [[$1]]\\}\\}', reopen),
    snippetItem(context, 'blockembed', labels.items.blockEmbed, '{{embed (( ))}}', '{{embed (($1))\\}\\}', reopen),
  ];
}

function otherItems(context: MenuContext): monaco.languages.CompletionItem[] {
  const { labels, formatting } = context.source;
  return [
    snippetItem(
      context,
      'table',
      labels.items.table,
      '| |',
      `| \${1:${escapeSnippet(labels.tableColumn)}} | ${escapeSnippet(labels.tableColumn)} |\n| --- | --- |\n| $0 |  |`,
    ),
    snippetItem(context, 'query', labels.items.query, '{{query }}', '{{query $1\\}\\}'),
    ...templateItems(context),
    snippetItem(context, 'card', labels.items.card, '#card', '$1 #card'),
    snippetItem(context, 'cloze', labels.items.cloze, '{{cloze }}', '{{cloze $1\\}\\}'),
    ...MARKDOWN_ACTION_SPECS.map((spec) =>
      snippetItem(context, spec.id, spec.label(formatting), '', actionSnippet(spec).replace(/^\n+/, '')),
    ),
  ];
}

/** `/template`: the typed text goes away and the picker opens. */
function templateItems(context: MenuContext): monaco.languages.CompletionItem[] {
  const command = context.source.pickTemplate ? templateCommands.get(context.model) : undefined;
  if (!command) return [];
  return [
    snippetItem(context, 'template', context.source.labels.items.template, 'templates/', '', {
      command: { id: command, title: '' },
    }),
  ];
}

function angleItems(context: MenuContext): monaco.languages.CompletionItem[] {
  const { labels } = context.source;
  return [
    snippetItem(context, 'quote', labels.items.quote, '>', '> $0'),
    snippetItem(context, 'src', labels.items.code, '```', '```$1\n$0\n```'),
    ...CALLOUT_TYPES.map((type) =>
      snippetItem(context, type, labels.items[type], `> [!${type.toUpperCase()}]`, `> [!${type.toUpperCase()}]\n> $0`),
    ),
  ];
}

function provide(model: monaco.editor.ITextModel, position: monaco.Position): monaco.languages.CompletionList {
  const source = sources.get(model);
  if (!source) return { suggestions: [] };
  const line = model.getLineContent(position.lineNumber);
  const before = line.slice(0, position.column - 1);
  const slash = /(^|\s)\/([\p{L}\p{N}-]*)$/u.exec(before);
  const angle = slash ? null : /^[ \t]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)?<([a-z]*)$/.exec(before);
  if (!slash && !angle) return { suggestions: [] };
  if (parseOutline(model.getValue()).code[position.lineNumber - 1]) return { suggestions: [] };
  const typed = slash ? slash[2]!.length + 1 : angle![1]!.length + 1;
  const range = new monaco.Range(position.lineNumber, position.column - typed, position.lineNumber, position.column);
  const context: MenuContext = { model, position, line, range, source };
  const items = slash
    ? [...taskItems(context), ...dateItems(context), ...referenceItems(context), ...otherItems(context)]
    : angleItems(context);
  return {
    suggestions: items.map((item, index) => ({ ...item, sortText: String(index).padStart(3, '0') })),
  };
}

function register(): void {
  if (registered) return;
  registered = true;
  monaco.languages.registerCompletionItemProvider('markdown', {
    triggerCharacters: ['/', '<'],
    provideCompletionItems: provide,
  });
}

/** Turns the menus on for `editor` while `getSource` returns a source. */
export function attachSlashMenu(
  editor: monaco.editor.IStandaloneCodeEditor,
  getSource: () => EditorSlashSource | null,
): { refresh: () => void; dispose: () => void } {
  register();
  const pickCommand = editor.addCommand(0, (_accessor, kind: PlanningKind) => getSource()?.pickDate?.(kind));
  const templateCommand = editor.addCommand(0, () => getSource()?.pickTemplate?.());
  const refresh = () => {
    const model = editor.getModel();
    if (!model) return;
    const source = getSource();
    if (source) sources.set(model, source);
    else sources.delete(model);
    if (pickCommand) pickCommands.set(model, pickCommand);
    if (templateCommand) templateCommands.set(model, templateCommand);
  };
  const modelListener = editor.onDidChangeModel(refresh);
  refresh();
  return {
    refresh,
    dispose: () => {
      modelListener.dispose();
      const model = editor.getModel();
      if (model) sources.delete(model);
    },
  };
}
