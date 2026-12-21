// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CanvasData } from '@doku/domain';
import { DEFAULT_FEATURE_FLAGS } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { WorkspaceExplorer } from '../workspace/WorkspaceExplorer.js';
import { CanvasEditor } from './CanvasEditor.js';
import { NewCanvasDialog } from './NewCanvasDialog.js';
import { canvasLinkText } from './useCanvasTools.js';

const BOARD: CanvasData = {
  nodes: [
    { id: 'g', type: 'group', label: 'Trip', x: -40, y: -60, width: 760, height: 300 },
    { id: 'a', type: 'text', text: 'Plan the **trip**', x: 0, y: 0, width: 260, height: 140 },
    { id: 'b', type: 'file', file: 'Places/Rome.md', x: 400, y: 0, width: 300, height: 140 },
    { id: 'c', type: 'link', url: 'https://example.org/x', x: 0, y: 400, width: 260, height: 100 },
  ],
  edges: [{ id: 'e', fromNode: 'a', fromSide: 'right', toNode: 'b', toSide: 'left', label: 'then' }],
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

let api: {
  read: ReturnType<typeof vi.fn>;
  setAside: ReturnType<typeof vi.fn>;
  createEntry: ReturnType<typeof vi.fn>;
  openExternal: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  api = {
    read: vi.fn(async (path: string) => ({ path, title: 'Rome', content: '# Rome\n\nThe capital.' })),
    setAside: vi.fn(async (path: string) => ({ path: `${path}.bak` })),
    createEntry: vi.fn(async ({ name }: { name: string }) => ({ path: `${ROOT}/Boards/${name}.md` })),
    openExternal: vi.fn(async () => undefined),
  };
  Object.defineProperty(window, 'doku', {
    configurable: true,
    value: {
      system: { logEvent: vi.fn(), openExternal: api.openExternal },
      vault: { onChange: vi.fn(() => () => undefined), read: api.read, setAside: api.setAside, createEntry: api.createEntry },
      index: { listNotes: vi.fn(async () => []), transclude: vi.fn(async () => null), resolveLinks: vi.fn(async () => []) },
      exports: { exportImage: vi.fn(async () => ({ outputPath: null })) },
    },
  });
});

afterEach(() => cleanup());

function setup(content: string = JSON.stringify(BOARD)) {
  const onChange = vi.fn();
  const openNote = vi.fn();
  const notify = vi.fn();
  const utils = render(
    <Wrapper>
      <CanvasEditor
        path={`${ROOT}/Boards/Trip.canvas`}
        vaultPath="Boards/Trip.canvas"
        vaultRoot={ROOT}
        content={content}
        onChange={onChange}
        openNote={openNote}
        notify={notify}
      />
    </Wrapper>,
  );
  const last = (): CanvasData => JSON.parse(onChange.mock.calls.at(-1)![0] as string) as CanvasData;
  const viewport = () => screen.getByRole('application');
  const node = (id: string) => utils.container.querySelector<HTMLElement>(`[data-node-id="${id}"]`)!;
  return { ...utils, onChange, openNote, notify, last, viewport, node };
}

