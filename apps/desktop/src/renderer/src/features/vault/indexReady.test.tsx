// @vitest-environment jsdom

import type { ComponentProps, ReactNode } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_FEATURE_FLAGS } from '@doku/application';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { CanvasToolbar } from '../canvas/CanvasToolbar.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { useLinkActions, type LinkActions } from '../links/useLinkActions.js';
import { useTemplateTools, type TemplateTools } from '../templates/useTemplateTools.js';
import { WorkspaceStoreProvider } from '../workspace/state/workspaceStore.js';
import { CanvasEmbed } from '../canvas/CanvasEmbed.js';
import { CanvasNodeBody } from '../canvas/CanvasNodeView.js';
import { CardsSection } from '../cards/CardsSection.js';
import { useCardTools } from '../cards/useCardTools.js';
import { TagsSection } from '../tags/TagsSection.js';
import { PreviewEmbed, type PreviewBlocks } from '../outline/PreviewEmbed.js';
import { IndexReady } from './indexReady.js';

const inApp = (children: ReactNode, ready: boolean) => (
  <I18nProvider language="en">
    <ThemeProvider preference="light">
      <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, templates: true, cards: true, links: true }}>
        <WorkspaceStoreProvider restoringTabs={false}>
          <IndexReady.Provider value={ready}>{children}</IndexReady.Provider>
        </WorkspaceStoreProvider>
      </FeatureFlagsProvider>
    </ThemeProvider>
  </I18nProvider>
);

