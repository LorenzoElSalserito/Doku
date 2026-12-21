// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GraphData } from '@doku/application';
import { DEFAULT_FEATURE_FLAGS } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { buildGraph, forceLayout } from '@doku/domain';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import type { GraphCanvasProps } from './GraphCanvas.js';
import { GraphView } from './GraphView.js';
import { LocalGraphPanel } from './LocalGraphPanel.js';
import { graphSvg } from './graphSvg.js';
import { nodeLooks, type GraphTheme } from './graphTheme.js';
import { edgeIndexes, runLayout } from './runLayout.js';
import { useGraphTools } from './useGraphTools.js';

// The drawing needs a real canvas: here it is a list of its nodes, with what the view gives it.
vi.mock('./GraphCanvas.js', async () => {
  const { forwardRef, useImperativeHandle } = await import('react');
  return {
    GraphCanvas: forwardRef(function FakeCanvas(props: GraphCanvasProps, ref) {
      useImperativeHandle(ref, () => ({ png: () => 'cG5n', fit: vi.fn(), zoomBy: vi.fn() }));
      return (
        <ul aria-label={props.label} data-center={props.centerId ?? ''}>
          {props.model.nodes.map((node) => (
            <li key={node.id} data-match={props.matches.has(node.id) ? 'yes' : 'no'}>
              <button type="button" onClick={() => node.path && props.onOpenNote(node.path)}>
                {node.label}
              </button>
              <span>{props.describe(node)}</span>
            </li>
          ))}
        </ul>
      );
    }),
  };
});

const DATA: GraphData = {
  notes: [
    { path: 'Home.md', title: 'Home', tags: ['hub'], journal: false },
    { path: 'Projects/Doku.md', title: 'Doku', tags: ['project'], journal: false },
    { path: 'Projects/Kite.md', title: 'Kite', tags: ['project'], journal: false },
    { path: 'journals/2026_12_18.md', title: '2026-12-18', tags: [], journal: true },
    { path: 'Lonely.md', title: 'Lonely', tags: [], journal: false },
  ],
  links: [
    { from: 'Home.md', to: 'Projects/Doku.md' },
    { from: 'Home.md', to: 'Projects/Kite.md' },
    { from: 'Projects/Kite.md', to: 'Projects/Doku.md' },
    { from: 'journals/2026_12_18.md', to: 'Home.md' },
  ],
};

const THEME: GraphTheme = {
  palette: ['#111111', '#222222'],
  neutral: '#999999',
  tag: '#777777',
  edge: '#888888',
  match: '#00a3ee',
  center: '#0070a4',
  label: '#1a1816',
  surface: '#fdfbf7',
  font: 'Inter',
};

let exportImage: ReturnType<typeof vi.fn>;

function wrapper({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider preference="light">
      <I18nProvider language="en">
        <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, graph: true }}>{children}</FeatureFlagsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

