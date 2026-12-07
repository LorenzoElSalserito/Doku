import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Icon } from './Icon.js';
import type { BootstrapIconName } from '../icons/bootstrapIcons.generated.js';

export interface ListRowProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string;
  meta?: string;
  icon?: BootstrapIconName;
  /** The row stands for what is open now (`aria-current="page"`). */
  current?: boolean;
}

/** One compact, clickable row of a list: icon, label, one line of meta. */
export const ListRow = forwardRef<HTMLButtonElement, ListRowProps>(function ListRow(
  { label, meta, icon, current = false, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-current={current ? 'page' : undefined}
      className={['doku-list-row', className].filter(Boolean).join(' ')}
      {...rest}
    >
      {icon && <Icon name={icon} size={14} className="doku-list-row__icon" />}
      <span className="doku-list-row__copy">
        <span className="doku-list-row__label">{label}</span>
        {meta && <span className="doku-list-row__meta">{meta}</span>}
      </span>
    </button>
  );
});
