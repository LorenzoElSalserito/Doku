/**
 * Owns: the visual tooltip of a control (label plus optional shortcut).
 * The bubble is decorative (`aria-hidden`): the control already carries its
 * name (`aria-label`) and its shortcut (`aria-keyshortcuts`). It opens after
 * 400 ms of hover or at once on keyboard focus, closes on leave, blur, press
 * or Escape, and stays inside the window.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

const HOVER_DELAY_MS = 400;
const GAP_PX = 6;
const EDGE_PX = 8;

export interface TooltipTriggerProps {
  onPointerEnter: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave: () => void;
  onPointerDown: () => void;
  onFocus: (event: FocusEvent<HTMLElement>) => void;
  onBlur: () => void;
}

export function useTooltip(
  text: string | undefined,
  shortcut?: string,
): { triggerProps: TooltipTriggerProps; bubble: ReactNode } {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const bubbleRef = useRef<HTMLDivElement | null>(null);

  const hide = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setAnchor(null);
  }, []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  useEffect(() => {
    if (!anchor) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [anchor, hide]);

  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    if (!anchor || !bubble) return;
    const target = anchor.getBoundingClientRect();
    const { width, height } = bubble.getBoundingClientRect();
    const centered = target.left + target.width / 2 - width / 2;
    const left = Math.max(EDGE_PX, Math.min(centered, window.innerWidth - width - EDGE_PX));
    const below = target.bottom + GAP_PX;
    const top =
      below + height > window.innerHeight - EDGE_PX ? target.top - height - GAP_PX : below;
    bubble.style.left = `${Math.round(left)}px`;
    bubble.style.top = `${Math.round(top)}px`;
  }, [anchor]);

  const triggerProps: TooltipTriggerProps = {
    onPointerEnter: (event) => {
      if (!text) return;
      const target = event.currentTarget;
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setAnchor(target), HOVER_DELAY_MS);
    },
    onPointerLeave: hide,
    onPointerDown: hide,
    onFocus: (event) => {
      if (text && event.currentTarget.matches(':focus-visible')) setAnchor(event.currentTarget);
    },
    onBlur: hide,
  };

  const bubble =
    anchor && text
      ? createPortal(
          <div ref={bubbleRef} className="doku-tooltip" aria-hidden="true">
            <span>{text}</span>
            {shortcut && <kbd className="doku-kbd">{shortcut}</kbd>}
          </div>,
          // Inside a modal the bubble must join the dialog's top layer.
          anchor.closest('dialog') ?? document.body,
        )
      : null;

  return { triggerProps, bubble };
}
