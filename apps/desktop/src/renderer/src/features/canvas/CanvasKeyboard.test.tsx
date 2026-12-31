// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CanvasData } from '@doku/domain';
import { DEFAULT_FEATURE_FLAGS } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { RenameDialog } from '../links/RenameDialog.js';
import { CanvasEditor } from './CanvasEditor.js';
import { CanvasFigure } from './CanvasEmbed.js';
import { insideVault } from './canvasInteractions.js';

const BOARD: CanvasData = {
  nodes: [
    { id: 'a', type: 'text', text: 'Plan the trip', x: 0, y: 0, width: 260, height: 140 },
    { id: 'b', type: 'file', file: 'Places/Rome.md', x: 400, y: 0, width: 300, height: 140 },
    { id: 'c', type: 'text', text: 'Budget', x: 0, y: 400, width: 260, height: 100 },
  ],
  edges: [{ id: 'e', fromNode: 'a', fromSide: 'right', toNode: 'b', toSide: 'left' }],
};
const ROOT = '/vault';

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider preference="light">
      <I18nProvider language="en">
        <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, canvas: true }}>{children}</FeatureFlagsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

let setAside: ReturnType<typeof vi.fn>;
let planRename: ReturnType<typeof vi.fn>;

beforeEach(() => {
  setAside = vi.fn(async (path: string) => ({ path: `${path}.bak` }));
  planRename = vi.fn(async () => ({ files: [], canvases: [] }));
  Object.defineProperty(window, 'doku', {
    configurable: true,
    value: {
      system: { logEvent: vi.fn(), openExternal: vi.fn(async () => undefined) },
      vault: {
        onChange: vi.fn(() => () => undefined),
        read: vi.fn(async (path: string) => ({ path, title: 'Rome', content: '# Rome' })),
        setAside,
        planRename,
      },
      index: { listNotes: vi.fn(async () => []), transclude: vi.fn(async () => null), resolveLinks: vi.fn(async () => []) },
      exports: { exportImage: vi.fn(async () => ({ outputPath: null })) },
    },
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function setup(content: string = JSON.stringify(BOARD)) {
  const onChange = vi.fn();
  const openNote = vi.fn();
  const element = (props: { content: string }) => (
    <Wrapper>
      <CanvasEditor
        path={`${ROOT}/Boards/Trip.canvas`}
        vaultPath="Boards/Trip.canvas"
        vaultRoot={ROOT}
        content={props.content}
        onChange={onChange}
        openNote={openNote}
        notify={vi.fn()}
      />
    </Wrapper>
  );
  const utils = render(element({ content }));
  const last = (): CanvasData => JSON.parse(onChange.mock.calls.at(-1)![0] as string) as CanvasData;
  const viewport = () => screen.getByRole('application');
  const node = (id: string) => utils.container.querySelector<HTMLElement>(`[data-node-id="${id}"]`)!;
  const rerender = (next: string) => utils.rerender(element({ content: next }));
  return { ...utils, onChange, openNote, last, viewport, node, rerender };
}

describe('canvas from the keyboard', () => {
  it('connects the two selected cards with C or the toolbar, from the sides that face each other', () => {
    const { node, viewport, last } = setup();
    const connect = screen.getByRole('button', { name: /Connect the two selected cards/ });
    expect(connect).toBeDisabled();
    fireEvent.pointerDown(node('a'), { button: 0 });
    fireEvent.pointerUp(window);
    fireEvent.pointerDown(node('c'), { button: 0, shiftKey: true });
    fireEvent.pointerUp(window);
    expect(connect).toBeEnabled();
    fireEvent.keyDown(viewport(), { key: 'c' });
    expect(last().edges[1]).toMatchObject({ fromNode: 'a', fromSide: 'bottom', toNode: 'c', toSide: 'top' });
    // The same pair again adds nothing.
    const calls = (last().edges ?? []).length;
    fireEvent.click(connect);
    expect(last().edges).toHaveLength(calls);
  });

  it('reaches every connection with Tab, named by its cards, and removes it with Delete', () => {
    const { container, viewport, last } = setup();
    const edge = container.querySelector<HTMLElement>('[data-edge-id="e"].canvas-edge-label')!;
    expect(edge).toHaveAttribute('tabindex', '0');
    expect(edge).toHaveAccessibleName('Connection from Plan the trip to Rome.md');
    fireEvent.focus(edge);
    expect(edge).toHaveClass('canvas-edge-label--selected');
    fireEvent.keyDown(viewport(), { key: 'Enter' });
    const label = screen.getByRole('textbox', { name: 'Connection label' });
    fireEvent.change(label, { target: { value: 'then' } });
    fireEvent.keyDown(label, { key: 'Enter' });
    expect(last().edges[0]).toMatchObject({ label: 'then' });
    fireEvent.focus(container.querySelector<HTMLElement>('[data-edge-id="e"].canvas-edge-label')!);
    fireEvent.keyDown(viewport(), { key: 'Delete' });
    expect(last().edges).toEqual([]);
  });

  it('resizes the selected card with Shift and the arrows, on the grid', () => {
    const { node, viewport, last } = setup();
    fireEvent.focus(node('a'));
    fireEvent.keyDown(viewport(), { key: 'ArrowRight', shiftKey: true });
    fireEvent.keyDown(viewport(), { key: 'ArrowDown', shiftKey: true });
    expect(last().nodes[0]).toMatchObject({ x: 0, y: 0, width: 280, height: 160 });
  });

  it('hands typed text to the tab after a pause, before the editing ends', () => {
    vi.useFakeTimers();
    const { viewport, node, onChange } = setup();
    fireEvent.focus(node('c'));
    fireEvent.keyDown(viewport(), { key: 'Enter' });
    const editor = screen.getByRole('textbox', { name: 'Card text' });
    fireEvent.change(editor, { target: { value: 'Budget: 900 €' } });
    expect(onChange).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(JSON.parse(onChange.mock.calls.at(-1)![0] as string).nodes[2].text).toBe('Budget: 900 €');
  });

  it('copies a file that broke while open aside before anything is written over it', async () => {
    const { rerender, viewport, onChange } = setup();
    rerender('{ broken');
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Trip.canvas.bak'), { timeout: 4000 });
    expect(setAside).toHaveBeenCalledWith('Boards/Trip.canvas');
    fireEvent.keyDown(viewport(), { key: 'n' });
    await waitFor(() => expect(onChange).toHaveBeenCalled());
  });

  it('does not open a file node that points outside the vault', () => {
    const outside: CanvasData = { nodes: [{ id: 'x', type: 'file', file: '../../.ssh/config', x: 0, y: 0, width: 200, height: 100 }], edges: [] };
    const { node, viewport, openNote } = setup(JSON.stringify(outside));
    fireEvent.focus(node('x'));
    fireEvent.keyDown(viewport(), { key: 'Enter' });
    expect(openNote).not.toHaveBeenCalled();
    expect(insideVault('Places/Rome.md')).toBe(true);
    for (const path of ['../x.md', '/etc/passwd', 'C:\\x.md', 'a/../../b.md', '', 'file:///etc/x.png', '%2e%2e/x.png', 'a/%2E%2E/%2e%2e/b.png']) expect(insideVault(path)).toBe(false);
  });
});

describe('canvas pictures and renames', () => {
  it('gives each picture its own clip ids', () => {
    const json = JSON.stringify(BOARD);
    const { container } = render(
      <Wrapper>
        <CanvasFigure json={json} title="One" />
        <CanvasFigure json={json} title="Two" />
      </Wrapper>,
    );
    const ids = [...container.querySelectorAll('clipPath')].map((clip) => clip.id);
    expect(ids.length).toBeGreaterThan(2);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('renames a canvas keeping its extension', async () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
      this.open = false;
    });
    render(
      <Wrapper>
        <RenameDialog
          open
          notePath="Boards/Trip.canvas"
          root={ROOT}
          tree={[]}
          onConfirm={vi.fn(async () => null)}
          errorMessage={() => 'error'}
          onClose={vi.fn()}
        />
      </Wrapper>,
    );
    const name = screen.getByRole('textbox', { name: 'Name' });
    expect(name).toHaveValue('Trip');
    fireEvent.change(name, { target: { value: 'Week' } });
    await waitFor(() => expect(planRename).toHaveBeenCalledWith({ from: 'Boards/Trip.canvas', to: 'Boards/Week.canvas' }));
  });
});
