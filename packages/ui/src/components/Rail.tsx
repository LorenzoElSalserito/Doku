/**
 * Owns: the side-rail surface and its sections. A rail is one flat surface;
 * sections are separated by hairlines, not nested cards. A section follows
 * the WAI-ARIA disclosure pattern (heading > button with `aria-expanded`) and
 * remembers its state per `id`.
 */
import { useId, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Icon } from './Icon.js';
import type { BootstrapIconName } from '../icons/bootstrapIcons.generated.js';

export function Rail({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={['doku-rail', className].filter(Boolean).join(' ')} {...rest} />;
}

export interface RailHeaderProps {
  title: string;
  icon?: BootstrapIconName;
  /** Full text when the title is truncated (e.g. a path). */
  titleHint?: string;
  children?: ReactNode;
}

/** Top of a rail: icon and title (h2), then optional facts underneath. */
export function RailHeader({ title, icon, titleHint, children }: RailHeaderProps) {
  return (
    <header className="doku-rail-header">
      <h2 className="doku-rail-header__title" title={titleHint}>
        {icon && <Icon name={icon} size={16} className="doku-rail-header__icon" />}
        <span className="doku-rail-header__text">{title}</span>
      </h2>
      {children}
    </header>
  );
}

export interface RailSectionProps {
  /** Stable key: the open/closed state is remembered under it. */
  id: string;
  title: string;
  /** Number shown after the title (a count of items), if any. */
  count?: number;
  /** Takes the height left in the rail; its content scrolls inside. */
  grow?: boolean;
  className?: string;
  children: ReactNode;
}

const STORAGE_PREFIX = 'doku.rail-section.';

function readOpen(id: string): boolean {
  try {
    const stored = window.localStorage.getItem(STORAGE_PREFIX + id);
    return stored === null || stored === 'open';
  } catch {
    return true;
  }
}

function writeOpen(id: string, open: boolean) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + id, open ? 'open' : 'closed');
  } catch {
    // Storage unavailable: the section still works, it just forgets.
  }
}

export function RailSection({ id, title, count, grow = false, className, children }: RailSectionProps) {
  const [open, setOpen] = useState(() => readOpen(id));
  const bodyId = useId();
  const titleId = useId();

  return (
    <section
      className={['doku-rail-section', grow && open && 'doku-rail-section--grow', className]
        .filter(Boolean)
        .join(' ')}
      aria-labelledby={titleId}
    >
      <div className="doku-rail-section__header">
        <h3 className="doku-rail-section__heading">
          <button
            type="button"
            className="doku-rail-section__toggle"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => {
              setOpen(!open);
              writeOpen(id, !open);
            }}
          >
            <Icon
              name="chevron-right"
              size={12}
              className={
                open
                  ? 'doku-rail-section__chevron doku-rail-section__chevron--open'
                  : 'doku-rail-section__chevron'
              }
            />
            <span id={titleId} className="doku-rail-section__title">
              {title}
            </span>
            {count !== undefined && <span className="doku-rail-section__count">{count}</span>}
          </button>
        </h3>
      </div>
      <div id={bodyId} className="doku-rail-section__body" hidden={!open}>
        {children}
      </div>
    </section>
  );
}
