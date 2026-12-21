import { useEffect, useRef, useState } from 'react';
import type { GraphData } from '@doku/application';
import { useVaultRevision } from '../vault/useVault.js';

export interface GraphDataState {
  /** Notes and links; null until the index answered. */
  data: GraphData | null;
  failed: boolean;
}

/** What the graph draws: a saved note whose links did not change keeps the same data (no redraw). */
function signature(data: GraphData): string {
  return JSON.stringify([
    data.notes.map((note) => [note.path, note.title, note.tags, note.journal]),
    data.links.map((link) => [link.from, link.to]),
  ]);
}

/**
 * The vault's notes and links for the graph, asked again on every vault
 * change and when `indexKey` changes (index ready, vault switched). The
 * object stays the same while what the graph draws stays the same.
 */
export function useGraphData(indexKey: string): GraphDataState {
  // Tagged with the vault it came from: another vault's notes are never shown, not even while the new ones load.
  const [state, setState] = useState<GraphDataState & { key: string }>({ key: indexKey, data: null, failed: false });
  const revision = useVaultRevision();
  const last = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    window.doku.index
      .graph()
      .then((data) => {
        if (cancelled) return;
        const key = `${indexKey}\u0000${signature(data)}`;
        if (key === last.current) {
          setState((current) => (current.failed ? { ...current, failed: false } : current));
          return;
        }
        last.current = key;
        setState({ key: indexKey, data, failed: false });
      })
      .catch(() => {
        if (!cancelled) {
          setState((current) =>
            current.key === indexKey ? { ...current, failed: true } : { key: indexKey, data: null, failed: true },
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [indexKey, revision]);

  if (state.key !== indexKey) return { data: null, failed: false };
  return state;
}
