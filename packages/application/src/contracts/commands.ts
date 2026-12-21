/**
 * The single registry of app actions (PRD V2.9; PLAN K3.1).
 *
 * Owns: every action's stable id, category, keyboard shortcut and the context
 * it needs. Labels live in the i18n dictionaries under `commands.<id>`.
 * Exposes: the definitions, shortcut matching and the conflict check.
 * Does not: run anything. The renderer binds each id to a handler.
 *
 * Shortcuts use the canonical form of `@doku/ui` ("Mod+Shift+F", Mod is ⌘ on
 * macOS and Ctrl elsewhere). `dispatch: 'surface'` marks a shortcut that its
 * own surface already handles (the editor, the tab strip, autosave): the
 * registry lists it for the palette and the conflict check, and never handles
 * the key a second time.
 */

export const COMMAND_CATEGORIES = [
  'search',
  'file',
  'tabs',
  'view',
  'insert',
  'vault',
  'app',
] as const;
export type CommandCategory = (typeof COMMAND_CATEGORIES)[number];

/** What a command needs before it can run. */
export type CommandRequirement = 'document' | 'editor' | 'vault' | 'note';

export interface CommandDefinition {
  id: string;
  category: CommandCategory;
  shortcut?: string;
  dispatch?: 'registry' | 'surface';
  requires?: CommandRequirement;
}

const INSERT_ACTIONS = [
  'h1',
  'h2',
  'bold',
  'italic',
  'link',
  'image',
  'bullet-list',
  'ordered-list',
  'checklist',
  'quote',
  'inline-code',
  'code-block',
  'divider',
  'mermaid-diagram',
  'markmap-mindmap',
  'chart-block',
] as const;
export type InsertActionId = (typeof INSERT_ACTIONS)[number];

export const COMMAND_DEFINITIONS = [
  { id: 'search.commands', category: 'search', shortcut: 'Mod+K' },
  { id: 'search.notes', category: 'search', shortcut: 'Mod+O', requires: 'vault' },
  { id: 'search.text', category: 'search', shortcut: 'Mod+Shift+F', requires: 'vault' },
  { id: 'search.replace', category: 'search', shortcut: 'Mod+Shift+H', requires: 'vault' },
  { id: 'file.new', category: 'file', shortcut: 'Mod+N', dispatch: 'surface' },
  { id: 'file.open', category: 'file' },
  {
    id: 'file.save',
    category: 'file',
    shortcut: 'Mod+S',
    dispatch: 'surface',
    requires: 'document',
  },
  {
    id: 'file.saveAs',
    category: 'file',
    shortcut: 'Mod+Shift+S',
    dispatch: 'surface',
    requires: 'document',
  },
  { id: 'file.export', category: 'file', requires: 'document' },
  { id: 'file.exportBook', category: 'file', requires: 'vault' },
  {
    id: 'tabs.next',
    category: 'tabs',
    shortcut: 'Mod+Tab',
    dispatch: 'surface',
    requires: 'document',
  },
  {
    id: 'tabs.previous',
    category: 'tabs',
    shortcut: 'Mod+Shift+Tab',
    dispatch: 'surface',
    requires: 'document',
  },
  {
    id: 'tabs.close',
    category: 'tabs',
    shortcut: 'Mod+W',
    dispatch: 'surface',
    requires: 'document',
  },
  { id: 'view.write', category: 'view' },
  { id: 'view.split', category: 'view' },
  { id: 'view.preview', category: 'view' },
  { id: 'view.leftPanel', category: 'view' },
  { id: 'view.rightPanel', category: 'view' },
  { id: 'view.quickActions', category: 'view' },
  { id: 'view.immersive', category: 'view' },
  { id: 'view.outline', category: 'view', requires: 'note' },
  { id: 'insert.cycleTask', category: 'insert', shortcut: 'Mod+Enter', dispatch: 'surface', requires: 'editor' },
  { id: 'insert.template', category: 'insert', requires: 'editor' },
  ...INSERT_ACTIONS.map((action) => ({
    id: `insert.${action}` as `insert.${InsertActionId}`,
    category: 'insert' as const,
    requires: 'editor' as const,
  })),
  { id: 'vault.open', category: 'vault' },
  { id: 'vault.close', category: 'vault', requires: 'vault' },
  { id: 'vault.rename', category: 'vault', requires: 'note' },
  { id: 'vault.copyBlockReference', category: 'vault', requires: 'note' },
  { id: 'vault.today', category: 'vault', shortcut: 'Mod+Shift+D', requires: 'vault' },
  { id: 'vault.journal', category: 'vault', requires: 'vault' },
  { id: 'vault.agenda', category: 'vault', requires: 'vault' },
  { id: 'vault.graph', category: 'vault', requires: 'vault' },
  { id: 'vault.reviewCards', category: 'vault', requires: 'vault' },
  { id: 'vault.newCanvas', category: 'vault', requires: 'vault' },
  { id: 'vault.history', category: 'vault', requires: 'note' },
  { id: 'vault.trash', category: 'vault', requires: 'note' },
  { id: 'vault.scripts', category: 'vault', requires: 'vault' },
  { id: 'vault.import', category: 'vault' },
  { id: 'vault.export', category: 'vault', requires: 'vault' },
  { id: 'vault.newFromTemplate', category: 'vault', requires: 'vault' },
  { id: 'app.guide', category: 'app', shortcut: 'F1' },
  { id: 'app.settings', category: 'app', shortcut: 'Mod+,' },
  { id: 'app.about', category: 'app' },
] as const satisfies readonly CommandDefinition[];

