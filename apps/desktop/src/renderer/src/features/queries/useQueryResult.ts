import { useEffect, useRef, useState } from 'react';
import type { QueryResponse } from '@doku/application';

export type QueryResultState =
  | { status: 'loading'; response: QueryResponse | null }
  | { status: 'ready'; response: QueryResponse }
  | { status: 'failed'; response: null };

const DEBOUNCE_MS = 250;

/**
 * Runs a query in the main process: again, after a short pause, while its
 * text is being typed, and whenever the vault changes. The last answer
 * stays on screen while the next one is on its way, so the view does not
 * flash; an answer that arrives after a newer request is dropped.
 */
export function useQueryResult(
  syntax: 'simple' | 'doku',
  text: string,
  weekStart: 0 | 1,
  revision: number,
): QueryResultState {
  const [state, setState] = useState<QueryResultState>({ status: 'loading', response: null });
  const request = useRef(0);
  const first = useRef(true);

  useEffect(() => {
    const id = ++request.current;
    const run = () => {
      window.doku.index
        .query({ syntax, text, weekStart })
        .then((response) => {
          if (id === request.current) setState({ status: 'ready', response });
        })
        .catch(() => {
          if (id === request.current) setState({ status: 'failed', response: null });
        });
    };
    setState((current) => ({ status: 'loading', response: current.response }));
    // The first run is immediate; edits of the query text wait for a pause.
    if (first.current) {
      first.current = false;
      run();
      return undefined;
    }
    const timer = window.setTimeout(run, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [syntax, text, weekStart, revision]);

  return state;
}
