/**
 * Owns: open state of a trigger + floating panel pair (menu, popover).
 * Closes on a pointer press outside the container and on Escape; Escape and
 * `close({ restoreFocus: true })` hand focus back to the trigger.
 */
import { useCallback, useEffect, useId, useRef, useState, type MutableRefObject } from 'react';

export interface PopoverController {
  open: boolean;
  panelId: string;
  containerRef: MutableRefObject<HTMLDivElement | null>;
  triggerRef: MutableRefObject<HTMLButtonElement | null>;
  show: () => void;
  toggle: () => void;
  close: (options?: { restoreFocus?: boolean }) => void;
}

export function usePopover(): PopoverController {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const close = useCallback((closeOptions: { restoreFocus?: boolean } = {}) => {
    setOpen(false);
    if (closeOptions.restoreFocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event: PointerEvent) => {
      const node = containerRef.current;
      if (node && event.target instanceof Node && !node.contains(event.target)) close();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      close({ restoreFocus: true });
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, close]);

  return {
    open,
    panelId,
    containerRef,
    triggerRef,
    show: useCallback(() => setOpen(true), []),
    toggle: useCallback(() => setOpen((value) => !value), []),
    close,
  };
}
