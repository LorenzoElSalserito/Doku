import { describe, expect, it } from 'vitest';
import {
  COMMAND_CATEGORIES,
  COMMAND_DEFINITIONS,
  matchesShortcut,
  normalizeShortcut,
  shortcutConflicts,
} from './commands.js';

const key = (
  k: string,
  mods: Partial<Record<'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey', boolean>> = {},
) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  ...mods,
});

describe('command registry', () => {
  it('gives every command a unique id and a known category', () => {
    const ids = COMMAND_DEFINITIONS.map((command) => command.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const command of COMMAND_DEFINITIONS) {
      expect(COMMAND_CATEGORIES).toContain(command.category);
      expect(command.id.startsWith(`${command.category}.`)).toBe(true);
    }
  });

  it('has no shortcut conflicts', () => {
    expect(shortcutConflicts()).toEqual([]);
  });

  it('detects two commands on the same keys, whatever the modifier order', () => {
    expect(
      shortcutConflicts([
        { id: 'a', category: 'app', shortcut: 'Mod+Shift+F' },
        { id: 'b', category: 'app', shortcut: 'Shift+Mod+f' },
      ]),
    ).toEqual([['a', 'b']]);
    expect(normalizeShortcut('Shift+Mod+f')).toBe('Mod+Shift+f');
  });

  it('matches Mod as Ctrl on Windows and Linux, ⌘ on macOS', () => {
    expect(matchesShortcut(key('k', { ctrlKey: true }), 'Mod+K', false)).toBe(true);
    expect(matchesShortcut(key('k', { metaKey: true }), 'Mod+K', false)).toBe(false);
    expect(matchesShortcut(key('k', { metaKey: true }), 'Mod+K', true)).toBe(true);
    expect(matchesShortcut(key('k', { ctrlKey: true }), 'Mod+K', true)).toBe(false);
  });

  it('requires the exact modifiers', () => {
    expect(matchesShortcut(key('F', { ctrlKey: true, shiftKey: true }), 'Mod+Shift+F', false)).toBe(
      true,
    );
    expect(matchesShortcut(key('f', { ctrlKey: true }), 'Mod+Shift+F', false)).toBe(false);
    expect(matchesShortcut(key('k', { ctrlKey: true, altKey: true }), 'Mod+K', false)).toBe(false);
    expect(matchesShortcut(key('F1'), 'F1', false)).toBe(true);
    expect(matchesShortcut(key('F1', { ctrlKey: true }), 'F1', false)).toBe(false);
  });
});
