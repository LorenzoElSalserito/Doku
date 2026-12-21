import { useEffect, useState } from 'react';
import type { PropertyCatalog } from '@doku/application';
import { useVaultRevision } from '../vault/useVault.js';

/**
 * Property keys, types, common values and schema of the open vault, asked
 * again when the index finishes a pass or a file changes.
 * Null outside a vault or while the first answer is pending.
 */
export function usePropertyCatalog(enabled: boolean, indexReady: boolean): PropertyCatalog | null {
  const [catalog, setCatalog] = useState<PropertyCatalog | null>(null);
  const revision = useVaultRevision(enabled);

  useEffect(() => {
    if (!enabled || !indexReady) {
      setCatalog(null);
      return undefined;
    }
    let cancelled = false;
    window.doku.index
      .properties()
      .then((next) => {
        if (!cancelled) setCatalog(next);
      })
      .catch(() => {
        if (!cancelled) setCatalog(null);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, indexReady, revision]);

  return catalog;
}

/** Note titles of the vault for link completion, read once per vault change. */
export function useNoteTitles(enabled: boolean): string[] {
  const [titles, setTitles] = useState<string[]>([]);
  const revision = useVaultRevision(enabled);

  useEffect(() => {
    if (!enabled) {
      setTitles([]);
      return undefined;
    }
    let cancelled = false;
    window.doku.index
      .listNotes({ limit: 5000 })
      .then((notes) => {
        if (!cancelled) setTitles([...new Set(notes.map((note) => note.title))].sort((a, b) => a.localeCompare(b)));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled, revision]);

  return titles;
}
