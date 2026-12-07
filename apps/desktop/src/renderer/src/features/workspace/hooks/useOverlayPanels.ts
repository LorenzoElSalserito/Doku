/**
 * Owns: the side panels as overlay drawers in narrow windows (< 1100 px).
 * There the editor keeps its full width (Monaco never re-lays out for a
 * panel): a panel opens above it with a backdrop, takes the focus, and
 * Escape, the backdrop or its toggle close it and hand the focus back. The
 * drawer state lives only in memory: the saved wide layout stays untouched.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Settings } from '@doku/application';

const NARROW_LAYOUT_QUERY = '(max-width: 1099.98px)';

type Side = 'left' | 'right';

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return matches;
}

export function useOverlayPanels(panels: {
  layout: Settings['workspace'];
  toggleLeft: () => void;
  toggleRight: () => void;
}) {
  const narrow = useMediaQuery(NARROW_LAYOUT_QUERY);
  const [overlay, setOverlay] = useState<Side | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setOverlay(null);
    const opener = openerRef.current;
    openerRef.current = null;
    if (opener?.isConnected) window.requestAnimationFrame(() => opener.focus());
  }, []);

  const toggle = useCallback(
    (side: Side) => {
      if (overlay === side) {
        close();
        return;
      }
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOverlay(side);
    },
    [close, overlay],
  );

  useEffect(() => {
    if (!narrow) setOverlay(null);
  }, [narrow]);

  // The opened drawer takes the focus.
  useEffect(() => {
    if (!overlay) return;
    window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`.workspace__panel--${overlay}`)?.focus();
    });
  }, [overlay]);

  useEffect(() => {
    if (!overlay) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open], .doku-popover')) return;
      event.preventDefault();
      close();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [close, overlay]);

  const { layout } = panels;
  return {
    narrow,
    overlay,
    close,
    leftVisible: narrow ? overlay === 'left' : !layout.leftPanelCollapsed,
    rightVisible: narrow ? overlay === 'right' : !layout.rightPanelCollapsed,
    toggleLeft: narrow ? () => toggle('left') : panels.toggleLeft,
    toggleRight: narrow ? () => toggle('right') : panels.toggleRight,
  };
}
