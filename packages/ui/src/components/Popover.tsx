import { useEffect, useRef, type ReactNode } from 'react';
import type { PopoverController } from './usePopover.js';

export interface PopoverProps {
  controller: PopoverController;
  /** Accessible name of the panel. */
  label: string;
  /** Edge of the trigger the panel lines up with. */
  align?: 'start' | 'end';
  className?: string;
  children: ReactNode;
}

/**
 * Floating `role="dialog"` panel for free content (fields, pickers) under its
 * trigger; render it inside `controller.containerRef`. Menus use `Menu`.
 */
export function Popover({ controller, label, align = 'start', className, children }: PopoverProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  // The panel takes the focus (WAI-ARIA dialog); Escape hands it back.
  useEffect(() => {
    if (!controller.open) return;
    const panel = ref.current;
    const target =
      panel?.querySelector<HTMLElement>('[data-dialog-autofocus]') ??
      panel?.querySelector<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select, textarea, [tabindex="0"]',
      );
    target?.focus();
  }, [controller.open]);

  if (!controller.open) return null;
  return (
    <div
      ref={ref}
      id={controller.panelId}
      role="dialog"
      aria-label={label}
      className={['doku-popover', `doku-popover--${align}`, className].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  );
}
