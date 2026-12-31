import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { vaultErrorCodeOf } from '@doku/application';
import {
  bodyRange,
  frontmatterValues,
  insertTemplate,
  isTemplatePath,
  renderTemplate,
  replaceRange,
  TEMPLATES_FOLDER,
  type TemplateContext,
} from '@doku/domain';
import type { Snippet } from '@doku/schemas';
import type { CommandHandlers, RunnableCommand } from '../../commands/registry.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import type { MonacoEditorHandle } from '../workspace/MonacoEditor.js';
import { toVaultPath } from '../links/vaultPaths.js';
import { isReservedShortcut } from './reservedShortcuts.js';
import { TemplatePicker, type TemplateEntry, type TemplatePickerMode } from './TemplatePicker.js';
import { trackWrite } from '../../leaving.js';

interface TemplateToolsInput {
  /** Host path of the open vault, null without one. */
  root: string | null;
  /** Vault path and title of the note in the editor. */
  notePath: string | null;
  noteTitle: string;
  content: string;
  editorRef: MutableRefObject<MonacoEditorHandle | null>;
  /** True when the editor shows the note (not the preview alone). */
  editorVisible: boolean;
  openAt: (path: string, line: number) => void;
  notify: (message: string | null) => void;
  snippets: readonly Snippet[];
  /** False while the index is being built: a template missing from it may well exist. */
  indexReady?: boolean;
}

export interface TemplateTools {
  available: boolean;
  handlers: CommandHandlers;
  /** `/template` in the editor; null when templates are off. */
  pickTemplate: (() => void) | null;
  /** The user's snippets as palette commands (with their shortcuts). */
  snippetCommands: RunnableCommand[];
  dialog: ReactNode;
}

const folderOf = (path: string | null) => (path && path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '');
const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1).replace(/\.md$/i, '');
const randomId = () => window.crypto.randomUUID();
const read = (path: string) => window.doku.vault.read(path).then((note) => note.content);
/** `template` with each `{{name}}` replaced by its value, taken literally. */
const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{\{(\w+)\}\}/g, (all, name: string) => values[name] ?? all);

/**
 * Templates and snippets (PRD V2.11): the template picker for `/template`,
 * “Insert template” and “New note from template”, and the user's snippets
 * as commands. Templates are the vault's `templates/*.md`; their variables
 * are filled in when they are used.
 */
