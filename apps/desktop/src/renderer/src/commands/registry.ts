/**
 * Renderer side of the command registry (PRD V2.9; PLAN K3.1).
 *
 * Owns: the localized label of every command, which commands can run in the
 * current context, and the one keyboard listener for registry shortcuts.
 * Does not: define commands (see `COMMAND_DEFINITIONS` in @doku/application)
 * or know what they do: the workspace passes a handler per id.
 */
import { useEffect, useRef } from 'react';
import {
  COMMAND_DEFINITIONS,
  matchesShortcut,
  type CommandCategory,
  type CommandDefinition,
  type CommandId,
  type CommandRequirement,
} from '@doku/application';
import { isMac } from '@doku/ui';
import type { Dictionary } from '../i18n/keys.js';
import { MARKDOWN_ACTION_SPECS } from '../features/workspace/markdownActions.js';

export interface RunnableCommand {
  /** A registry id, `snippet:<id>` for a snippet of the user, `script:<file>#<id>` for a vault script's command. */
  id: CommandId | `snippet:${string}` | `script:${string}`;
  category: CommandCategory;
  label: string;
  categoryLabel: string;
  shortcut?: string;
  run: () => void;
}

export type CommandHandlers = Partial<Record<CommandId, () => void>>;
export type CommandContext = Record<CommandRequirement, boolean>;

/** Localized name of a command; `insert.*` reuse the formatting bar's labels. */
function commandLabel(dict: Dictionary, id: CommandId): string {
  const spec = MARKDOWN_ACTION_SPECS.find((action) => `insert.${action.id}` === id);
  if (spec) return spec.label(dict.workspace.quickActions);
  return dict.commands.labels[id as keyof Dictionary['commands']['labels']] ?? id;
}

/** The commands that have a handler and whose requirement holds, in registry order. */
export function availableCommands(
  dict: Dictionary,
  handlers: CommandHandlers,
  context: CommandContext,
): RunnableCommand[] {
  const commands: RunnableCommand[] = [];
  for (const definition of COMMAND_DEFINITIONS) {
    const run = handlers[definition.id];
    if (!run) continue;
    if ('requires' in definition && !context[definition.requires]) continue;
    commands.push({
      id: definition.id,
      category: definition.category,
      label: commandLabel(dict, definition.id),
      categoryLabel: dict.commands.categories[definition.category],
      shortcut: 'shortcut' in definition ? definition.shortcut : undefined,
      run,
    });
  }
  return commands;
}

/** The key of `event` as a shortcut writes it: letters and digits by their place on the keyboard (Alt and Shift change the character). */
function keyOf(event: KeyboardEvent): string {
  if (/^Key[A-Z]$/.test(event.code)) return event.code.slice(3);
  if (/^Digit\d$/.test(event.code)) return event.code.slice(5);
  return event.key.length === 1 ? event.key.toUpperCase() : event.key;
}

/**
 * The canonical shortcut of a key press ("Mod+Alt+1"), for recording a
 * snippet's shortcut; null for a lone modifier, or a plain key without Mod,
 * Ctrl or Alt (that is typing, not a shortcut), F-keys apart.
 */
export function shortcutOfEvent(event: KeyboardEvent, mac: boolean): string | null {
  if (['Control', 'Meta', 'Alt', 'Shift', 'AltGraph', 'CapsLock', 'Dead', 'Unidentified'].includes(event.key)) return null;
  const parts: string[] = [];
  if (mac ? event.metaKey : event.ctrlKey) parts.push('Mod');
  if (mac && event.ctrlKey) parts.push('Ctrl');
  if (!mac && event.metaKey) return null;
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  const key = keyOf(event);
  if (!parts.some((part) => part !== 'Shift') && !/^F\d{1,2}$/.test(key)) return null;
  return [...parts, key].join('+');
}

/**
 * One capture-phase listener for the shortcuts the registry dispatches (the
 * editor never sees them, so Monaco's own F1 or Ctrl+K chord do not fire).
 * Ignored while a dialog is open: the dialog owns the keyboard.
 */
export function useCommandShortcuts(commands: readonly RunnableCommand[]): void {
  const commandsRef = useRef(commands);
  commandsRef.current = commands;

  useEffect(() => {
    const mac = isMac();
    const dispatched = (COMMAND_DEFINITIONS as readonly CommandDefinition[]).filter(
      (definition) => definition.shortcut && definition.dispatch !== 'surface',
    );
    const handleKeyDown = (event: KeyboardEvent) => {
      if (window.document.querySelector('dialog[open]')) return;
      const definition = dispatched.find((item) => matchesShortcut(event, item.shortcut!, mac));
      // The registry's own shortcuts first; then the user's snippets, matched by
      // physical key since `shortcutOfEvent` recorded them that way.
      const pressed = {
        key: keyOf(event),
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
      };
      const command = definition
        ? commandsRef.current.find((item) => item.id === definition.id)
        : commandsRef.current.find(
            (item) =>
              item.id.startsWith('snippet:') && item.shortcut && matchesShortcut(pressed, item.shortcut, mac),
          );
      if (!command) return;
      event.preventDefault();
      event.stopPropagation();
      command.run();
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, []);
}
