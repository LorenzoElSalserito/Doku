/**
 * Owns: what a click in the preview opens in the Inspector (PRD V2.5.2,
 *   V2.6): a note beside the open one, or the references to one block.
 * Does not: draw them (`NoteBeside`, `BacklinksPanel`).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BacklinkHit } from '@doku/application';
import { useDict } from '../../i18n/I18nProvider.js';
import { useInspectorSelection } from '../workspace/Inspector.js';
import type { BesideTarget } from './NoteBeside.js';
import type { BlockReferences } from './previewLinks.js';

interface InspectorLinksInput {
  root: string | null;
  notePath: string | null;
  backlinks: readonly BacklinkHit[];
  /** Makes the right panel visible, if it is not. */
  showPanel: () => void;
}

export function useInspectorLinks({ root, notePath, backlinks, showPanel }: InspectorLinksInput) {
  const copy = useDict().links.blockReferences;
  const selection = useInspectorSelection();
  const { select } = selection;
  const [beside, setBeside] = useState<BesideTarget | null>(null);
  const [blockId, setBlockId] = useState<string | null>(null);
  const latest = useRef({ showPanel, selected: selection.selected });
  latest.current = { showPanel, selected: selection.selected };
  /** The pane to go back to when the note beside is closed. */
  const before = useRef<string | null>(null);

  useEffect(() => setBeside(null), [root]);
  useEffect(() => setBlockId(null), [notePath]);

  const openBeside = useCallback(
    (target: BesideTarget) => {
      if (latest.current.selected !== 'beside') before.current = latest.current.selected;
      setBeside(target);
      select('beside', { remember: false });
      latest.current.showPanel();
    },
    [select],
  );
  const closeBeside = useCallback(() => {
    setBeside(null);
    select(before.current ?? 'document', { remember: false });
    // The button that closed it is gone: the focus goes to the pane that is back.
    window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('.inspector__tab[aria-selected="true"]')?.focus();
    });
  }, [select]);
  const showAll = useCallback(() => setBlockId(null), []);

  const blockReferences = useMemo<BlockReferences>(() => {
    const counts = new Map<string, number>();
    for (const hit of backlinks) for (const id of hit.blockIds ?? []) counts.set(id, (counts.get(id) ?? 0) + 1);
    return {
      count: (id) => counts.get(id) ?? 0,
      show: (id) => {
        setBlockId(id);
        select('references');
        latest.current.showPanel();
      },
      label: (count) => (count === 1 ? copy.one : copy.other.replace('{{count}}', String(count))),
    };
  }, [backlinks, copy, select]);

  return { selection, beside, openBeside, closeBeside, blockId, showAll, blockReferences };
}
