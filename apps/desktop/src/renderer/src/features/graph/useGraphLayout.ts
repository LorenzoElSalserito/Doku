import { useEffect, useState } from 'react';
import type { GraphModel } from '@doku/domain';
import { runLayout, type GraphPositions } from './runLayout.js';

export interface LaidGraph {
  model: GraphModel;
  positions: GraphPositions;
}

/** Everything a drawing shows: two models with the same signature draw the same. */
export function graphSignature(model: GraphModel): string {
  const nodes = model.nodes.map((node) =>
    [node.id, node.kind, node.label, node.path ?? '', node.folder, node.tag ?? '', node.backlinks, node.outlinks].join('\u0000'),
  );
  const edges = model.edges.map((edge) => `${edge.source}\u0000${edge.target}\u0000${edge.kind}`);
  return `${nodes.join('\u0001')}\u0002${edges.join('\u0001')}`;
}

/**
 * Positions for `model`. A model that draws the same as the last one keeps
 * its drawing (no relayout, zoom and pan stay); a different one keeps showing
 * the previous drawing until its own positions arrive. Null only before the
 * first layout and when there is no model.
 */
export function useGraphLayout(model: GraphModel | null): LaidGraph | null {
  const [tracked, setTracked] = useState<{ input: GraphModel | null; stable: GraphModel | null }>({
    input: model,
    stable: model,
  });
  let stable = tracked.stable;
  if (tracked.input !== model) {
    stable = model && tracked.stable && graphSignature(model) === graphSignature(tracked.stable) ? tracked.stable : model;
    setTracked({ input: model, stable });
  }
  const [laid, setLaid] = useState<LaidGraph | null>(null);

  useEffect(() => {
    if (!stable) {
      setLaid(null);
      return undefined;
    }
    let cancelled = false;
    void runLayout(stable).then((positions) => {
      if (!cancelled) setLaid({ model: stable, positions });
    });
    return () => {
      cancelled = true;
    };
  }, [stable]);

  return stable ? laid : null;
}
