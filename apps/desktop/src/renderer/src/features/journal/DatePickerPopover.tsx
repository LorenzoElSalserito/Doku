import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@doku/ui';
import type { IsoDate } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';
import { MiniCalendar } from './MiniCalendar.js';

interface DatePickerPopoverProps {
  /** Window coordinates of the caret. */
  anchor: { left: number; top: number; bottom: number };
  title: string;
  today: IsoDate;
  onPick: (date: IsoDate) => void;
  onRemove: () => void;
  /** Escape, a click outside, or after a pick. */
  onClose: () => void;
}

const WIDTH = 272;
const HEIGHT = 340;
const MARGIN = 8;

/**
 * A calendar under the caret for `/scheduled` and `/deadline`: the focus
 * starts on today, arrows move, Enter picks, Escape gives the focus back to
 * the editor.
 */
export function DatePickerPopover({ anchor, title, today, onPick, onRemove, onClose }: DatePickerPopoverProps) {
  const copy = useDict().tasks;
  const [selected, setSelected] = useState(today);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, [onClose]);

  const below = anchor.bottom + MARGIN + HEIGHT <= window.innerHeight;
  const top = below ? anchor.bottom + MARGIN : Math.max(MARGIN, anchor.top - MARGIN - HEIGHT);
  const left = Math.min(Math.max(MARGIN, anchor.left - 16), window.innerWidth - WIDTH - MARGIN);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  };

  return (
    <div
      ref={ref}
      className="date-picker"
      role="dialog"
      aria-label={title}
      style={{ top, left, width: WIDTH }}
      onKeyDown={handleKeyDown}
    >
      <p className="date-picker__title">{title}</p>
      <MiniCalendar
        today={today}
        selected={selected}
        onSelect={setSelected}
        onPick={(date) => {
          onPick(date);
          onClose();
        }}
        label={title}
        autoFocus
      />
      <div className="date-picker__actions">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onRemove();
            onClose();
          }}
        >
          {copy.removeDate}
        </Button>
      </div>
    </div>
  );
}
