import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import type { HoveredLink } from './usePreviewLinks.js';

const OPEN_DELAY_MS = 400;
const MARGIN = 8;

interface Excerpt {
  title: string;
  text: string;
}

/**
 * Preview of the linked note, section or block (PRD V2.5.2): opens 400 ms
 * after the pointer or focus rests on a resolved link, closes when it
 * leaves or on Escape, and always stays inside the window.
 */
export function LinkPreviewPopover({ hovered, onClose }: { hovered: HoveredLink | null; onClose: () => void }) {
  const [excerpt, setExcerpt] = useState<Excerpt | null>(null);
  const [visibleFor, setVisibleFor] = useState<HoveredLink | null>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const id = useId();

  // Wait, then load the excerpt of what the link points at.
  useEffect(() => {
    setVisibleFor(null);
    setExcerpt(null);
    if (!hovered?.path) return undefined;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void window.doku.index
        .excerpt({ path: hovered.path!, heading: hovered.link.heading, blockId: hovered.link.blockId })
        .then((result) => {
          if (cancelled) return;
          setExcerpt({ title: result.title, text: result.text });
          setVisibleFor(hovered);
        })
        .catch(() => undefined);
    }, OPEN_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [hovered]);

  // Below the link, or above it when there is no room; clamped to the window.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!visibleFor || !panel) {
      setPosition(null);
      return;
    }
    const anchor = visibleFor.anchor.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const below = anchor.bottom + MARGIN;
    const top =
      below + box.height <= window.innerHeight - MARGIN ? below : Math.max(MARGIN, anchor.top - MARGIN - box.height);
    const left = Math.min(Math.max(MARGIN, anchor.left), window.innerWidth - MARGIN - box.width);
    setPosition({ top, left: Math.max(MARGIN, left) });
  }, [visibleFor, excerpt]);

  // The link describes itself with the popover while it is open.
  useEffect(() => {
    const anchor = visibleFor?.anchor;
    if (!anchor) return undefined;
    anchor.setAttribute('aria-describedby', id);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      anchor.removeAttribute('aria-describedby');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [id, onClose, visibleFor]);

  if (!visibleFor || !excerpt) return null;
  return (
    <div
      ref={panelRef}
      id={id}
      role="tooltip"
      className="link-popover"
      style={position ? { top: position.top, left: position.left } : { visibility: 'hidden', top: 0, left: 0 }}
    >
      <p className="link-popover__title">{excerpt.title}</p>
      <div className="link-popover__body">
        <MarkdownPreview content={popoverText(excerpt.text, excerpt.title)} emptyLabel="" />
      </div>
    </div>
  );
}

/**
 * The excerpt as the popover shows it: the title already heads the popover,
 * so an opening heading that repeats it goes, and so do the `^id` anchors
 * at the end of lines (hidden in the preview too).
 */
export function popoverText(text: string, title: string): string {
  const heading = /^#{1,6}[ \t]+(.+?)[ \t#]*(?:\n|$)/.exec(text);
  const repeatsTitle = heading !== null && heading[1]!.trim().toLowerCase() === title.trim().toLowerCase();
  const body = repeatsTitle ? text.slice(heading[0].length) : text;
  return body.replace(/(?:^|[ \t])\^[A-Za-z0-9-]+[ \t]*$/gm, '').trim();
}
