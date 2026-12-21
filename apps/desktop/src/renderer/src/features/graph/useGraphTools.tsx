import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ListRow } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { GraphView } from './GraphView.js';
import { LocalGraphPanel } from './LocalGraphPanel.js';

interface GraphToolsInput {
  /** Vault folder on disk; null without an open vault. */
  root: string | null;
  /** Changes when the index is ready or the vault changes (data is asked again). */
  indexKey: string;
  /** Vault path of the note in the editor. */
  notePath: string | null;
  openNote: (path: string) => void;
  notify: (message: string | null) => void;
  /** Called before the graph opens (other views over the editor close). */
  onShowView: () => void;
}

export interface GraphTools {
  /** Command handlers by registry id; empty when the feature is off. */
  handlers: Record<string, () => void>;
  /** The graph view, drawn over the editor. */
  overlay: ReactNode;
  /** The local graph, for the right panel. */
  graphPane: ReactNode;
  /** The "Graph" row of the vault sidebar. */
  sidebar: ReactNode;
  /** Closes the graph view (another view opens). */
  closeView: () => void;
}

/** Graph view and local graph (PRD V2.13), behind the `graph` flag and an open vault. */
export function useGraphTools(input: GraphToolsInput): GraphTools {
  const dict = useDict();
  const flag = useFeatureFlag('graph');
  const available = flag && input.root !== null;
  const [open, setOpen] = useState(false);
  const inputRef = useRef(input);
  inputRef.current = input;

  useEffect(() => {
    if (!available) setOpen(false);
  }, [available]);

  const closeView = useCallback(() => setOpen(false), []);
  const show = useCallback(() => {
    inputRef.current.onShowView();
    setOpen(true);
  }, []);

  if (!available) return { handlers: {}, overlay: undefined, graphPane: undefined, sidebar: undefined, closeView };

  return {
    handlers: { 'vault.graph': show },
    overlay: open ? (
      <GraphView
        indexKey={input.indexKey}
        onOpenNote={(path) => {
          setOpen(false);
          input.openNote(path);
        }}
        notify={input.notify}
        onClose={closeView}
      />
    ) : undefined,
    graphPane: (
      <LocalGraphPanel
        indexKey={input.indexKey}
        notePath={input.notePath}
        onOpenNote={(path) => {
          // The note would open behind the full graph: close it first.
          setOpen(false);
          input.openNote(path);
        }}
        onOpenGraph={show}
      />
    ),
    sidebar: (
      <ul className="vault-graph-link">
        <li>
          <ListRow icon="diagram-3" label={dict.graph.open} onClick={show} />
        </li>
      </ul>
    ),
    closeView,
  };
}
