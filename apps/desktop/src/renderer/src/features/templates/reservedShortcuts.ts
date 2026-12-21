import { normalizeShortcut } from '@doku/application';

/**
 * Keys text editing answers everywhere (clipboard, undo, select all, find,
 * and the editor's own line keys): a snippet must not take them, or copy
 * and paste would stop working across the app.
 */
const RESERVED = new Set(
  [
    'Mod+C', 'Mod+V', 'Mod+X', 'Mod+Z', 'Mod+Shift+Z', 'Mod+Y', 'Mod+A', 'Mod+F', 'Mod+H',
    'Mod+D', 'Mod+L', 'Mod+/', 'Mod+]', 'Mod+[', 'Mod+Shift+K', 'Mod+Shift+L', 'Mod+Enter', 'Mod+Shift+Enter',
    'Alt+ArrowUp', 'Alt+ArrowDown', 'Shift+Alt+ArrowUp', 'Shift+Alt+ArrowDown',
    // Word and line moves, plain-text paste.
    'Mod+Backspace', 'Mod+Delete', 'Mod+ArrowLeft', 'Mod+ArrowRight', 'Mod+Shift+ArrowLeft', 'Mod+Shift+ArrowRight',
    'Mod+ArrowUp', 'Mod+ArrowDown', 'Mod+Home', 'Mod+End', 'Mod+Shift+Home', 'Mod+Shift+End', 'Mod+Shift+V',
  ].map(normalizeShortcut),
);

export function isReservedShortcut(shortcut: string): boolean {
  return RESERVED.has(normalizeShortcut(shortcut));
}
