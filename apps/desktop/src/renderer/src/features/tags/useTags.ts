import { useEffect, useState } from 'react';
import type { TagCount, TaggedNote } from '@doku/application';
import { useVaultRevision } from '../vault/useVault.js';

/** Tag counts of the open vault, asked again when the index changes. */
export function useTagCounts(enabled: boolean, indexKey: string): TagCount[] {
  const [tags, setTags] = useState<TagCount[]>([]);
  const revision = useVaultRevision(enabled);

  useEffect(() => {
    if (!enabled) {
      setTags([]);
      return undefined;
    }
    let cancelled = false;
    window.doku.index
      .tags()
      .then((next) => {
        if (!cancelled) setTags(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled, indexKey, revision]);

  return tags;
}

export type TagPageState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; notes: TaggedNote[] };

/** Notes and blocks of a tag page, read again on every vault change. */
export function useTagPage(tag: string): TagPageState {
  const [state, setState] = useState<TagPageState>({ status: 'loading' });
  const revision = useVaultRevision();

  // A new tag starts from "loading", not from the previous tag's notes.
  useEffect(() => setState({ status: 'loading' }), [tag]);

  useEffect(() => {
    let cancelled = false;
    window.doku.index
      .tagged({ tag })
      .then((notes) => {
        if (!cancelled) setState({ status: 'ready', notes });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [tag, revision]);

  return state;
}
