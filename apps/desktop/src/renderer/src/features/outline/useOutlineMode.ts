import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { parseOutline, resolveNoteMode, type NoteMode } from '@doku/domain';
import type { EditorOutlineSource, OutlineZoom } from './monacoOutline.js';

/**
 * The outline mode of the open note (PRD V2.6.1). The note, its folder and
 * the vault decide; the toolbar switch overrides that for the session only
 * and never rewrites the file.
 */
export interface OutlineMode {
  /** True for a vault note with the `outline` feature on. */
  available: boolean;
  on: boolean;
  toggle: () => void;
  /** For the editor; null in document mode. */
  source: EditorOutlineSource | null;
  zoom: OutlineZoom | null;
  /** Paragraphs or headings outside the list, in outline mode. */
  looseText: boolean;
}

// Session choices by note path, kept across tab switches.
const overrides = new Map<string, NoteMode>();

export function useOutlineMode({
  enabled,
  notePath,
  documentKey,
  content,
  configRevision,
  bulletLabel,
}: {
  enabled: boolean;
  /** Vault-relative path of the open note; null outside a vault. */
  notePath: string | null;
  documentKey: string | null;
  content: string;
  /** Changes when `.doku/config.json` may have changed. */
  configRevision: string;
  bulletLabel: string;
}): OutlineMode {
  const available = enabled && notePath !== null;
  const [vaultDefault, setVaultDefault] = useState<NoteMode | null>(null);
  const [, rerender] = useReducer((tick: number) => tick + 1, 0);
  const [zoom, setZoom] = useState<OutlineZoom | null>(null);

  useEffect(() => {
    if (!enabled) {
      setVaultDefault(null);
      return undefined;
    }
    let cancelled = false;
    void window.doku.vault
      .config()
      .then((config) => {
        if (!cancelled) setVaultDefault(config.defaultMode);
      })
      .catch(() => {
        if (!cancelled) setVaultDefault(null);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, configRevision]);

  const written = useMemo(
    () => (available ? resolveNoteMode(content, notePath, vaultDefault) : 'document'),
    [available, content, notePath, vaultDefault],
  );
  const override = notePath ? overrides.get(notePath) : undefined;
  const on = available && (override ?? written) === 'outline';

  const toggle = useCallback(() => {
    if (!notePath) return;
    const current = overrides.get(notePath) ?? written;
    const next: NoteMode = current === 'outline' ? 'document' : 'outline';
    if (next === written) overrides.delete(notePath);
    else overrides.set(notePath, next);
    rerender();
  }, [notePath, written]);

  useEffect(() => setZoom(null), [documentKey, on]);

  const source = useMemo<EditorOutlineSource | null>(
    () =>
      on && documentKey
        ? { documentKey, labels: { bullet: bulletLabel }, onZoomChange: setZoom }
        : null,
    [on, documentKey, bulletLabel],
  );

  const looseText = useMemo(() => on && parseOutline(content).looseBlocks.length > 0, [on, content]);

  return { available, on, toggle, source, zoom: on ? zoom : null, looseText };
}