describe('lists of notes opened while the index is being built', () => {
  let notes: { path: string; title: string }[];
  const listNotes = vi.fn(async () => notes);

  beforeEach(() => {
    notes = [];
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
      this.open = false;
    });
    listNotes.mockReset().mockImplementation(async () => notes);
    Object.defineProperty(window, 'doku', { configurable: true, value: { index: { listNotes }, system: { logEvent: vi.fn() } } });
  });

  afterEach(cleanup);

  const toolbar = (
    <CanvasToolbar {...({ readOnly: false, notes: true, selectedNodes: 0, edgeSelected: false, onAddNote: vi.fn() } as unknown as ComponentProps<typeof CanvasToolbar>)} />
  );
  const openNotePicker = () => act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Add note' })));

  it('the canvas waits for the whole vault before it says that there is no note', async () => {
    const view = render(inApp(toolbar, false));
    await openNotePicker();
    expect(screen.queryByText('No notes found.')).toBeNull();
    expect(screen.getByText(/is indexing the vault/)).toBeTruthy();
    notes = [{ path: 'Zeta.md', title: 'Zeta' }];
    await act(async () => view.rerender(inApp(toolbar, true)));
    expect(screen.getByRole('button', { name: /Zeta/ })).toBeTruthy();
  });

  it('the canvas says when the notes cannot be read', async () => {
    listNotes.mockRejectedValue(new Error('gone'));
    render(inApp(toolbar, true));
    await openNotePicker();
    expect(screen.queryByText('No notes found.')).toBeNull();
    expect(screen.getByRole('alert').textContent).not.toBe('');
  });

  it('an embed is loading, not lost, until the index is complete', async () => {
    const labels = { from: 'From {{title}}', missing: 'Not found.', loading: 'Loading…' };
    const blocks = { load: async () => null, revision: 0, trail: [], labels } as unknown as PreviewBlocks;
    const embeds = (
      <>
        <PreviewEmbed refSpec={{ kind: 'note', target: 'Zeta', heading: null, blockId: null }} blocks={blocks} />
        <CanvasEmbed target="Board.canvas" load={async () => null} revision={0} openNote={vi.fn()} labels={labels} />
      </>
    );
    const view = render(inApp(embeds, false));
    await act(async () => undefined);
    expect(screen.getAllByText('Loading…')).toHaveLength(2);
    view.rerender(inApp(embeds, true));
    expect(screen.getAllByText('Not found.')).toHaveLength(2);
  });

  it('a section shown on a canvas is not called missing before the index is complete', async () => {
    window.doku.index.transclude = async () => null;
    const node = { id: 'n', type: 'file', file: 'Zeta.md', subpath: '#Plan', x: 0, y: 0, width: 260, height: 140 } as const;
    const card = <CanvasNodeBody node={node} context={{ canvasPath: '/vault/Board.canvas', vaultRoot: '/vault', revision: 0, openNote: vi.fn() }} />;
    const view = render(inApp(card, false));
    await act(async () => undefined);
    expect(screen.queryByText(/is not in the vault/)).toBeNull();
    view.rerender(inApp(card, true));
    expect(screen.getByText(/is not in the vault/)).toBeTruthy();
  });

  it('empty lists do not say that there is nothing', () => {
    const lists = (
      <>
        <TagsSection tags={[]} activeTag={null} onOpenTag={vi.fn()} />
        <CardsSection data={{ response: { ok: true, today: '2026-12-31', cards: [] }, failed: false }} onReview={vi.fn()} />
      </>
    );
    const view = render(inApp(lists, false));
    expect(screen.getAllByText(/is indexing the vault/)).toHaveLength(2);
    view.rerender(inApp(lists, true));
    expect(screen.queryByText(/is indexing the vault/)).toBeNull();
  });

  it('a review does not start with the cards read so far', async () => {
    const notify = vi.fn();
    window.doku.index.cards = async () => ({ ok: true, today: '2026-12-31', cards: [] });
    window.doku.vault = { onChange: () => () => undefined } as unknown as typeof window.doku.vault;
    let review: (() => void) | undefined;
    function Harness({ ready }: { ready: boolean }) {
      const cards = useCardTools({
        root: '/vault', indexKey: String(ready), notePath: null, content: '', applyContent: vi.fn(), openAt: vi.fn(), notify, indexReady: ready,
      });
      review = cards.handlers['vault.reviewCards'];
      return <>{cards.dialog}</>;
    }
    const view = render(inApp(<Harness ready={false} />, false));
    await act(async () => review!());
    expect(notify).toHaveBeenCalledWith(expect.stringMatching(/try again in a moment/));
    expect(HTMLDialogElement.prototype.showModal).not.toHaveBeenCalled();
    await act(async () => view.rerender(inApp(<Harness ready />, true)));
    await act(async () => review!());
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
  });

  it('a mention is not linked, nor asked about, before the index is complete', async () => {
    const notify = vi.fn();
    const confirm = vi.fn(async () => false);
    window.doku.vault = { onChange: () => () => undefined } as unknown as typeof window.doku.vault;
    window.doku.index.backlinks = async () => [];
    window.doku.index.unlinked = async () => [];
    let links: LinkActions | undefined;
    function Harness({ ready }: { ready: boolean }) {
      links = useLinkActions({
        rootPath: '/vault', documentPath: '/vault/Zeta.md', revision: 1, confirm, openHostFile: vi.fn(), notify, indexReady: ready,
      });
      return null;
    }
    const hit = { sourcePath: 'A.md', sourceTitle: 'A', line: 0, start: 6, end: 10, text: 'Zeta', context: 'about Zeta' };
    const view = render(inApp(<Harness ready={false} />, false));
    await act(async () => links!.linkMention(hit));
    expect(notify).toHaveBeenCalledWith(expect.stringMatching(/try again in a moment/));
    expect(confirm).not.toHaveBeenCalled();
    view.rerender(inApp(<Harness ready />, true));
    await act(async () => links!.linkMention(hit));
    expect(confirm).toHaveBeenCalled();
  });

  it('the templates wait too, and a failed reading is told instead of an empty list', async () => {
    const notify = vi.fn();
    const tools: { current: TemplateTools | null } = { current: null };
    function Harness({ ready }: { ready: boolean }) {
      tools.current = useTemplateTools({
        root: '/vault', notePath: 'Note.md', noteTitle: 'Note', content: '', editorRef: { current: null }, editorVisible: true,
        openAt: vi.fn(), notify, snippets: [], indexReady: ready,
      });
      return <>{tools.current.dialog}</>;
    }
    const view = render(inApp(<Harness ready={false} />, false));
    await act(async () => tools.current!.handlers['insert.template']!());
    expect(listNotes).not.toHaveBeenCalled();
    expect(screen.queryByText(/No templates yet/)).toBeNull();
    notes = [{ path: 'templates/Quote.md', title: 'Quote' }];
    await act(async () => view.rerender(inApp(<Harness ready />, true)));
    expect(screen.getByRole('option', { name: /Quote/ })).toBeTruthy();
    cleanup();

    listNotes.mockRejectedValue(new Error('gone'));
    render(inApp(<Harness ready />, true));
    await act(async () => tools.current!.handlers['insert.template']!());
    expect(screen.queryByText(/No templates yet/)).toBeNull();
    expect(notify).toHaveBeenCalledWith(expect.stringMatching(/\S/));
  });
});
