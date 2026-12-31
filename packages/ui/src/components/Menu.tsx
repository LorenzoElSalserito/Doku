/**
 * Owns: a menu button (WAI-ARIA "menu button" pattern). The trigger opens a
 * `role="menu"` panel; arrows, Home and End move between items, Escape closes
 * and returns focus to the trigger, Tab or a press outside closes.
 */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Icon } from './Icon.js';
import type { BootstrapIconName } from '../icons/bootstrapIcons.generated.js';
import { ariaShortcut, formatShortcut } from './shortcut.js';
import { useTooltip } from './Tooltip.js';
import { usePopover } from './usePopover.js';

export type MenuEntry =
  | {
      kind: 'item';
      key: string;
      label: string;
      meta?: string;
      /** Full text when the label or meta is truncated (e.g. a path). */
      title?: string;
      icon?: BootstrapIconName;
      /** Canonical form, e.g. "Mod+Shift+S". */
      shortcut?: string;
      /** On or off, for an item that switches something. */
      checked?: boolean;
      onSelect: () => void;
    }
  | { kind: 'separator'; key: string }
  | { kind: 'heading'; key: string; label: string }
  | { kind: 'note'; key: string; label: string };

export interface MenuProps {
  /** Accessible name of the menu (and of an icon-only trigger). */
  label: string;
  /** Trigger content: text (with a chevron that turns when open), or an icon when `iconOnly`. */
  trigger: ReactNode;
  iconOnly?: boolean;
  align?: 'start' | 'end';
  entries: MenuEntry[];
  className?: string;
  triggerClassName?: string;
}

type MenuItemEntry = Extract<MenuEntry, { kind: 'item' }>;

export function Menu({
  label,
  trigger,
  iconOnly = false,
  align = 'start',
  entries,
  className,
  triggerClassName,
}: MenuProps) {
  const popover = usePopover();
  const [focusIndex, setFocusIndex] = useState(0);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const items = entries.filter((entry): entry is MenuItemEntry => entry.kind === 'item');
  const tooltip = useTooltip(iconOnly && !popover.open ? label : undefined);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!popover.open || !panel) return;
    // The height the menu cannot use: what is above it, and what an ancestor that clips cuts below.
    let below = 0;
    for (let box = panel.parentElement; box; box = box.parentElement) {
      if (/hidden|clip/.test(getComputedStyle(box).overflowY)) below = Math.max(below, window.innerHeight - box.getBoundingClientRect().bottom);
    }
    panel.style.setProperty('--doku-menu-taken', `${panel.getBoundingClientRect().top + below}px`);
  }, [popover.open]);

  useEffect(() => {
    if (popover.open) itemRefs.current[focusIndex]?.focus();
  }, [focusIndex, popover.open]);

  const openAt = (index: number) => {
    setFocusIndex(index);
    popover.show();
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openAt(0);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openAt(items.length - 1);
    }
  };

  const handleItemKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = items.length - 1;
    const next: Record<string, number> = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    if (event.key in next) {
      event.preventDefault();
      setFocusIndex(next[event.key]!);
    } else if (event.key === 'Tab') {
      popover.close();
    }
  };

  let itemIndex = -1;

  return (
    <div className={['doku-menu', className].filter(Boolean).join(' ')} ref={popover.containerRef}>
      <button
        ref={popover.triggerRef}
        type="button"
        className={[iconOnly ? 'doku-icon-button' : 'doku-menu__trigger', triggerClassName]
          .filter(Boolean)
          .join(' ')}
        aria-label={iconOnly ? label : undefined}
        aria-haspopup="menu"
        aria-expanded={popover.open}
        aria-controls={popover.open ? popover.panelId : undefined}
        onClick={() => {
          setFocusIndex(0);
          popover.toggle();
        }}
        onKeyDown={handleTriggerKeyDown}
        {...tooltip.triggerProps}
      >
        {trigger}
        {!iconOnly && (
          <span className="doku-menu__chevron" aria-hidden="true">
            <Icon name="chevron-down" size={12} />
          </span>
        )}
      </button>
      {tooltip.bubble}

      {popover.open && (
        <div
          id={popover.panelId}
          ref={panelRef}
          role="menu"
          aria-label={label}
          className={`doku-popover doku-popover--${align} doku-menu__panel`}
        >
          {entries.map((entry) => {
            if (entry.kind === 'separator') {
              return <div key={entry.key} className="doku-menu__separator" role="separator" />;
            }
            if (entry.kind === 'heading') {
              return (
                <div key={entry.key} className="doku-menu__heading" role="presentation">
                  {entry.label}
                </div>
              );
            }
            if (entry.kind === 'note') {
              return (
                <div key={entry.key} className="doku-menu__note" role="presentation">
                  {entry.label}
                </div>
              );
            }
            itemIndex += 1;
            const index = itemIndex;
            return (
              <button
                key={entry.key}
                type="button"
                role={entry.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
                aria-checked={entry.checked}
                aria-keyshortcuts={entry.shortcut ? ariaShortcut(entry.shortcut) : undefined}
                tabIndex={index === focusIndex ? 0 : -1}
                className="doku-menu__item"
                title={entry.title}
                ref={(node) => {
                  itemRefs.current[index] = node;
                }}
                onClick={() => {
                  popover.close();
                  entry.onSelect();
                }}
                onKeyDown={(event) => handleItemKeyDown(event, index)}
              >
                {entry.icon && (
                  <span className="doku-menu__item-icon" aria-hidden="true">
                    <Icon name={entry.icon} size={16} />
                  </span>
                )}
                <span className="doku-menu__item-copy">
                  <span className="doku-menu__item-label">{entry.label}</span>
                  {entry.meta && <span className="doku-menu__item-meta">{entry.meta}</span>}
                </span>
                {entry.checked && (
                  <span className="doku-menu__item-icon" aria-hidden="true">
                    <Icon name="check2" size={16} />
                  </span>
                )}
                {entry.shortcut && (
                  <kbd className="doku-kbd doku-menu__item-kbd" aria-hidden="true">
                    {formatShortcut(entry.shortcut)}
                  </kbd>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