export type CommandId = (typeof COMMAND_DEFINITIONS)[number]['id'];

/** The shortcut of command `id`, for surfaces that show it (menus, tooltips). */
export function commandShortcut(id: CommandId): string | undefined {
  const definition: CommandDefinition | undefined = COMMAND_DEFINITIONS.find(
    (item) => item.id === id,
  );
  return definition?.shortcut;
}

/** Pairs of commands that claim the same shortcut. Empty in a healthy registry. */
export function shortcutConflicts(
  definitions: readonly CommandDefinition[] = COMMAND_DEFINITIONS,
): [string, string][] {
  const owners = new Map<string, string>();
  const conflicts: [string, string][] = [];
  for (const { id, shortcut } of definitions) {
    if (!shortcut) continue;
    const key = normalizeShortcut(shortcut);
    const owner = owners.get(key);
    if (owner) conflicts.push([owner, id]);
    else owners.set(key, id);
  }
  return conflicts;
}

/** Canonical comparison form: modifiers in a fixed order, key lower-cased. */
export function normalizeShortcut(shortcut: string): string {
  const parts = shortcut.split('+');
  const key = parts.pop() ?? '';
  const modifiers = ['Mod', 'Ctrl', 'Alt', 'Shift'].filter((modifier) => parts.includes(modifier));
  return [...modifiers, key.toLowerCase()].join('+');
}

export interface ShortcutEvent {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

/** Whether a key event is `shortcut`; Mod is ⌘ on macOS and Ctrl elsewhere. */
export function matchesShortcut(event: ShortcutEvent, shortcut: string, mac: boolean): boolean {
  const parts = shortcut.split('+');
  const key = parts.pop() ?? '';
  const wantsMod = parts.includes('Mod');
  const mod = mac ? event.metaKey : event.ctrlKey;
  const otherPrimary = mac ? event.ctrlKey && !parts.includes('Ctrl') : event.metaKey;
  return (
    mod === wantsMod &&
    !otherPrimary &&
    event.shiftKey === parts.includes('Shift') &&
    event.altKey === parts.includes('Alt') &&
    event.key.toLowerCase() === key.toLowerCase()
  );
}
