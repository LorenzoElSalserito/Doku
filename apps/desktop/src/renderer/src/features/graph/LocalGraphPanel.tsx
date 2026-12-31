import { useMemo, useState } from 'react';
import { graphCounts, localGraph, type GraphNode } from '@doku/domain';
import { Button, Icon, RailSection, SegmentedControl } from '@doku/ui';
import { countsText } from '../../i18n/countText.js';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { GraphCanvas } from './GraphCanvas.js';
import { nodeLooks, useGraphTheme } from './graphTheme.js';
import { useGraphData } from './useGraphData.js';
import { useGraphLayout } from './useGraphLayout.js';

interface LocalGraphPanelProps {
  indexKey: string;
  /** Vault path of the note in the editor; null for a file outside the vault or a draft. */
  notePath: string | null;
  onOpenNote: (path: string) => void;
  onOpenGraph: () => void;
}

type Depth = '1' | '2' | '3';

/** Depth kept for the session. */
let lastDepth: Depth = '1';

const NO_MATCHES: ReadonlySet<string> = new Set();

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);

/**
 * The local graph (PRD V2.13): the notes within 1–3 links of the note in the
 * editor, in the right panel. A click opens a note; the full graph is a
 * button away.
 */
export function LocalGraphPanel({ indexKey, notePath, onOpenNote, onOpenGraph }: LocalGraphPanelProps) {
  const dict = useDict();
  const copy = dict.graph;
  const { language } = useI18n();
  const [depth, setDepth] = useState<Depth>(lastDepth);
  const { data, failed } = useGraphData(indexKey);
  const format = new Intl.NumberFormat(language);

  const model = useMemo(
    () => (data && notePath ? localGraph(data, notePath, Number(depth)) : null),
    [data, notePath, depth],
  );
  const shown = model && model.nodes.length > 0 ? model : null;
  const laid = useGraphLayout(shown);
  const theme = useGraphTheme();
  const looks = useMemo(() => (laid ? nodeLooks(laid.model, 'folder', theme) : new Map()), [laid, theme]);

  const changeDepth = (value: Depth) => {
    lastDepth = value;
    setDepth(value);
  };
  const describe = (node: GraphNode) =>
    fill(copy.hover, { backlinks: format.format(node.backlinks), outlinks: format.format(node.outlinks) });

  let body;
  if (failed && !data) body = <p className="local-graph__note">{copy.failed}</p>;
  else if (!notePath || (data && !shown)) body = <p className="local-graph__note">{copy.local.noNote}</p>;
  else if (!laid) {
    body = (
      <p className="local-graph__note" role="status">
        {copy.laying}
      </p>
    );
  } else {
    const { notes, links } = graphCounts(laid.model);
    body = (
      <>
        <GraphCanvas
          model={laid.model}
          positions={laid.positions}
          looks={looks}
          theme={theme}
          matches={NO_MATCHES}
          centerId={notePath}
          label={countsText(copy.canvasLabel, { notes, links }, language)}
          describe={describe}
          onOpenNote={onOpenNote}
          compact
        />
        <p className="local-graph__note">
          {notes > 1
            ? fill(copy.local.summary, { notes: format.format(notes), depth })
            : copy.local.alone}
        </p>
      </>
    );
  }

  return (
    <RailSection id="inspector-graph" title={copy.local.title} grow>
      <div className="local-graph">
        <div className="local-graph__depth">
          <span className="local-graph__depth-label" aria-hidden="true">
            {copy.local.depth}
          </span>
          <SegmentedControl
            value={depth}
            onChange={changeDepth}
            ariaLabel={copy.local.depth}
            idPrefix="local-graph-depth"
            options={[
              { value: '1', label: '1' },
              { value: '2', label: '2' },
              { value: '3', label: '3' },
            ]}
          />
        </div>
        {body}
        <Button variant="secondary" size="sm" onClick={onOpenGraph}>
          <Icon name="diagram-3" size={14} />
          {copy.local.openFull}
        </Button>
      </div>
    </RailSection>
  );
}
