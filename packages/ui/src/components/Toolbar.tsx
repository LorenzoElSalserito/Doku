/**
 * Owns: a `role="toolbar"` group with one tab stop (roving tabindex).
 * Left/Right (or Up/Down when vertical), Home and End move between the
 * enabled buttons; Tab leaves the toolbar. Controls inside an open popover
 * are not part of the row.
 */
import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface ToolbarProps {
  label: string;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  children: ReactNode;
}

const ITEM_SELECTOR = 'button:not(:disabled)';

export function Toolbar({ label, orientation = 'horizontal', className, children }: ToolbarProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(0);

  const items = () =>
    Array.from(ref.current?.querySelectorAll<HTMLButtonElement>(ITEM_SELECTOR) ?? []).filter(
      (item) => !item.closest('.doku-popover'),
    );

  // Runs after every render: buttons can appear, disappear or get disabled.
  useLayoutEffect(() => {
    const list = items();
    const active = Math.min(activeRef.current, Math.max(0, list.length - 1));
    activeRef.current = active;
    list.forEach((item, index) => {
      item.tabIndex = index === active ? 0 : -1;
    });
  });

  const focusAt = (index: number) => {
    const list = items();
    const item = list[index];
    if (!item) return;
    list.forEach((other) => {
      other.tabIndex = other === item ? 0 : -1;
    });
    activeRef.current = index;
    item.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const current = list.findIndex((item) => item === event.target);
    if (current < 0) return;
    const [back, forward] =
      orientation === 'horizontal' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    const last = list.length - 1;
    const targets: Record<string, number> = {
      [forward]: current === last ? 0 : current + 1,
      [back]: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    focusAt(target);
  };

  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label={label}
      aria-orientation={orientation}
      className={['doku-toolbar', className].filter(Boolean).join(' ')}
      onKeyDown={handleKeyDown}
      onFocus={(event) => {
        // Widened: React types a focus target as the toolbar div itself.
        const target: EventTarget = event.target;
        const index = items().findIndex((item) => item === target);
        if (index >= 0) activeRef.current = index;
      }}
    >
      {children}
    </div>
  );
}
