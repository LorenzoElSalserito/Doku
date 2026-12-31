// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CanvasData } from '@doku/domain';
import { DEFAULT_FEATURE_FLAGS } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { CanvasEditor } from './CanvasEditor.js';
import { handOverDraft } from '../workspace/state/handOverDraft.js';

const card = (id: string, text: string, x = 0) => ({ id, type: 'text', text, x, y: 0, width: 260, height: 140 });
const board = (nodes: object[], edges: object[] = []) => JSON.stringify({ nodes, edges });
const ONE = card('a', 'one');
const TWO = card('b', 'two', 400);
const LINE = { id: 'e', fromNode: 'a', toNode: 'b', label: 'then' };

/** An open canvas that another program writes too: what is being typed stays, whatever they changed. */
describe('a canvas changed elsewhere while it is open', () => {
  const setAside = vi.fn(async (path: string) => ({ path: `${path}.bak` }));
  const notify = vi.fn();
  let content = '';
  let writes = 0;
  let outside: (text: string) => void;

  function Tab({ first }: { first: string }) {
    const [text, setText] = useState(first);
    content = text;
    outside = (next) => act(() => setText(next));
    const write = (next: string) => {
      writes += 1;
      setText(next);
    };
    return (
      <CanvasEditor path="/vault/T.canvas" vaultPath="T.canvas" vaultRoot="/vault" content={text} onChange={write} openNote={vi.fn()} notify={notify} />
    );
  }

  const open = (first: string) =>
    render(
      <ThemeProvider preference="light">
        <I18nProvider language="en">
          <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, canvas: true }}>
            <Tab first={first} />
          </FeatureFlagsProvider>
        </I18nProvider>
      </ThemeProvider>,
    ).container;
  const saved = () => JSON.parse(content) as CanvasData;
  const texts = () => saved().nodes.map((node) => (node.type === 'text' ? node.text : ''));
  const field = () => screen.queryByRole<HTMLTextAreaElement>('textbox', { name: 'Card text' });
  const type = (value: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value } });
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const edit = (container: HTMLElement, id: string) => {
    fireEvent.focus(container.querySelector(`[data-node-id="${id}"]`)!);
    fireEvent.keyDown(screen.getByRole('application'), { key: 'Enter' });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    writes = 0;
    Object.defineProperty(window, 'doku', {
      configurable: true,
      value: {
        system: { logEvent: vi.fn() },
        vault: { onChange: () => () => undefined, read: vi.fn(), setAside },
        index: { listNotes: vi.fn(async () => []), transclude: vi.fn(async () => null), resolveLinks: vi.fn(async () => []) },
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it.each([0, 2000])('keeps a card being written that the other version does not have (%i ms after the last key)', async (pause) => {
    open(board([ONE]));
    fireEvent.keyDown(screen.getByRole('application'), { key: 'n' });
    type('my words');
    await pass(pause);
    outside(board([ONE, TWO]));
    expect(field()).toHaveValue('my words');
    expect(texts()).toEqual(['one', 'two', 'my words']);
    fireEvent.keyDown(field()!, { key: 'Escape' });
    expect(texts()).toEqual(['one', 'two', 'my words']);
    expect(notify).not.toHaveBeenCalled();
  });

  it('keeps the words typed in a card that both have, and what the others changed around it', async () => {
    const container = open(board([ONE]));
    edit(container, 'a');
    type('one and more');
    outside(board([ONE, TWO]));
    expect(field()).toHaveValue('one and more');
    await pass(1000);
    expect(texts()).toEqual(['one and more', 'two']);
    expect(notify).not.toHaveBeenCalled();
  });

  it('says so when the same card was written on both sides, and shows the other text when nothing was typed', () => {
    const container = open(board([ONE]));
    edit(container, 'a');
    outside(board([card('a', 'theirs')]));
    expect(field()).toHaveValue('theirs');
    expect(notify).not.toHaveBeenCalled();
    type('mine');
    outside(board([card('a', 'theirs again')]));
    expect(field()).toHaveValue('mine');
    expect(notify).toHaveBeenCalledWith(expect.stringContaining('also changed outside the editor'));
  });

  it('brings back a connection being named, with the card it lost', () => {
    const container = open(board([ONE, TWO], [LINE]));
    fireEvent.pointerDown(container.querySelector('[data-edge-id="e"]')!, { button: 0 });
    fireEvent.keyDown(screen.getByRole('application'), { key: 'Enter' });
    type('and then');
    outside(board([ONE]));
    expect(texts()).toEqual(['one', 'two']);
    expect(saved().edges).toEqual([{ ...LINE, label: 'and then' }]);
  });

  it('lets go of an empty card that is gone: the keys of the board answer again', () => {
    open(board([ONE]));
    fireEvent.keyDown(screen.getByRole('application'), { key: 'n' });
    outside(board([ONE]));
    expect(field()).toBeNull();
    fireEvent.keyDown(screen.getByRole('application'), { key: 'n' });
    expect(field()).not.toBeNull();
  });

  it('leaves the file as its program wrote it while nothing is typed', async () => {
    const container = open(board([ONE]));
    edit(container, 'a');
    await pass(1000);
    outside(board([ONE, TWO]));
    await pass(1000);
    expect(writes).toBe(0);
    type('changed');
    await pass(1000);
    type('one');
    await pass(1000);
    expect(texts()).toEqual(['one', 'two']);
  });

  it('waits for a file still being written before it copies a broken one aside', async () => {
    open(board([ONE]));
    const full = board([ONE, TWO]);
    outside(full.slice(0, 40));
    await pass(500);
    expect(screen.queryByRole('alert')).toBeNull();
    outside(full);
    await pass(5000);
    expect(setAside).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    outside(full.slice(0, 40));
    await pass(2500);
    expect(setAside).toHaveBeenCalledTimes(1);
  });

  it.each(['still in the field', 'already elsewhere on the board'])('hands the words to the tab when it is left in the middle of that wait (%s)', async (focus) => {
    const container = open(board([ONE]));
    edit(container, 'a');
    type('my words');
    outside(board([ONE, TWO]).slice(0, 40));
    if (focus === 'already elsewhere on the board') act(() => field()!.blur());
    expect(field()).toHaveValue('my words');
    act(handOverDraft);
    expect(texts()).toEqual(['my words']);
  });

  it('asks for no copy of its own once it handed the words over, and stays on screen', async () => {
    const container = open(board([ONE]));
    edit(container, 'a');
    type('my words');
    outside(board([ONE, TWO]).slice(0, 40));
    act(handOverDraft);
    await pass(2500);
    expect(setAside).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    edit(container, 'a');
    type('more words');
    fireEvent.keyDown(field()!, { key: 'Escape' });
    expect(texts()).toEqual(['more words']);
  });

  it.each(['is finished', 'stays broken'])('keeps the words when the typing ends while the file %s', async (then) => {
    const container = open(board([ONE]));
    edit(container, 'a');
    type('my words');
    await pass(1000);
    const full = board([ONE, TWO]);
    outside(full.slice(0, 40));
    fireEvent.keyDown(field()!, { key: 'Escape' });
    expect(field()).toHaveValue('my words');
    if (then === 'is finished') outside(full);
    // One second at a time: each step sets the next one going.
    for (let second = 0; second < 5; second += 1) await pass(1000);
    expect(texts()[0]).toBe('my words');
    fireEvent.keyDown(field()!, { key: 'Escape' });
    expect(field()).toBeNull();
    expect(texts()[0]).toBe('my words');
  });
});
