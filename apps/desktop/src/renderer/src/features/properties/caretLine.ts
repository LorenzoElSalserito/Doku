import { useSyncExternalStore } from 'react';

/**
 * The editor's caret line, kept outside React state: only the Properties
 * pane re-renders when the caret moves to another line.
 */
export interface CaretLine {
  get: () => number | null;
  set: (line: number | null) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createCaretLine(): CaretLine {
  let line: number | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => line,
    set: (next) => {
      if (next === line) return;
      line = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useCaretLine(caret: CaretLine): number | null {
  return useSyncExternalStore(caret.subscribe, caret.get);
}