beforeEach(() => {
  exportImage = vi.fn(async () => ({ outputPath: '/home/me/Graph.svg' }));
  Object.defineProperty(window, 'doku', {
    configurable: true,
    value: {
      system: { logEvent: vi.fn() },
      vault: { onChange: vi.fn(() => () => undefined) },
      index: { graph: vi.fn(async () => DATA) },
      exports: { exportImage },
    },
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const notes = () => within(screen.getByRole('list', { name: /^Graph of/ })).getAllByRole('button').map((b) => b.textContent);

describe('graph view', () => {
  it('draws every note with its counts, and filters change what it shows', async () => {
    render(<GraphView indexKey="k" onOpenNote={vi.fn()} notify={vi.fn()} onClose={vi.fn()} />, { wrapper });
    expect(await screen.findByRole('list', { name: 'Graph of 5 notes and 4 links. Arrow keys move it, plus and minus zoom, 0 fits it to the view.' })).toBeInTheDocument();
    expect(screen.getByText('Notes: 5 · links: 4')).toBeInTheDocument();
    expect(screen.getByText('Backlinks: 2 · links out: 0')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('switch', { name: 'Notes without links' }));
    await waitFor(() => expect(notes()).not.toContain('Lonely'));
    fireEvent.click(screen.getByRole('switch', { name: 'Daily notes' }));
    await waitFor(() => expect(notes()).toEqual(['Home', 'Doku', 'Kite']));
    fireEvent.change(screen.getByRole('combobox', { name: 'Folder' }), { target: { value: 'Projects' } });
    await waitFor(() => expect(notes()).toEqual(['Doku', 'Kite']));
    fireEvent.change(screen.getByRole('combobox', { name: 'Folder' }), { target: { value: '' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Tag' }), { target: { value: 'hub' } });
    await waitFor(() => expect(notes()).toEqual(['Home']));
    fireEvent.change(screen.getByRole('combobox', { name: 'Tag' }), { target: { value: '' } });
    fireEvent.click(screen.getByRole('switch', { name: 'Tags as nodes' }));
    await waitFor(() => expect(notes()).toContain('#project'));
  });

  it('highlights what the search finds, and Enter opens the best match', async () => {
    const onOpenNote = vi.fn();
    render(<GraphView indexKey="k" onOpenNote={onOpenNote} notify={vi.fn()} onClose={vi.fn()} />, { wrapper });
    await screen.findByRole('list', { name: /^Graph of/ });
    const search = screen.getByRole('searchbox', { name: 'Find in the graph' });
    fireEvent.change(search, { target: { value: 'ki' } });
    expect(screen.getByText('Found: 1 · Enter opens the first')).toBeInTheDocument();
    expect(screen.getByText('Kite').closest('li')).toHaveAttribute('data-match', 'yes');
    expect(screen.getByText('Home').closest('li')).toHaveAttribute('data-match', 'no');
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(onOpenNote).toHaveBeenCalledWith('Projects/Kite.md');
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.getByText('No note matches “zzz”.')).toBeInTheDocument();
  });

  it('opens a note on click and saves the graph as SVG or PNG', async () => {
    const onOpenNote = vi.fn();
    const notify = vi.fn();
    render(<GraphView indexKey="k" onOpenNote={onOpenNote} notify={notify} onClose={vi.fn()} />, { wrapper });
    fireEvent.click(await screen.findByRole('button', { name: 'Doku' }));
    expect(onOpenNote).toHaveBeenCalledWith('Projects/Doku.md');

    fireEvent.click(screen.getByRole('button', { name: 'Save as image' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Save as SVG' }));
    });
    expect(exportImage).toHaveBeenCalledWith(expect.objectContaining({ format: 'svg', name: 'Graph' }));
    expect(exportImage.mock.calls[0]![0].data).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    expect(notify).toHaveBeenCalledWith('Graph saved to /home/me/Graph.svg.');

    fireEvent.click(screen.getByRole('button', { name: 'Save as image' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Save as PNG' }));
    });
    expect(exportImage).toHaveBeenLastCalledWith({ format: 'png', name: 'Graph', data: 'cG5n' });
  });

  it('says so when the index cannot answer, and Escape closes it', async () => {
    window.doku.index.graph = vi.fn(async () => {
      throw new Error('down');
    });
    const onClose = vi.fn();
    render(<GraphView indexKey="k" onOpenNote={vi.fn()} notify={vi.fn()} onClose={onClose} />, { wrapper });
    expect(await screen.findByRole('alert')).toHaveTextContent('The graph could not be loaded.');
    fireEvent.keyDown(screen.getByRole('heading', { name: 'Graph' }), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});

describe('local graph', () => {
  it('shows the notes around the open note at the chosen depth', async () => {
    const onOpenGraph = vi.fn();
    render(<LocalGraphPanel indexKey="k" notePath="Projects/Kite.md" onOpenNote={vi.fn()} onOpenGraph={onOpenGraph} />, {
      wrapper,
    });
    const drawing = await screen.findByRole('list', { name: /^Graph of/ });
    expect(drawing).toHaveAttribute('data-center', 'Projects/Kite.md');
    expect(notes()).toEqual(['Kite', 'Home', 'Doku']);
    expect(screen.getByText('Notes: 3 · depth 1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: '2' }));
    await waitFor(() => expect(notes()).toEqual(['Kite', 'Home', 'Doku', '2026-12-18']));
    fireEvent.click(screen.getByRole('button', { name: 'Open the full graph' }));
    expect(onOpenGraph).toHaveBeenCalled();
  });

  it('asks for a vault note, and says when a note has no links', async () => {
    const { rerender } = render(
      <LocalGraphPanel indexKey="k" notePath={null} onOpenNote={vi.fn()} onOpenGraph={vi.fn()} />,
      { wrapper },
    );
    expect(screen.getByText('Open a note of the vault to see the notes around it.')).toBeInTheDocument();
    rerender(<LocalGraphPanel indexKey="k" notePath="Lonely.md" onOpenNote={vi.fn()} onOpenGraph={vi.fn()} />);
    expect(await screen.findByText('No links to or from this note yet.')).toBeInTheDocument();
  });
});

describe('graph tools', () => {
  const input = { root: '/vault', indexKey: 'k', notePath: 'Home.md', openNote: vi.fn(), notify: vi.fn(), onShowView: vi.fn() };

  it('opens the graph from the command, closing other views first', () => {
    const onShowView = vi.fn();
    const { result } = renderHook(() => useGraphTools({ ...input, onShowView }), { wrapper });
    expect(result.current.overlay).toBeUndefined();
    expect(result.current.graphPane).toBeDefined();
    act(() => result.current.handlers['vault.graph']!());
    expect(onShowView).toHaveBeenCalled();
    expect(result.current.overlay).toBeDefined();
    act(() => result.current.closeView());
    expect(result.current.overlay).toBeUndefined();
  });

  it('offers nothing without a vault or with the flag off', () => {
    const noVault = renderHook(() => useGraphTools({ ...input, root: null }), { wrapper });
    expect(noVault.result.current.handlers).toEqual({});
    const off = renderHook(() => useGraphTools(input), {
      wrapper: ({ children }) => (
        <ThemeProvider preference="light">
          <I18nProvider language="en">
            <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, graph: false }}>{children}</FeatureFlagsProvider>
          </I18nProvider>
        </ThemeProvider>
      ),
    });
    expect(off.result.current.handlers).toEqual({});
    expect(off.result.current.sidebar).toBeUndefined();
  });
});

describe('layout and export', () => {
  it('lays out on the main thread where there is no worker, in node order', async () => {
    const model = buildGraph(DATA);
    expect([...edgeIndexes(model)]).toEqual([0, 1, 0, 2, 2, 1, 3, 0]);
    const positions = await runLayout(model);
    expect(positions).toEqual(forceLayout(5, [0, 1, 0, 2, 2, 1, 3, 0]));
  });

  it('writes a standalone SVG with escaped labels and the theme colours', () => {
    const data: GraphData = {
      notes: [
        { path: 'a.md', title: 'R&D <draft>', tags: [], journal: false },
        { path: 'b.md', title: 'B', tags: [], journal: false },
      ],
      links: [{ from: 'a.md', to: 'b.md' }],
    };
    const model = buildGraph(data);
    const svg = graphSvg(model, new Float64Array([0, 0, 100, 50]), nodeLooks(model, 'folder', THEME), THEME);
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="[\d.]+" height="[\d.]+"/);
    expect(svg).toContain('R&amp;D &lt;draft&gt;');
    expect(svg).toContain('fill="#fdfbf7"');
    expect(svg).toContain('stroke="#888888"');
    expect(svg.match(/<circle /g)).toHaveLength(2);
    expect(svg.match(/<line /g)).toHaveLength(1);
    expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
  });
});
