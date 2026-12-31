import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  DEFAULT_GRAPH_FILTERS,
  buildGraph,
  folderOfPath,
  graphCounts,
  matchGraphNodes,
  normalizeForSearch,
  tagWithAncestors,
  type ColorBy,
  type GraphFilters,
  type GraphModel,
  type GraphNode,
} from '@doku/domain';
import { Icon, IconButton, Input, Menu, SegmentedControl, Switch } from '@doku/ui';
import { countsText } from '../../i18n/countText.js';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useEmptyText } from '../vault/indexReady.js';
import { useOverlayView } from '../journal/useOverlayView.js';
import { GraphCanvas, type GraphCanvasHandle } from './GraphCanvas.js';
import { graphSvg } from './graphSvg.js';
import { nodeLooks, useGraphTheme } from './graphTheme.js';
import { useGraphData } from './useGraphData.js';
import { useGraphLayout } from './useGraphLayout.js';

interface GraphViewProps {
  indexKey: string;
  onOpenNote: (path: string) => void;
  notify: (message: string | null) => void;
  onClose: () => void;
}

/** Filters and colours kept for the session, so the graph opens as it was left. */
let lastFilters: GraphFilters = DEFAULT_GRAPH_FILTERS;
let lastColorBy: ColorBy = 'folder';

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);

/** Every folder that holds a note, ancestors included, sorted. */
function foldersOf(paths: readonly string[]): string[] {
  const folders = new Set<string>();
  for (const path of paths) {
    let folder = folderOfPath(path);
    while (folder !== '') {
      folders.add(folder);
      folder = folderOfPath(folder);
    }
  }
  return [...folders].sort((a, b) => a.localeCompare(b));
}

/**
 * The graph of the vault (PRD V2.13): notes as nodes, links as edges, sized
 * by backlinks and coloured by folder or tag; filters, search that
 * highlights, zoom, PNG/SVG export. A view over the editor, not a file;
 * Escape goes back to the editor.
 */
