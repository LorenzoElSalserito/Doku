// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BacklinkHit } from '@doku/application';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import { BacklinksPanel } from './BacklinksPanel.js';
import type { PreviewLinks } from './previewLinks.js';
import { useInspectorLinks } from './useInspectorLinks.js';

const HITS: BacklinkHit[] = [
  { sourcePath: 'Diary.md', sourceTitle: 'Diary', line: 0, context: 'The whole plan' },
  { sourcePath: 'Diary.md', sourceTitle: 'Diary', line: 2, context: 'Goal and date', blockIds: ['goal', 'date'] },
  { sourcePath: 'Letter.md', sourceTitle: 'Letter', line: 4, context: 'Only the goal', blockIds: ['goal'] },
];

const wrapper = ({ children }: { children: ReactNode }) => <I18nProvider language="en">{children}</I18nProvider>;

function inspectorLinks(showPanel = vi.fn()) {
  return renderHook(
    (props: { notePath: string }) => useInspectorLinks({ root: '/vault', backlinks: HITS, showPanel, ...props }),
    { wrapper, initialProps: { notePath: 'Plan.md' } },
  );
}

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe('the number after a block', () => {
  const draw = (content: string, blockReferences?: PreviewLinks['blockReferences']) =>
    render(
      <MarkdownPreview
        content={content}
        emptyLabel=""
        links={{
          statusOf: () => 'resolved',
          activate: vi.fn(),
          hover: vi.fn(),
          labels: { missing: 'Missing' },
          ...(blockReferences ? { blockReferences } : {}),
        }}
        properties={{ labels: { properties: 'Properties', openTag: '', yes: 'Yes', no: 'No' } }}
      />,
      { wrapper },
    );

  it('counts the references of other notes and opens their list', () => {
    const { result } = inspectorLinks();
    const show = vi.fn();
    draw('- Goal ^goal\n- Date ^date\n- Alone ^alone\n- No id', { ...result.current.blockReferences, show });
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => [button.textContent, button.getAttribute('aria-label')])).toEqual([
      ['2', '2 references to this block'],
      ['1', '1 reference to this block'],
    ]);
    fireEvent.click(buttons[0]!);
    expect(show).toHaveBeenCalledWith('goal');
  });

  it('follows blocks named by Logseq with id::, whose line stays hidden', () => {
    const { result } = inspectorLinks();
    const { container } = draw('- Goal\n  id:: goal', result.current.blockReferences);
    expect(screen.getByRole('button', { name: '2 references to this block' })).toBeTruthy();
    expect(container.textContent).toBe('Goal2');
  });

  it('hides both ids of a block, and follows ^id', () => {
    const { result } = inspectorLinks();
    const { container } = draw('- Goal ^goal\n  id:: 64a1', result.current.blockReferences);
    expect(container.textContent).toBe('Goal2');
  });

  it('is not drawn where references are not known, as in an embed', () => {
    draw('- Goal ^goal');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('what the preview opens in the Inspector', () => {
  it('shows the references of one block until all are asked for or the note changes', () => {
    const showPanel = vi.fn();
    const { result, rerender } = inspectorLinks(showPanel);
    act(() => result.current.blockReferences.show('goal'));
    expect(result.current.blockId).toBe('goal');
    expect(result.current.selection.selected).toBe('references');
    expect(showPanel).toHaveBeenCalledTimes(1);
    act(() => result.current.showAll());
    expect(result.current.blockId).toBeNull();
    act(() => result.current.blockReferences.show('date'));
    rerender({ notePath: 'Other.md' });
    expect(result.current.blockId).toBeNull();
  });

  it('goes back to the pane that was there when the side note is closed, and never remembers its own', () => {
    window.localStorage.setItem('doku.inspector.pane', 'properties');
    const { result } = inspectorLinks();
    act(() => result.current.openBeside({ path: 'A.md', heading: null, blockId: null }));
    act(() => result.current.openBeside({ path: 'B.md', heading: null, blockId: null }));
    expect(result.current.beside?.path).toBe('B.md');
    expect(result.current.selection.selected).toBe('beside');
    expect(window.localStorage.getItem('doku.inspector.pane')).toBe('properties');
    act(() => result.current.closeBeside());
    expect(result.current.beside).toBeNull();
    expect(result.current.selection.selected).toBe('properties');
  });
});

describe('the References pane limited to a block', () => {
  it('lists only its references and offers all of them again', () => {
    const onShowAll = vi.fn();
    const pane = (blockId: string | null) => (
      <BacklinksPanel
        notePath="Plan.md"
        backlinks={HITS}
        unlinked={[]}
        loading={false}
        onOpenNote={vi.fn()}
        onLinkMention={vi.fn()}
        blockId={blockId}
        onShowAll={onShowAll}
      />
    );
    const { rerender } = render(pane('date'), { wrapper });
    expect(screen.getByText('Goal and date')).toBeTruthy();
    expect(screen.queryByText('The whole plan')).toBeNull();
    expect(screen.queryByText('Only the goal')).toBeNull();
    expect(screen.queryByText('Unlinked references')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }));
    expect(onShowAll).toHaveBeenCalled();
    rerender(pane(null));
    expect(screen.getByText('The whole plan')).toBeTruthy();
    expect(screen.getByText('Unlinked references')).toBeTruthy();
  });
});
