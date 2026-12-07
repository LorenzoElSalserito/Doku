import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ariaShortcut, formatShortcut } from './shortcut.js';
import { useTooltip } from './Tooltip.js';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  /** Canonical "Mod+S": shown in the tooltip, announced via `aria-keyshortcuts`. */
  shortcut?: string;
  /** `sm` (28 px) for dense toolbars; `md` (36 px) by default. */
  size?: 'sm' | 'md';
  children: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, shortcut, size = 'md', children, type = 'button', className, ...rest },
  ref,
) {
  const { triggerProps, bubble } = useTooltip(label, shortcut ? formatShortcut(shortcut) : undefined);
  return (
    <>
      <button
        ref={ref}
        type={type}
        aria-label={label}
        aria-keyshortcuts={shortcut ? ariaShortcut(shortcut) : undefined}
        className={['doku-icon-button', size === 'sm' && 'doku-icon-button--sm', className]
          .filter(Boolean)
          .join(' ')}
        {...triggerProps}
        {...rest}
      >
        {children}
      </button>
      {bubble}
    </>
  );
});
