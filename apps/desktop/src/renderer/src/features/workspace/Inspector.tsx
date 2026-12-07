/**
 * Owns: the right rail as an Inspector of panes (Document today; References,
 * Properties and Outline join behind their feature flags). With two or more
 * panes a tab strip of icons appears on top (WAI-ARIA tabs, arrows move,
 * the choice is remembered); with one pane the rail shows it directly.
 */
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Icon, Rail, useTooltip, type BootstrapIconName } from '@doku/ui';

export interface InspectorPane {
  id: string;
  label: string;
  icon: BootstrapIconName;
  content: ReactNode;
}

const STORAGE_KEY = 'doku.inspector.pane';

function readPane(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function Inspector({ label, panes }: { label: string; panes: InspectorPane[] }) {
  const [selected, setSelected] = useState<string | null>(readPane);
  const active = panes.find((pane) => pane.id === selected) ?? panes[0];
  if (!active) return null;

  const select = (id: string) => {
    setSelected(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Storage unavailable: the choice lasts for this session only.
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = panes.indexOf(active);
    const last = panes.length - 1;
    const targets: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(panes[next]!.id);
    event.currentTarget
      .querySelector<HTMLButtonElement>(`[data-pane="${panes[next]!.id}"]`)
      ?.focus();
  };

  return (
    <Rail className="inspector">
      {panes.length > 1 && (
        <div
          className="inspector__tabs"
          role="tablist"
          aria-label={label}
          onKeyDown={handleKeyDown}
        >
          {panes.map((pane) => (
            <InspectorTab key={pane.id} pane={pane} selected={pane === active} onSelect={select} />
          ))}
        </div>
      )}
      <div
        className="inspector__pane"
        role={panes.length > 1 ? 'tabpanel' : undefined}
        id={`inspector-pane-${active.id}`}
        aria-labelledby={panes.length > 1 ? `inspector-tab-${active.id}` : undefined}
      >
        {active.content}
      </div>
    </Rail>
  );
}

function InspectorTab({
  pane,
  selected,
  onSelect,
}: {
  pane: InspectorPane;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const tooltip = useTooltip(pane.label);
  return (
    <>
      <button
        type="button"
        role="tab"
        id={`inspector-tab-${pane.id}`}
        data-pane={pane.id}
        className="doku-icon-button inspector__tab"
        aria-label={pane.label}
        aria-selected={selected}
        aria-controls={`inspector-pane-${pane.id}`}
        tabIndex={selected ? 0 : -1}
        onClick={() => onSelect(pane.id)}
        {...tooltip.triggerProps}
      >
        <Icon name={pane.icon} size={16} />
      </button>
      {tooltip.bubble}
    </>
  );
}
