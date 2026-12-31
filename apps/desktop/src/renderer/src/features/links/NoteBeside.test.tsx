// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Transclusion } from '@doku/application';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { NoteBeside, type BesideTarget } from './NoteBeside.js';

const PLAN: BesideTarget = { path: 'Plan.md', heading: null, blockId: null };
const note = (markdown: string, title = 'Plan'): Transclusion => ({ path: 'Plan.md', title, markdown });

describe('a note beside the open one', () => {
  let transclude: ReturnType<typeof vi.fn>;
  /** The pane and its links both listen to the vault. */
  const listeners = new Set<() => void>();
  const vaultChanged = () => listeners.forEach((listener) => listener());

  beforeEach(() => {
    transclude = vi.fn(async () => note('The first text, then [[Other]].'));
    (window as unknown as { doku: unknown }).doku = {
      vault: {
        onChange: (listener: () => void) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
      },
      index: {
        transclude,
        excerpt: vi.fn(),
        resolveLinks: vi.fn(async ({ links }: { links: { target: string }[] }) =>
          links.map((link) => ({ status: 'resolved', path: `${link.target}.md` })),
        ),
      },
    };
  });
  afterEach(cleanup);

  function show(target: BesideTarget = PLAN) {
    const actions = { openNote: vi.fn(), openBeside: vi.fn(), openPdf: vi.fn(() => true), onClose: vi.fn() };
    const element = (next: BesideTarget) => (
      <I18nProvider language="en">
        <NoteBeside target={next} vaultRoot={null} createNote={vi.fn()} notify={vi.fn()} {...actions} />
      </I18nProvider>
    );
    const view = render(element(target));
    return { ...actions, retarget: (next: BesideTarget) => view.rerender(element(next)) };
  }

  it('reads the note, opens it in a tab and closes', async () => {
    const { openNote, onClose } = show();
    expect(await screen.findByText(/The first text/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Plan' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open in a tab' }));
    expect(openNote).toHaveBeenCalledWith('Plan.md');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('asks for the section of the link and names it', async () => {
    const target = { path: 'Plan.md', heading: 'Dates', blockId: null };
    show(target);
    expect(transclude).toHaveBeenCalledWith(target);
    expect(await screen.findByRole('heading', { name: 'Plan › Dates' })).toBeTruthy();
  });

  it('follows a link clicked before the pane knows where it goes', async () => {
    const { openBeside } = show();
    const link = await screen.findByRole('link', { name: 'Other' });
    expect(link.getAttribute('data-link-status')).toBe('pending');
    fireEvent.click(link, { shiftKey: true });
    await vi.waitFor(() => expect(openBeside).toHaveBeenCalledWith({ path: 'Other.md', heading: null, blockId: null }));
    expect(openBeside).toHaveBeenCalledTimes(1);
  });

  it('follows its links: a click in a tab, Shift+click here', async () => {
    const { openNote, openBeside } = show();
    const link = await screen.findByRole('link', { name: 'Other' });
    await vi.waitFor(() => expect(link.getAttribute('data-link-status')).toBe('resolved'));
    fireEvent.click(link);
    expect(openNote).toHaveBeenCalledWith('Other.md');
    fireEvent.click(link, { shiftKey: true });
    expect(openBeside).toHaveBeenCalledWith({ path: 'Other.md', heading: null, blockId: null });
    expect(openNote).toHaveBeenCalledTimes(1);
  });

  it('opens a PDF at the page of the link', async () => {
    transclude.mockResolvedValue(note('See [[Act.pdf#page=3]].'));
    vi.mocked(window.doku.index.resolveLinks).mockResolvedValue([{ status: 'resolved', path: 'Act.pdf' }]);
    const { openNote, openPdf } = show();
    fireEvent.click(await screen.findByRole('link', { name: /Act/ }));
    await vi.waitFor(() => expect(openPdf).toHaveBeenCalledWith('Act.pdf', 'page=3'));
    expect(openNote).not.toHaveBeenCalled();
  });

  it('follows the file, and says when the note is gone', async () => {
    show();
    await screen.findByText(/The first text/);
    transclude.mockResolvedValue(note('The second text.'));
    act(() => vaultChanged());
    expect(await screen.findByText('The second text.')).toBeTruthy();
    transclude.mockResolvedValue(null);
    act(() => vaultChanged());
    expect(await screen.findByText('This note or section is no longer in the vault.')).toBeTruthy();
  });

  it('ignores a slow answer for the note shown before', async () => {
    let answerFirst: (value: Transclusion) => void = () => undefined;
    transclude.mockImplementationOnce(() => new Promise<Transclusion>((resolve) => (answerFirst = resolve)));
    const { retarget } = show();
    transclude.mockResolvedValue(note('The other note.', 'Other'));
    retarget({ path: 'Other.md', heading: null, blockId: null });
    expect(await screen.findByText('The other note.')).toBeTruthy();
    await act(async () => answerFirst(note('Too late.')));
    expect(screen.queryByText('Too late.')).toBeNull();
  });
});
