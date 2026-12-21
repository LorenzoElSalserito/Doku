import { useEffect, useState } from 'react';
import { useVaultRevision } from '../vault/useVault.js';
import { childFolderOf, namespaceOf } from './propertyModel.js';

/** A note's place in the vault (PRD V2.8.2): the folders above it and the notes inside it. */
export interface NamespaceInfo {
  title: string;
  /** Folders above the note, outermost first; `exists` when a note stands for the folder (`A.md` for `A/`). */
  crumbs: { label: string; folder: string; notePath: string; exists: boolean }[];
  /** Notes in the folder named like the note (`A/B.md` → `A/B/…`). */
  children: { path: string; title: string; relative: string }[];
}

const MAX_CHILDREN = 200;

/** Reads the namespace of `notePath` (vault-relative) from the index, again on every vault change. */
export function useNamespace(notePath: string | null): NamespaceInfo | null {
  const [info, setInfo] = useState<NamespaceInfo | null>(null);
  const revision = useVaultRevision(Boolean(notePath));

  useEffect(() => {
    if (!notePath) {
      setInfo(null);
      return undefined;
    }
    let cancelled = false;
    const folder = childFolderOf(notePath);
    const segments = namespaceOf(notePath);
    void Promise.all([
      Promise.all(
        segments.map((segment) =>
          window.doku.index
            .getNote(segment.notePath)
            .then((note) => note !== null)
            .catch(() => false),
        ),
      ),
      window.doku.index.listNotes({ folder, limit: MAX_CHILDREN }).catch(() => []),
    ]).then(([exists, children]) => {
      if (cancelled) return;
      setInfo({
        title: folder.split('/').pop() ?? folder,
        crumbs: segments.map((segment, index) => ({ ...segment, exists: exists[index] ?? false })),
        children: children.map((child) => ({
          path: child.path,
          title: child.title,
          relative: childFolderOf(child.path).slice(folder.length + 1),
        })),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [notePath, revision]);

  return info;
}
