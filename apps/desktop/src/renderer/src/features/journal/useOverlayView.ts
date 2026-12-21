import { useEffect, useRef, type RefObject } from 'react';

/**
 * A view laid over the editor: focus starts on its heading, Escape closes it
 * (also when the focused row just went away and focus fell to the page) unless
 * it closes a popover first, and focus goes back to what opened it.
 */
export function useOverlayView(onClose: () => void): {
  viewRef: RefObject<HTMLElement>;
  headingRef: RefObject<HTMLHeadingElement>;
} {
  const viewRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    headingRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const target = event.target as Node | null;
      if (target !== document.body && !viewRef.current?.contains(target)) return;
      // Escape in an open popover (or on its trigger) closes the popover, not the view.
      if (target instanceof Element && target.closest('.doku-popover, [aria-expanded="true"]')) return;
      event.preventDefault();
      closeRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  return { viewRef, headingRef };
}
