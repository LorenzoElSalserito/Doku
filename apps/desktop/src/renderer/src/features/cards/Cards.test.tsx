// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CardItem, CardsResponse } from '@doku/application';
import { DEFAULT_FEATURE_FLAGS } from '@doku/schemas';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { FeatureFlagsProvider } from '../featureFlags/FeatureFlags.js';
import { WorkspaceStoreProvider } from '../workspace/state/workspaceStore.js';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import { CardsSection } from './CardsSection.js';
import { matchCardsMacro } from './markdownItCards.js';
import { ReviewDialog } from './ReviewDialog.js';
import { useCardAnswer } from './useCardAnswer.js';
import { printableCards } from './useCardTools.js';

const TODAY = '2026-12-18';
const card = (over: Partial<CardItem>): CardItem => ({
  path: 'Anatomy.md',
  title: 'Anatomy',
  id: null,
  line: 0,
  lineText: '- What pumps blood? #card',
  front: 'What pumps blood?',
  back: '- The heart',
  tags: [],
  schedule: null,
  ...over,
});
const SCHEDULE = { repetitions: 1, interval: 1, ease: 2.5, due: '2026-12-19', lastReviewed: TODAY, lapses: 0 };

function wrapper({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider preference="light">
      <I18nProvider language="en">
        <FeatureFlagsProvider flags={{ ...DEFAULT_FEATURE_FLAGS, cards: true }}>
          <WorkspaceStoreProvider restoringTabs={false}>{children}</WorkspaceStoreProvider>
        </FeatureFlagsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

let api: {
  cards: ReturnType<typeof vi.fn>;
  reviewCard: ReturnType<typeof vi.fn>;
  assignBlockId: ReturnType<typeof vi.fn>;
  resolveLinks: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.open = false;
  });
  api = {
    cards: vi.fn(async (): Promise<CardsResponse> => ({ ok: true, today: TODAY, cards: [card({})] })),
    reviewCard: vi.fn(async () => SCHEDULE),
    assignBlockId: vi.fn(async () => ({ id: 'abc12345', content: '' })),
    resolveLinks: vi.fn(async () => [{ status: 'missing' }]),
  };
  Object.defineProperty(window, 'doku', {
    configurable: true,
    value: {
      system: { logEvent: vi.fn() },
      vault: { onChange: vi.fn(() => () => undefined), reviewCard: api.reviewCard, assignBlockId: api.assignBlockId },
      index: { cards: api.cards, resolveLinks: api.resolveLinks },
    },
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('cards in the preview', () => {
  it('highlights cloze deletions, hides them on a card front, and leaves them as text without the feature', () => {
    const { container, rerender } = render(<MarkdownPreview content="The heart has {{cloze four}} chambers" emptyLabel="" cards={{ hiddenLabel: 'hidden answer' }} />);
    expect(container.querySelector('mark.markdown-preview__cloze')?.textContent).toBe('four');
    rerender(<MarkdownPreview content="The heart has {{cloze four}} chambers" emptyLabel="" cards={{ hiddenLabel: 'hidden answer', hideClozes: true }} />);
    expect(container.textContent).not.toContain('four');
    expect(screen.getByText('hidden answer')).toBeInTheDocument();
    rerender(<MarkdownPreview content="The heart has {{cloze four}} chambers" emptyLabel="" />);
    expect(container.textContent).toContain('{{cloze four}}');
  });

  it('keeps bold text, links and web addresses inside a cloze hidden on the front', () => {
    const content = 'A {{cloze **mitochondria**}}, {{cloze [Paris](https://paris.fr)}}, {{cloze https://example.com}} and {{cloze a &amp; b}}.';
    const { container, rerender } = render(<MarkdownPreview content={content} emptyLabel="" cards={{ hiddenLabel: 'hidden', hideClozes: true }} />);
    for (const word of ['mitochondria', 'Paris', 'example', 'a & b']) expect(container.textContent).not.toContain(word);
    expect(screen.getAllByText('hidden')).toHaveLength(4);
    rerender(<MarkdownPreview content={content} emptyLabel="" cards={{ hiddenLabel: 'hidden' }} />);
    const marks = container.querySelectorAll('mark.markdown-preview__cloze');
    expect([...marks].map((mark) => mark.textContent)).toEqual(['mitochondria', 'Paris', 'https://example.com', 'a & b']);
    expect(marks[0]!.querySelector('strong')).not.toBeNull();
  });

  it('draws a {{cards}} paragraph with the deck renderer', () => {
    const render$ = vi.fn((query: string | null) => <span>deck {query ?? 'all'}</span>);
    render(<MarkdownPreview content={'Intro\n\n{{cards (page [[Anatomy]])}}\n\n{{cards}}'} emptyLabel="" cards={{ hiddenLabel: '', render: render$ }} />);
    expect(screen.getByText('deck (page [[Anatomy]])')).toBeInTheDocument();
    expect(screen.getByText('deck all')).toBeInTheDocument();
    expect(matchCardsMacro('{{cards}}')).toBeNull();
    expect(matchCardsMacro('{{query x}}')).toBeUndefined();
  });

  it('prints cards as plain blocks: hidden words in place, deck macros left out, code blocks as written', () => {
    expect(printableCards('- Has {{cloze four}} chambers #card\n- {{cards #geo}}\nEnd')).toBe('- Has four chambers #card\nEnd');
    const code = '```\n{{cloze kept}}\n{{cards}}\n```';
    expect(printableCards(`${code}\n{{cloze out}}`)).toBe(`${code}\nout`);
  });
});

describe('cards section', () => {
  it('shows the counts for all the cards and for each tag', () => {
    const onReview = vi.fn();
    const response: CardsResponse = {
      ok: true,
      today: TODAY,
      cards: [card({ tags: ['bio'] }), card({ tags: ['bio', 'geo'], schedule: { ...SCHEDULE, due: '2027-01-10' } })],
    };
    render(<CardsSection data={{ response, failed: false }} onReview={onReview} />, { wrapper });
    expect(screen.getByText('Due: 1 · new: 1 · all: 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Review #geo' }));
    expect(onReview).toHaveBeenCalledWith('geo');
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    expect(onReview).toHaveBeenCalledWith(null);
  });

  it('explains how to make a card when there is none', () => {
    render(<CardsSection data={{ response: { ok: true, today: TODAY, cards: [] }, failed: false }} onReview={vi.fn()} />, { wrapper });
    expect(screen.getByText(/add #card to a block/)).toBeInTheDocument();
  });
});

describe('review dialog', () => {
  it('shows the answer with Space, answers with the number keys and sums up the session', async () => {
    const answer = vi.fn(async () => ({ ok: true as const, id: 'x', schedule: SCHEDULE }));
    render(
      <ReviewDialog
        open
        cards={[card({ front: 'Has {{cloze four}} chambers', back: '' }), card({ id: 'b', front: 'Second' })]}
        today={TODAY}
        subtitle="Cards"
        answer={answer}
        onOpenNote={vi.fn()}
        onClose={vi.fn()}
      />,
      { wrapper },
    );
    const review = screen.getByTestId('card-review');
    expect(screen.getByText('Card 1 of 2')).toBeInTheDocument();
    expect(review.textContent).not.toContain('four');
    fireEvent.keyDown(review, { key: '3' });
    expect(answer).not.toHaveBeenCalled();
    fireEvent.keyDown(review, { key: ' ' });
    expect(review.textContent).toContain('four');
    expect(screen.getByText('No answer is written under this card.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Good, Next review in days: 1' })).toBeInTheDocument();
    fireEvent.keyDown(review, { key: '3' });
    await screen.findByText('Card 2 of 2');
    expect(answer).toHaveBeenLastCalledWith(expect.objectContaining({ front: 'Has {{cloze four}} chambers' }), 'good');
    fireEvent.click(screen.getByRole('button', { name: 'Show answer' }));
    fireEvent.click(screen.getByRole('button', { name: /^Forgot/ }));
    expect(await screen.findByText('Session done')).toBeInTheDocument();
    expect(screen.getByText('Cards reviewed: 2')).toBeInTheDocument();
    expect(screen.getByText('Forgot 1 · hard 0 · good 1 · easy 0')).toBeInTheDocument();
  });

  it('says in the dialog why an answer was not saved, and lets the card be skipped', async () => {
    const answer = vi.fn(async () => ({ ok: false as const, message: 'Could not save.' }));
    render(
      <ReviewDialog open cards={[card({}), card({ front: 'Next one' })]} today={TODAY} subtitle="" answer={answer} onOpenNote={vi.fn()} onClose={vi.fn()} />,
      { wrapper },
    );
    // The dialog moves the focus to its first target on the next frame: let that happen before clicking.
    await act(() => new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve())));
    expect(screen.getByRole('button', { name: 'Show answer' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Show answer' }));
    fireEvent.click(screen.getByRole('button', { name: /^Easy/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save.');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Skip' })).toHaveFocus());
    expect(screen.getByText('Card 1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(screen.getByText('Card 2 of 2')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByTestId('card-review')).toHaveTextContent('Next one');
  });

  it('shows the words of links on a card', () => {
    render(
      <ReviewDialog open cards={[card({ front: 'Who wrote [[Dune]] and [[Emma|that novel]]?' })]} today={TODAY} subtitle="" answer={vi.fn()} onOpenNote={vi.fn()} onClose={vi.fn()} />,
      { wrapper },
    );
    expect(screen.getByTestId('card-review')).toHaveTextContent('Who wrote Dune and that novel?');
  });

  it('says so when nothing is due', () => {
    render(<ReviewDialog open cards={[]} today={TODAY} subtitle="" answer={vi.fn()} onOpenNote={vi.fn()} onClose={vi.fn()} />, { wrapper });
    expect(screen.getByText('Nothing to review today.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });
});

describe('saving an answer', () => {
  const setup = (over: { activePath?: string | null; activeContent?: string } = {}) => {
    const applyContent = vi.fn();
    const { result } = renderHook(
      () => useCardAnswer({ root: '/vault', activePath: over.activePath ?? null, activeContent: over.activeContent ?? '', applyContent }),
      { wrapper },
    );
    return { answer: result.current, applyContent };
  };

  it('records a card that has an id', async () => {
    const { answer } = setup();
    expect(await answer(card({ id: 'heart1' }), 'hard')).toEqual({ ok: true, id: 'heart1', schedule: SCHEDULE });
    expect(api.reviewCard).toHaveBeenCalledWith({ id: 'heart1', grade: 'hard' });
    expect(api.assignBlockId).not.toHaveBeenCalled();
  });

  it('gives a card of the open note its id in the editor', async () => {
    const { answer, applyContent } = setup({ activePath: 'Anatomy.md', activeContent: '- What pumps blood? #card\n  - The heart\n' });
    let saved: Awaited<ReturnType<typeof answer>> | null = null;
    await act(async () => {
      saved = await answer(card({}), 'good');
    });
    const id = (saved as { id: string } | null)!.id;
    expect(applyContent).toHaveBeenCalledWith(`- What pumps blood? #card ^${id}\n  - The heart\n`);
    expect(api.reviewCard).toHaveBeenCalledWith({ id, grade: 'good' });
  });

  it('gives a card of a closed note its id on disk', async () => {
    const { answer } = setup({ activePath: 'Other.md' });
    await act(async () => {
      expect(await answer(card({}), 'easy')).toEqual({ ok: true, id: 'abc12345', schedule: SCHEDULE });
    });
    expect(api.assignBlockId).toHaveBeenCalledWith({ path: 'Anatomy.md', line: 0, text: '- What pumps blood? #card' });
  });

  it('finds a card of the open note a few lines further down', async () => {
    const { answer, applyContent } = setup({ activePath: 'Anatomy.md', activeContent: '- New line\n- More\n- What pumps blood? #card\n' });
    await act(async () => {
      expect(await answer(card({}), 'good')).toMatchObject({ ok: true });
    });
    expect(applyContent.mock.calls[0]![0]).toMatch(/^- New line\n- More\n- What pumps blood\? #card \^[a-z0-9]{8}\n$/);
  });

  it('answers again with the id it gave when the save failed the first time', async () => {
    const { answer, applyContent } = setup({ activePath: 'Anatomy.md', activeContent: '- What pumps blood? #card\n' });
    api.reviewCard.mockRejectedValueOnce(new Error('disk full'));
    await act(async () => {
      expect(await answer(card({}), 'good')).toEqual({ ok: false, message: 'The answer could not be saved.' });
    });
    const id = /\^([a-z0-9]{8})/.exec(applyContent.mock.calls[0]![0] as string)![1];
    await act(async () => {
      expect(await answer(card({}), 'good')).toEqual({ ok: true, id, schedule: SCHEDULE });
    });
    expect(applyContent).toHaveBeenCalledTimes(1);
    expect(api.reviewCard).toHaveBeenLastCalledWith({ id, grade: 'good' });
    // Once saved, the id is not remembered: a card whose id was undone gets a new one.
    await act(async () => {
      await answer(card({}), 'good');
    });
    expect(applyContent).toHaveBeenCalledTimes(2);
  });

  it('says why when the card is no longer in the open note', async () => {
    const { answer, applyContent } = setup({ activePath: 'Anatomy.md', activeContent: '- Something else\n' });
    expect(await answer(card({}), 'good')).toEqual({
      ok: false,
      message: 'This card changed in its note since the review started. Skip it, or close the review and open the note.',
    });
    expect(applyContent).not.toHaveBeenCalled();
    expect(api.reviewCard).not.toHaveBeenCalled();
  });
});
