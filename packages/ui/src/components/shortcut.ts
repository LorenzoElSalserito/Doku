/**
 * Owns: how a shortcut is shown and announced. Shortcuts are written once in
 * a canonical form, "Mod+Shift+S", where Mod is ⌘ on macOS and Ctrl elsewhere.
 */

/** Whether shortcuts read with ⌘ (macOS) rather than Ctrl. */
export const isMac = () => typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform);

const MAC_GLYPHS: Record<string, string> = { Mod: '⌘', Shift: '⇧', Alt: '⌥', Ctrl: '⌃' };

/** "Mod+Shift+S" → "Ctrl+Shift+S" (or "⌘⇧S" on macOS). */
export function formatShortcut(canonical: string): string {
  const keys = canonical.split('+');
  return isMac()
    ? keys.map((key) => MAC_GLYPHS[key] ?? key).join('')
    : keys.map((key) => (key === 'Mod' ? 'Ctrl' : key)).join('+');
}

/** "Mod+Shift+S" → "Control+Shift+S" (`aria-keyshortcuts` syntax). */
export function ariaShortcut(canonical: string): string {
  return canonical
    .split('+')
    .map((key) => (key === 'Mod' ? (isMac() ? 'Meta' : 'Control') : key === 'Ctrl' ? 'Control' : key))
    .join('+');
}
