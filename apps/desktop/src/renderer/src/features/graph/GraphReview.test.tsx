// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GraphData } from '@doku/application';
import { DEFAULT_FEATURE_FLAGS } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { buildGraph, DEFAULT_GRAPH_FILTERS } from '@doku/domain';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import type { GraphCanvasProps } from './GraphCanvas.js';
import { GraphView } from './GraphView.js';
import { graphSvg } from './graphSvg.js';
import { nodeLooks, useGraphTheme, type GraphTheme } from './graphTheme.js';
import { useGraphData } from './useGraphData.js';
import { useGraphLayout } from './useGraphLayout.js';

vi.mock('./GraphCanvas.js', async () => {
  const { forwardRef, useImperativeHandle } = await import('react');
  return {
    GraphCanvas: forwardRef(function FakeCanvas(props: GraphCanvasProps, ref) {
      useImperativeHandle(ref, () => ({ png: () => 'cG5n', fit: vi.fn(), zoomBy: vi.fn() }));
      return (
        <ul aria-label={props.label}>
          {props.model.nodes.map((node) => (
            <li key={node.id}>{node.label}</li>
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
  ],
  links: [
    { from: 'Home.md', to: 'Projects/Doku.md' },
    { from: 'Projects/Kite.md', to: 'Projects/Doku.md' },
  ],
};

let graph: ReturnType<typeof vi.fn>;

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
  graph = vi.fn(async () => DATA);
  Object.defineProperty(window, 'doku', {
    configurable: true,
    value: {
      system: { logEvent: vi.fn() },
      vault: { onChange: vi.fn(() => () => undefined) },
      index: { graph },
      exports: { exportImage: vi.fn() },
    },
  });
});

afterEach(() => {
  cleanup();
  document.documentElement.style.removeProperty('--color-text-primary');
});

describe('graph view, counts and states', () => {
  it('keeps counting notes and links when tags are drawn as nodes', async () => {
    render(<GraphView indexKey="k" onOpenNote={vi.fn()} notify={vi.fn()} onClose={vi.fn()} />, { wrapper });
    expect(await screen.findByText('Notes: 3 · links: 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Tags as nodes' }));
    expect(await screen.findByText('#project')).toBeInTheDocument();
    expect(screen.getByText('Notes: 3 · links: 2')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: /^Graph of 3 notes and 2 links\./ })).toBeInTheDocument();
  });

  it('Enter on a search that finds only a tag filters by that tag', async () => {
    render(<GraphView indexKey="k" onOpenNote={vi.fn()} notify={vi.fn()} onClose={vi.fn()} />, { wrapper });
    await screen.findByText('#project');
    const search = screen.getByRole('searchbox', { name: 'Find in the graph' });
    fireEvent.change(search, { target: { value: '#hub' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Tag' })).toHaveValue('hub'));
  });

  it('says so when the vault has no notes, and offers no image to save', async () => {
    graph.mockResolvedValue({ notes: [], links: [] });
    render(<GraphView indexKey="k" onOpenNote={vi.fn()} notify={vi.fn()} onClose={vi.fn()} />, { wrapper });
    expect(await screen.findByText('No notes in this vault yet: the graph appears with the first one.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save as image' })).toBeDisabled();
  });
});

describe('graph drawing', () => {
  it('reads the colours again when the theme changes on the page', async () => {
    const { result } = renderHook(() => useGraphTheme());
    act(() => document.documentElement.style.setProperty('--color-text-primary', '#123456'));
    await waitFor(() => expect(result.current.label).toBe('#123456'));
  });

  it('keeps the drawing for a model that draws the same, and the previous one until a new layout arrives', async () => {
    const first = buildGraph(DATA);
    const { result, rerender } = renderHook(({ model }) => useGraphLayout(model), { initialProps: { model: first } });
    await waitFor(() => expect(result.current).not.toBeNull());
    const drawn = result.current;

    rerender({ model: buildGraph(DATA) });
    expect(result.current).toBe(drawn);

    const other = buildGraph(DATA, { ...DEFAULT_GRAPH_FILTERS, tagNodes: true });
    rerender({ model: other });
    expect(result.current).toBe(drawn);
    await waitFor(() => expect(result.current?.model).toBe(other));
  });

  it('draws again when only a tag changes, since colouring by tag reads it', async () => {
    const first = buildGraph(DATA);
    const { result, rerender } = renderHook(({ model }) => useGraphLayout(model), { initialProps: { model: first } });
    await waitFor(() => expect(result.current?.model).toBe(first));
    const retagged = buildGraph({ ...DATA, notes: DATA.notes.map((n) => (n.path === 'Home.md' ? { ...n, tags: ['area'] } : n)) });
    rerender({ model: retagged });
    await waitFor(() => expect(result.current?.model).toBe(retagged));
  });

  it("never shows another vault's notes while the new vault's load", async () => {
    let answer: (data: GraphData) => void = () => undefined;
    const { result, rerender } = renderHook(({ indexKey }) => useGraphData(indexKey), { initialProps: { indexKey: 'one' } });
    await waitFor(() => expect(result.current.data).toEqual(DATA));
    graph.mockImplementation(() => new Promise<GraphData>((resolve) => (answer = resolve)));
    rerender({ indexKey: 'two' });
    expect(result.current.data).toBeNull();
    act(() => answer(DATA));
    await waitFor(() => expect(result.current.data).toEqual(DATA));
  });

  it('leaves characters XML forbids out of the SVG', () => {
    const data: GraphData = { notes: [{ path: 'a.md', title: 'Bell\u0007 \uD800 <ok>', tags: [], journal: false }], links: [] };
    const model = buildGraph(data);
    const theme: GraphTheme = {
      palette: ['#111111'],
      neutral: '#999999',
      tag: '#777777',
      edge: '#888888',
      match: '#00a3ee',
      center: '#0070a4',
      label: '#1a1816',
      surface: '#fdfbf7',
      font: 'Inter',
    };
    const svg = graphSvg(model, new Float64Array([0, 0]), nodeLooks(model, 'folder', theme), theme);
    expect(svg).toContain('Bell  &lt;ok&gt;');
    expect(svg.includes('\u0007') || svg.includes('\uD800')).toBe(false);
  });
});