export function useTemplateTools(input: TemplateToolsInput): TemplateTools {
  const dict = useDict();
  const { language } = useI18n();
  const flag = useFeatureFlag('templates');
  const available = flag && input.root !== null;
  const [picker, setPicker] = useState<TemplatePickerMode | null>(null);
  const [templates, setTemplates] = useState<TemplateEntry[] | null>(null);
  const live = useRef(input);
  live.current = input;
  const vaultName = input.root ? (input.root.split(/[\\/]/).filter(Boolean).pop() ?? '') : '';

  const contextFor = useCallback(
    (over: Partial<TemplateContext>): TemplateContext => ({
      title: '',
      now: new Date(),
      vault: vaultName,
      folder: folderOf(live.current.notePath),
      selection: '',
      properties: {},
      locale: language,
      uuid: randomId,
      ...over,
    }),
    [language, vaultName],
  );

  const open = useCallback((mode: TemplatePickerMode) => {
    setPicker(mode);
    setTemplates(null);
  }, []);
  const close = useCallback(() => setPicker(null), []);

  // The list of the open picker, once the index holds the whole vault.
  const { indexReady = true } = input;
  useEffect(() => {
    if (!picker || !indexReady) return undefined;
    let cancelled = false;
    // `templates/` or Obsidian's `Templates/`: folders match case by case.
    const folders = [TEMPLATES_FOLDER, TEMPLATES_FOLDER[0]!.toUpperCase() + TEMPLATES_FOLDER.slice(1)];
    void Promise.all(folders.map((folder) => window.doku.index.listNotes({ folder, limit: 500 }))).then(
      (lists) => {
        if (cancelled) return;
        setTemplates(
          [...new Map(lists.flat().map((note) => [note.path, note])).values()]
            .filter((note) => isTemplatePath(note.path))
            .map((note) => ({ path: note.path, title: note.title || baseName(note.path) }))
            .sort((a, b) => a.title.localeCompare(b.title, language)),
        );
      },
      (error: unknown) => {
        if (cancelled) return;
        setPicker(null);
        live.current.notify(fill(dict.vault.errors[vaultErrorCodeOf(error)], { name: '' }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [picker, indexReady, language, dict]);

  const preview = useCallback(
    async (path: string, title: string) => {
      const source = await read(path);
      const current = live.current;
      const forNew = picker === 'new';
      return renderTemplate(
        source,
        contextFor({
          title: forNew ? title : current.noteTitle,
          selection: forNew ? '' : (current.editorRef.current?.selectedText?.() ?? ''),
          properties: { ...frontmatterValues(source), ...(forNew ? {} : frontmatterValues(current.content)) },
        }),
      ).text;
    },
    [contextFor, picker],
  );

  /**
   * The template where the caret is: its body there, its missing properties
   * in the note's front matter, as one undoable edit of what the editor holds.
   */
  const insert = useCallback(
    async (template: TemplateEntry) => {
      const source = await read(template.path);
      const current = live.current;
      const editor = current.editorRef.current;
      if (!editor) throw new Error(dict.templates.noEditor);
      // Closed first, so the editor can take the focus back with the edit.
      flushSync(() => setPicker(null));
      const done = editor.editText((text, selection, eol) => {
        // The part of the selection the body replaces: never front matter lines.
        const replaced = bodyRange(text, selection.start, selection.end);
        const rendered = renderTemplate(
          source,
          contextFor({
            title: current.noteTitle,
            selection: text.slice(replaced.start, replaced.end),
            properties: { ...frontmatterValues(source), ...frontmatterValues(text) },
          }),
        );
        return insertTemplate(text, selection.start, selection.end, rendered, eol);
      });
      if (!done) current.notify(dict.templates.noEditor);
    },
    [contextFor, dict],
  );

  /** A new note named `name` next to the open one, filled from the template, opened at its cursor. */
  const create = useCallback(
    async (template: TemplateEntry, name: string) => {
      const source = await read(template.path);
      const folder = folderOf(live.current.notePath);
      const title = name.trim().replace(/\.md$/i, '');
      const rendered = renderTemplate(source, contextFor({ title, properties: frontmatterValues(source) }));
      let hostPath: string;
      try {
        ({ path: hostPath } = await trackWrite(window.doku.vault.createEntry({
          parent: folder,
          name,
          kind: 'markdown',
          content: rendered.text,
          locale: language,
        })));
      } catch (error) {
        const code = vaultErrorCodeOf(error);
        throw new Error(
          code === 'already-exists' ? dict.templates.exists : code === 'invalid-name' ? dict.templates.invalidName : dict.templates.failed,
        );
      }
      const line = rendered.cursor === null ? 0 : rendered.text.slice(0, rendered.cursor).split(/\r\n|\n|\r/).length - 1;
      setPicker(null);
      // The vault answers with the host path of the note it wrote.
      const path = toVaultPath(hostPath, live.current.root);
      if (path) live.current.openAt(path, line);
      live.current.notify(fill(dict.templates.created, { title, template: template.title }));
    },
    [contextFor, dict, language],
  );

  const insertSnippet = useCallback(
    (snippet: Snippet) => {
      const current = live.current;
      const editor = current.editorRef.current;
      if (!editor || !current.editorVisible) {
        current.notify(dict.snippets.noEditor);
        return;
      }
      editor.editText((text, selection, eol) => {
        const rendered = renderTemplate(
          snippet.body,
          contextFor({
            title: current.noteTitle,
            selection: text.slice(selection.start, selection.end),
            properties: frontmatterValues(text),
          }),
        );
        return replaceRange(text, selection.start, selection.end, rendered.text, rendered.cursor, eol);
      });
    },
    [contextFor, dict],
  );

  const snippetCommands = useMemo<RunnableCommand[]>(
    () =>
      flag
        ? input.snippets.map((snippet) => ({
            id: `snippet:${snippet.id}`,
            category: 'insert',
            label: snippet.name,
            categoryLabel: dict.commands.categories.insert,
            // A key the editor keeps (settings written by hand) stays the editor's.
            shortcut: snippet.shortcut && !isReservedShortcut(snippet.shortcut) ? snippet.shortcut : undefined,
            run: () => insertSnippet(snippet),
          }))
        : [],
    [dict, flag, input.snippets, insertSnippet],
  );

  const handlers = useMemo<CommandHandlers>(
    () =>
      available
        ? {
            'insert.template': () => open('insert'),
            'vault.newFromTemplate': () => open('new'),
          }
        : {},
    [available, open],
  );

  const dialog =
    available && picker ? (
      <TemplatePicker
        mode={picker}
        templates={templates}
        folder={folderOf(input.notePath)}
        preview={preview}
        onChoose={(template, name) => (picker === 'new' ? create(template, name) : insert(template))}
        onClose={close}
      />
    ) : null;

  const pickTemplate = useMemo(() => (available ? () => open('insert') : null), [available, open]);

  return { available, handlers, pickTemplate, snippetCommands, dialog };
}
