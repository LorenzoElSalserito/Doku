import { useEffect, useState } from 'react';
import type { CardsResponse } from '@doku/application';
import { useVaultRevision } from '../vault/useVault.js';

export interface CardsDataState {
  /** The deck; null until the index answered. */
  response: CardsResponse | null;
  failed: boolean;
}

/**
 * The flashcards of the vault, or those `query` keeps (`{{cards …}}`),
 * asked again on every vault change, when `indexKey` changes and after
 * each review (`reviews` grows).
 */
export function useCardsData(query: string | null, indexKey: string, reviews = 0, enabled = true): CardsDataState {
  const [state, setState] = useState<CardsDataState & { key: string }>({ key: '', response: null, failed: false });
  const revision = useVaultRevision(enabled);
  const key = `${indexKey}\u0000${query ?? ''}`;

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    window.doku.index
      .cards({ query })
      .then((response) => {
        if (!cancelled) setState({ key, response, failed: false });
      })
      .catch(() => {
        if (!cancelled) setState((current) => (current.key === key ? { ...current, failed: true } : { key, response: null, failed: true }));
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, key, query, revision, reviews]);

  // Another vault's or another query's cards are never shown, not even while the new ones load.
  if (!enabled || state.key !== key) return { response: null, failed: false };
  return state;
}