describe('canvas editor', () => {
  it('draws every card, the group, the edge label and the note shown', async () => {
    const { node, viewport } = setup();
    expect(viewport()).toHaveAccessibleName('Canvas Trip: 4 cards and 1 connections.');
    expect(node('a')).toHaveTextContent('Plan the trip');
    expect(node('g')).toHaveTextContent('Trip');
    expect(node('c')).toHaveTextContent('example.org');
    expect(screen.getByText('then')).toBeInTheDocument();
    expect(await screen.findByText('The capital.')).toBeInTheDocument();
    expect(api.read).toHaveBeenCalledWith('Places/Rome.md');
  });

  it('adds a card with N, writes it and saves the board as JSON Canvas', () => {
    const { viewport, last, onChange } = setup();
    fireEvent.keyDown(viewport(), { key: 'n' });
    const editor = screen.getByRole('textbox', { name: 'Card text' });
    fireEvent.change(editor, { target: { value: 'New idea' } });
    fireEvent.keyDown(editor, { key: 'Escape' });
    const saved = last();
    expect(saved.nodes).toHaveLength(5);
    expect(saved.nodes.at(-1)).toMatchObject({ type: 'text', text: 'New idea', width: 260, height: 140 });
    // Written with tabs, as Obsidian writes it.
    expect(onChange.mock.calls.at(-1)![0]).toContain('\n\t"nodes": [');
  });

  it('moves the selected card with the arrows, deletes it with Delete, and undoes both', () => {
    const { node, viewport, last } = setup();
    fireEvent.focus(node('a'));
    fireEvent.keyDown(viewport(), { key: 'ArrowRight' });
    expect(last().nodes.find((item) => item.id === 'a')).toMatchObject({ x: 20, y: 0 });
    fireEvent.keyDown(viewport(), { key: 'ArrowDown', altKey: true });
    expect(last().nodes.find((item) => item.id === 'a')).toMatchObject({ x: 20, y: 1 });
    fireEvent.keyDown(viewport(), { key: 'Delete' });
    expect(last().nodes.map((item) => item.id)).toEqual(['g', 'b', 'c']);
    // Its edge went with it.
    expect(last().edges).toEqual([]);
    fireEvent.keyDown(viewport(), { key: 'z', ctrlKey: true });
    expect(last().nodes.map((item) => item.id)).toEqual(['g', 'a', 'b', 'c']);
    expect(last().edges).toHaveLength(1);
    fireEvent.keyDown(viewport(), { key: 'z', ctrlKey: true, shiftKey: true });
    expect(last().nodes.map((item) => item.id)).toEqual(['g', 'b', 'c']);
  });

  it('moves the cards of a group with it', () => {
    const { node, viewport, last } = setup();
    fireEvent.focus(node('g'));
    fireEvent.keyDown(viewport(), { key: 'ArrowLeft' });
    const at = (id: string) => last().nodes.find((item) => item.id === id)!;
    expect([at('g').x, at('a').x, at('b').x, at('c').x]).toEqual([-60, -20, 380, 0]);
  });

  it('groups, colours and aligns the selection from the toolbar', async () => {
    const { viewport, last } = setup();
    fireEvent.keyDown(viewport(), { key: 'a', ctrlKey: true });
    expect(screen.getByText('4 cards selected')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Color' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Purple' }));
    expect(last().nodes.every((item) => item.color === '6')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Align' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Top edges' }));
    expect(new Set(last().nodes.map((item) => item.y))).toEqual(new Set([-60]));
    fireEvent.click(screen.getByRole('button', { name: 'Group' }));
    const group = screen.getByRole('textbox', { name: 'Group name' });
    fireEvent.change(group, { target: { value: 'All' } });
    fireEvent.keyDown(group, { key: 'Enter' });
    expect(last().nodes[0]).toMatchObject({ type: 'group', label: 'All' });
  });

  it('edits an edge label with Enter when the edge is selected', () => {
    const { container, viewport, last } = setup();
    fireEvent.pointerDown(container.querySelector('[data-edge-id="e"] .canvas-edge__hit')!, { button: 0 });
    fireEvent.keyDown(viewport(), { key: 'Enter' });
    const label = screen.getByRole('textbox', { name: 'Connection label' });
    fireEvent.change(label, { target: { value: '' } });
    fireEvent.keyDown(label, { key: 'Enter' });
    expect(last().edges[0]).not.toHaveProperty('label');
  });

  it('opens a note card and a web card with Enter', () => {
    const { node, viewport, openNote } = setup();
    fireEvent.focus(node('b'));
    fireEvent.keyDown(viewport(), { key: 'Enter' });
    expect(openNote).toHaveBeenCalledWith('Places/Rome.md');
    fireEvent.focus(node('c'));
    fireEvent.keyDown(viewport(), { key: 'Enter' });
    expect(api.openExternal).toHaveBeenCalledWith('https://example.org/x');
  });

  it('adds a web page from the toolbar, refusing what is not a web address', async () => {
    const { last } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Add web page' }));
    const field = await screen.findByRole('textbox', { name: 'Web address' });
    fireEvent.change(field, { target: { value: 'javascript:alert(1)' } });
    fireEvent.submit(field.closest('form')!);
    expect(screen.getByText('Write a web address starting with http:// or https://.')).toBeInTheDocument();
    fireEvent.change(field, { target: { value: 'example.org/page' } });
    fireEvent.submit(field.closest('form')!);
    expect(last().nodes.at(-1)).toMatchObject({ type: 'link', url: 'https://example.org/page' });
  });

  it('shows a note dropped from the vault panel', () => {
    const { viewport, last } = setup();
    const data = { types: ['application/x-doku-note'], getData: () => `${ROOT}/Places/Naples.md`, dropEffect: 'none' };
    fireEvent.dragOver(viewport(), { dataTransfer: data });
    fireEvent.drop(viewport(), { dataTransfer: data, clientX: 0, clientY: 0 });
    expect(last().nodes.at(-1)).toMatchObject({ type: 'file', file: 'Places/Naples.md' });
  });

  it('turns a card into a note next to the canvas', async () => {
    const { node, last } = setup();
    fireEvent.focus(node('a'));
    fireEvent.click(screen.getByRole('button', { name: 'Turn into note' }));
    await waitFor(() => expect(last().nodes.find((item) => item.id === 'a')).toMatchObject({ type: 'file', file: 'Boards/Plan the trip.md' }));
    expect(api.createEntry).toHaveBeenCalledWith({ parent: 'Boards', name: 'Plan the trip', kind: 'markdown', content: 'Plan the **trip**' });
  });

  it('keeps a copy of a file it cannot read, then lets the board start over', async () => {
    const { viewport, last } = setup('{ "nodes": [ broken');
    expect(await screen.findByRole('alert')).toHaveTextContent('A copy of the file was kept as Trip.canvas.bak');
    expect(api.setAside).toHaveBeenCalledWith('Boards/Trip.canvas');
    fireEvent.keyDown(viewport(), { key: 'n' });
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Card text' }), { key: 'Escape' });
    expect(last().nodes).toHaveLength(1);
  });

  it('stays read-only when no copy of a broken file can be made', async () => {
    api.setAside.mockRejectedValueOnce(new Error('denied'));
    const { viewport, onChange } = setup('not json');
    expect(await screen.findByRole('alert')).toHaveTextContent('shown read-only');
    await act(async () => undefined);
    fireEvent.keyDown(viewport(), { key: 'n' });
    expect(screen.queryByRole('textbox', { name: 'Card text' })).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Add card' })).toBeDisabled();
  });

  it('takes a new text from outside (the file changed on disk) as the board', () => {
    const { rerender, node } = setup();
    const moved = { ...BOARD, nodes: BOARD.nodes.filter((item) => item.id !== 'c') };
    rerender(
      <Wrapper>
        <CanvasEditor
          path={`${ROOT}/Boards/Trip.canvas`}
          vaultPath="Boards/Trip.canvas"
          vaultRoot={ROOT}
          content={JSON.stringify(moved)}
          onChange={vi.fn()}
          openNote={vi.fn()}
          notify={vi.fn()}
        />
      </Wrapper>,
    );
    expect(node('c')).toBeNull();
  });

  it('shows how to start on an empty board', () => {
    setup('{}');
    expect(screen.getByText('An empty canvas')).toBeInTheDocument();
  });
});

