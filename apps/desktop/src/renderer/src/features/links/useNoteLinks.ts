import { useCallback, useEffect, useRef, useState } from 'react';
import type { BacklinkHit, UnlinkedHit } from '@doku/application';

export interface NoteLinksState {
  backlinks: BacklinkHit[];
  unlinked: UnlinkedHit[];
  loading: boolean;
  refresh: () => void;
}

const EMPTY: BacklinkHit[] = [];
const EMPTY_UNLINKED: UnlinkedHit[] = [];

/**
 * Owns: the linked and unlinked references of the note at vault path
 * `notePath` (PLAN K2.4).
 * Refreshes when the note changes, when it is saved (`revision`) and when
 * the index absorbs a change on disk. Inert when `notePath` is null.
 */
export function useNoteLinks(notePath: string | null, revision: unknown): NoteLinksState {
  const [backlinks, setBacklinks] = useState<BacklinkHit[]>(EMPTY);
  const [unlinked, setUnlinked] = useState<UnlinkedHit[]>(EMPTY_UNLINKED);
  const [loading, setLoading] = useState(false);
  const request = useRef(0);

  const load = useCallback(() => {
    const id = ++request.current;
    if (!notePath) {
      setBacklinks(EMPTY);
      setUnlinked(EMPTY_UNLINKED);
      setLoading(false);
      return;
    }
    setLoading(true);
    void Promise.all([
      window.doku.index.backlinks(notePath).catch(() => EMPTY),
      window.doku.index.unlinked(notePath).catch(() => EMPTY_UNLINKED),
    ]).then(([linked, mentions]) => {
      if (id !== request.current) return;
      setBacklinks(linked);
      setUnlinked(mentions);
      setLoading(false);
    });
  }, [notePath]);

  useEffect(() => {
    load();
  }, [load, revision]);

  useEffect(() => {
    if (!notePath) return undefined;
    return window.doku.vault.onChange(() => load());
  }, [load, notePath]);

  return { backlinks, unlinked, loading, refresh: load };
}