export function GraphView({ indexKey, onOpenNote, notify, onClose }: GraphViewProps) {
  const dict = useDict();
  const copy = dict.graph;
  const emptyText = useEmptyText();
  const { language } = useI18n();
  const headingId = useId();
  const searchId = useId();
  const { viewRef, headingRef } = useOverlayView(onClose);
  const canvasRef = useRef<GraphCanvasHandle>(null);
  const [filters, setFilters] = useState<GraphFilters>(lastFilters);
  const [colorBy, setColorBy] = useState<ColorBy>(lastColorBy);
  const [query, setQuery] = useState('');
  const { data, failed } = useGraphData(indexKey);
  const format = new Intl.NumberFormat(language);

  const folders = useMemo(() => foldersOf(data?.notes.map((note) => note.path) ?? []), [data]);
  const tags = useMemo(
    () => [...new Set(data?.notes.flatMap((note) => note.tags.flatMap(tagWithAncestors)) ?? [])].sort(),
    [data],
  );
  // A folder or tag that left the vault no longer filters.
  const effective = useMemo<GraphFilters>(
    () => ({
      ...filters,
      folder: filters.folder === '' || folders.includes(filters.folder) ? filters.folder : '',
      tags: filters.tags.filter((tag) => tags.includes(tag)),
    }),
    [filters, folders, tags],
  );
  const model = useMemo(() => (data ? buildGraph(data, effective) : null), [data, effective]);
  const laid = useGraphLayout(model);
  const theme = useGraphTheme();
  // Looks follow what is drawn: until a new layout arrives, the previous drawing stays.
  const looks = useMemo(() => (laid ? nodeLooks(laid.model, colorBy, theme) : new Map()), [laid, colorBy, theme]);
  const matches = useMemo(() => (laid ? matchGraphNodes(laid.model, query) : new Set<string>()), [laid, query]);

  const changeFilters = (patch: Partial<GraphFilters>) => {
    const next = { ...effective, ...patch };
    lastFilters = next;
    setFilters(next);
  };
  const changeColorBy = (value: ColorBy) => {
    lastColorBy = value;
    setColorBy(value);
  };

  const firstMatch = (): GraphNode | undefined => {
    if (!laid) return undefined;
    const wanted = normalizeForSearch(query.trim());
    const found = laid.model.nodes.filter((node) => matches.has(node.id));
    return found.find((node) => normalizeForSearch(node.label) === wanted) ?? found[0];
  };
  const openNode = (node: GraphNode) => {
    if (node.path) onOpenNote(node.path);
    else if (node.tag) changeFilters({ tags: [node.tag] });
  };
  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    const node = firstMatch();
    if (!node) return;
    event.preventDefault();
    openNode(node);
  };

  const save = (kind: 'png' | 'svg') => {
    if (!laid) return;
    const content = kind === 'svg' ? graphSvg(laid.model, laid.positions, looks, theme) : canvasRef.current?.png();
    if (!content) return;
    window.doku.exports
      .exportImage({ format: kind, name: copy.title, data: content })
      .then(({ outputPath }) => {
        if (outputPath) notify(fill(copy.exported, { path: outputPath }));
      })
      .catch(() => notify(copy.exportFailed));
  };

  const formatCounts = (counted: GraphModel) => {
    const { notes, links } = graphCounts(counted);
    return { notes: format.format(notes), links: format.format(links) };
  };
  const counts = model ? formatCounts(model) : null;
  const drawn = laid && laid.model.nodes.length > 0 ? laid : null;
  const describe = (node: GraphNode) =>
    node.kind === 'tag'
      ? fill(copy.hoverTag, { count: format.format(node.backlinks) })
      : fill(copy.hover, { backlinks: format.format(node.backlinks), outlinks: format.format(node.outlinks) });

  const searchStatus =
    query.trim() === '' || !laid
      ? ''
      : matches.size > 0
        ? fill(copy.found, { count: format.format(matches.size) })
        : fill(copy.notFound, { query: query.trim() });

  return (
    <section className="overlay-page graph-view" aria-labelledby={headingId} data-testid="graph-view" ref={viewRef}>
      <header className="overlay-page__header">
        <div className="overlay-page__title-row">
          <span className="overlay-page__icon" aria-hidden="true">
            <Icon name="diagram-3" size={20} />
          </span>
          <h2 id={headingId} ref={headingRef} className="overlay-page__title" tabIndex={-1}>
            {copy.title}
          </h2>
          <div className="graph-view__actions">
            <IconButton label={copy.zoomOut} size="sm" disabled={!laid} onClick={() => canvasRef.current?.zoomBy(0.8)}>
              <Icon name="zoom-out" size={16} />
            </IconButton>
            <IconButton label={copy.zoomIn} size="sm" disabled={!laid} onClick={() => canvasRef.current?.zoomBy(1.25)}>
              <Icon name="zoom-in" size={16} />
            </IconButton>
            <IconButton label={copy.fit} size="sm" disabled={!laid} onClick={() => canvasRef.current?.fit()}>
              <Icon name="fullscreen" size={16} />
            </IconButton>
            {drawn && model && model.nodes.length > 0 ? (
              <Menu
                label={copy.exportMenu}
                iconOnly
                align="end"
                trigger={<Icon name="download" size={16} />}
                entries={[
                  { kind: 'item', key: 'png', label: copy.exportPng, icon: 'filetype-png', onSelect: () => save('png') },
                  { kind: 'item', key: 'svg', label: copy.exportSvg, icon: 'filetype-svg', onSelect: () => save('svg') },
                ]}
              />
            ) : (
              <IconButton label={copy.exportMenu} size="sm" disabled>
                <Icon name="download" size={16} />
              </IconButton>
            )}
          </div>
          <IconButton label={copy.close} onClick={onClose}>
            <Icon name="x-lg" size={16} />
          </IconButton>
        </div>
        <div className="overlay-page__toolbar graph-view__toolbar">
          {counts ? <p className="overlay-page__summary">{fill(copy.summary, counts)}</p> : null}
          <div className="graph-view__search">
            <label htmlFor={searchId} className="sr-only">
              {copy.searchLabel}
            </label>
            <Icon name="search" size={14} className="graph-view__search-icon" />
            <Input
              id={searchId}
              type="search"
              className="graph-view__search-input"
              placeholder={copy.searchPlaceholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onSearchKeyDown}
              aria-describedby={`${searchId}-status`}
              autoComplete="off"
              spellCheck={false}
            />
            <span id={`${searchId}-status`} className="graph-view__search-status" role="status">
              {searchStatus}
            </span>
          </div>
        </div>
        <div className="graph-view__filters">
          <label className="graph-view__field">
            <span>{copy.folder}</span>
            <select
              className="graph-view__select"
              value={effective.folder}
              onChange={(event) => changeFilters({ folder: event.target.value })}
            >
              <option value="">{copy.allFolders}</option>
              {folders.map((folder) => (
                <option key={folder} value={folder}>
                  {folder}
                </option>
              ))}
            </select>
          </label>
          <label className="graph-view__field">
            <span>{copy.tag}</span>
            <select
              className="graph-view__select"
              value={effective.tags[0] ?? ''}
              onChange={(event) => changeFilters({ tags: event.target.value ? [event.target.value] : [] })}
            >
              <option value="">{copy.allTags}</option>
              {tags.map((tag) => (
                <option key={tag} value={tag}>
                  #{tag}
                </option>
              ))}
            </select>
          </label>
          <label className="graph-view__switch">
            <Switch checked={effective.orphans} onChange={(event) => changeFilters({ orphans: event.target.checked })} />
            <span>{copy.orphans}</span>
          </label>
          <label className="graph-view__switch">
            <Switch checked={effective.journal} onChange={(event) => changeFilters({ journal: event.target.checked })} />
            <span>{copy.journal}</span>
          </label>
          <label className="graph-view__switch">
            <Switch checked={effective.tagNodes} onChange={(event) => changeFilters({ tagNodes: event.target.checked })} />
            <span>{copy.tagNodes}</span>
          </label>
          <div className="graph-view__color">
            <span className="graph-view__color-label" aria-hidden="true">
              {copy.colorBy}
            </span>
            <SegmentedControl
              value={colorBy}
              onChange={changeColorBy}
              ariaLabel={copy.colorBy}
              idPrefix="graph-color"
              options={[
                { value: 'folder', label: copy.byFolder },
                { value: 'tag', label: copy.byTag },
              ]}
            />
          </div>
        </div>
      </header>
      <div className="graph-view__body">
        {failed && !data ? (
          <p className="overlay-page__error" role="alert">
            {copy.failed}
          </p>
        ) : data && data.notes.length === 0 ? (
          <p className="overlay-page__empty">{emptyText(copy.emptyVault)}</p>
        ) : model && model.nodes.length === 0 ? (
          <p className="overlay-page__empty">{emptyText(copy.empty)}</p>
        ) : drawn ? (
          <GraphCanvas
            ref={canvasRef}
            model={drawn.model}
            positions={drawn.positions}
            looks={looks}
            theme={theme}
            matches={matches}
            label={countsText(copy.canvasLabel, graphCounts(drawn.model), language)}
            describe={describe}
            onOpenNote={onOpenNote}
            onOpenTag={(tag) => changeFilters({ tags: [tag] })}
          />
        ) : (
          <p className="graph-view__laying" role="status">
            <Icon name="arrow-repeat" size={14} className="graph-view__spinner" />
            {copy.laying}
          </p>
        )}
      </div>
    </section>
  );
}
