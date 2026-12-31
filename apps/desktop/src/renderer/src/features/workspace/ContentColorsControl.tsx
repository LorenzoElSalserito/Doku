import { useMemo } from 'react';
import { Button, Icon, IconButton, Popover, usePopover } from '@doku/ui';
import type { ContentColors } from '@doku/application';

interface ContentColorsLabels {
  button: string;
  title: string;
  link: string;
  heading: string;
  code: string;
  quote: string;
  tableHeader: string;
  tableText: string;
  math: string;
  readable: string;
  reset: string;
}

interface ContentColorsControlProps {
  labels: ContentColorsLabels;
  colors: ContentColors;
  onChange: (next: ContentColors) => void;
}

type ColorFieldKey = keyof ContentColors;

/** What each swatch shows until a colour is picked: the light page's own (tokens.css). */
const FIELD_FALLBACKS: Record<ColorFieldKey, string> = {
  link: '#0070A4',
  heading: '#1A1816',
  tableHeader: '#EBF6FA',
  tableText: '#1A1816',
  math: '#1A1816',
  code: '#F4F2EE',
  quote: '#EFF7F9',
};

export function ContentColorsControl({ labels, colors, onChange }: ContentColorsControlProps) {
  const popover = usePopover();

  const fields = useMemo<Array<{ key: ColorFieldKey; label: string }>>(
    () => [
      { key: 'link', label: labels.link },
      { key: 'heading', label: labels.heading },
      { key: 'tableHeader', label: labels.tableHeader },
      { key: 'tableText', label: labels.tableText },
      { key: 'math', label: labels.math },
      { key: 'code', label: labels.code },
      { key: 'quote', label: labels.quote },
    ],
    [labels],
  );

  const hasOverrides = (Object.keys(colors) as ColorFieldKey[]).some((key) => Boolean(colors[key]));

  const setColor = (key: ColorFieldKey, value: string | null) => {
    onChange({ ...colors, [key]: value });
  };

  return (
    <div className="workspace__colors" ref={popover.containerRef}>
      <IconButton
        ref={popover.triggerRef}
        size="sm"
        label={labels.button}
        aria-haspopup="dialog"
        aria-expanded={popover.open}
        aria-controls={popover.open ? popover.panelId : undefined}
        onClick={popover.toggle}
      >
        <Icon name="palette" className="workspace__quick-action-icon" />
      </IconButton>
      <Popover
        controller={popover}
        label={labels.title}
        align="end"
        className="workspace__colors-popover"
      >
        <span className="workspace__colors-title">{labels.title}</span>
        <div className="workspace__colors-grid">
          {fields.map((field) => {
            const current = colors[field.key] ?? null;
            return (
              <div key={field.key} className="workspace__colors-field">
                <span className="workspace__colors-field-label">{field.label}</span>
                <span className="workspace__colors-field-controls">
                  <input
                    type="color"
                    className="workspace__colors-swatch"
                    value={current ?? FIELD_FALLBACKS[field.key]}
                    data-active={current !== null}
                    aria-label={field.label}
                    onChange={(event) => setColor(field.key, event.target.value.toUpperCase())}
                  />
                  {current !== null ? (
                    <button
                      type="button"
                      className="workspace__colors-clear"
                      aria-label={`${field.label} — ${labels.reset}`}
                      title={labels.reset}
                      onClick={() => setColor(field.key, null)}
                    >
                      ×
                    </button>
                  ) : null}
                </span>
              </div>
            );
          })}
        </div>
        <p className="workspace__colors-note">{labels.readable}</p>
        <div className="workspace__colors-actions">
          <Button
            variant="ghost"
            size="sm"
            disabled={!hasOverrides}
            onClick={() => onChange({ link: null, heading: null, code: null, quote: null })}
          >
            {labels.reset}
          </Button>
        </div>
      </Popover>
    </div>
  );
}
