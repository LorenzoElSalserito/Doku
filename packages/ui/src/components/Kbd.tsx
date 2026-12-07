import type { ReactNode } from 'react';

/** A key or shortcut as the user types it ("Ctrl+S"). */
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="doku-kbd">{children}</kbd>;
}