describe('canvas around the editor', () => {
  it('gives the preview only the text of the cards to resolve links in', () => {
    expect(canvasLinkText(JSON.stringify(BOARD))).toBe('Plan the **trip**');
    expect(canvasLinkText('broken')).toBe('');
  });

  it('opens canvases from the vault panel and offers a new one', () => {
    const open = vi.fn();
    const create = vi.fn();
    render(
      <Wrapper>
        <WorkspaceExplorer
          nodes={[
            { kind: 'other', name: 'Trip.canvas', path: `${ROOT}/Trip.canvas` },
            { kind: 'other', name: 'data.json', path: `${ROOT}/data.json` },
          ]}
          onOpenFile={open}
          onCreateFile={vi.fn()}
          onCreateFolder={vi.fn()}
          onCreateCanvas={create}
        />
      </Wrapper>,
    );
    fireEvent.click(screen.getByRole('treeitem', { name: /Trip\.canvas/ }));
    fireEvent.click(screen.getByRole('treeitem', { name: /data\.json/ }));
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(`${ROOT}/Trip.canvas`);
    expect(screen.getByRole('treeitem', { name: /Trip\.canvas/ })).toHaveAttribute('title', 'Canvas: Trip.canvas');
    fireEvent.click(screen.getByRole('button', { name: 'New canvas' }));
    expect(create).toHaveBeenCalled();
  });

  it('asks the name of a new canvas, and keeps the dialog open when it cannot be created', async () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
      this.open = false;
    });
    const onCreate = vi.fn().mockRejectedValueOnce(new Error('exists')).mockResolvedValueOnce(undefined);
    render(
      <Wrapper>
        <NewCanvasDialog open onClose={vi.fn()} onCreate={onCreate} />
      </Wrapper>,
    );
    const create = screen.getByRole('button', { name: 'Create canvas' });
    expect(create).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox', { name: 'Name of the new canvas' }), { target: { value: '  Trip  ' } });
    fireEvent.click(create);
    expect(await screen.findByRole('alert')).toHaveTextContent('The canvas could not be created.');
    expect(onCreate).toHaveBeenCalledWith('Trip');
    fireEvent.submit(screen.getByRole('textbox', { name: 'Name of the new canvas' }).closest('form')!);
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });
});
