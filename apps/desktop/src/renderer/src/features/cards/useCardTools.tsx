import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CardItem } from '@doku/application';
import { revealClozes, reviewOrder } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import type { PreviewCards } from '../workspace/MarkdownPreview.js';
import { CardsMacro } from './CardsMacro.js';
import { CardsSection } from './CardsSection.js';
import { matchCardsMacro } from './markdownItCards.js';
import { ReviewDialog } from './ReviewDialog.js';
import { useCardAnswer } from './useCardAnswer.js';
import { useCardsData } from './useCardsData.js';

interface CardToolsInput {
  /** Vault folder on disk; null without an open vault. */
  root: string | null;
  /** Changes when the index is ready or the vault changes (cards are asked again). */
  indexKey: string;
  /** Vault path and live text of the note in the editor. */
  notePath: string | null;
  content: string;
  applyContent: (next: string) => void;
  openAt: (path: string, line: number) => void;
  notify: (message: string | null) => void;
  /** Whether the index holds the whole vault: a session keeps the cards it starts with. */
  indexReady?: boolean;
}

export interface CardTools {
  /** Command handlers by registry id; empty when the feature is off. */
  handlers: Record<string, () => void>;
  /** The review dialog. */
  dialog: ReactNode;
  /** The "Cards" section of the vault panel. */
  sidebar: ReactNode;
  /** Cloze deletions and `{{cards …}}` decks in the preview. */
  previewCards: PreviewCards | undefined;
  /** The note for a PDF: cloze deletions shown, `{{cards …}}` macros left out. */
  printable: ((markdown: string) => string) | undefined;
}

interface Session {
  cards: readonly CardItem[];
  today: string;
  subtitle: string;
}

const FENCE_RE = /^\s*(?:[-*+]\s+)?(```|~~~)/;

/** A PDF prints a card as an ordinary block: its hidden words in place, no deck macros; code blocks stay as written. */
export function printableCards(markdown: string): string {
  let fence: string | null = null;
  const out: string[] = [];
  for (const line of markdown.split('\n')) {
    const marker = FENCE_RE.exec(line)?.[1] ?? null;
    if (fence !== null) {
      if (marker === fence) fence = null;
      out.push(line);
    } else if (marker !== null) {
      fence = marker;
      out.push(line);
    } else if (matchCardsMacro(line.replace(/^\s*(?:[-*+]\s+)?/, '')) === undefined) {
      out.push(revealClozes(line));
    }
  }
  return out.join('\n');
}

/** Flashcards (PRD V2.12): review sessions, the vault panel section and deck macros; behind the `cards` flag and an open vault. */
export function useCardTools(input: CardToolsInput): CardTools {
  const dict = useDict();
  const copy = dict.cards;
  const flag = useFeatureFlag('cards');
  const available = flag && input.root !== null;
  const [session, setSession] = useState<Session | null>(null);
  // Closing keeps the session on screen while the dialog leaves.
  const [open, setOpen] = useState(false);
  // Grows with each session: the dialog is mounted again and starts clean (kept on close, for its exit).
  const [sessionKey, setSessionKey] = useState(0);
  // Grows when a session ends: decks and counts are asked again (review state is not a note change).
  const [reviews, setReviews] = useState(0);
  const deck = useCardsData(null, input.indexKey, reviews, available);
  const answer = useCardAnswer({
    root: input.root,
    activePath: input.notePath,
    activeContent: input.content,
    applyContent: input.applyContent,
  });
  const live = useRef({ deck, input, copy });
  live.current = { deck, input, copy };
  const { tryAfterIndexing } = dict.palette;

  const start = useCallback((cards: readonly CardItem[], today: string, subtitle: string) => {
    if (live.current.input.indexReady === false) {
      live.current.input.notify(tryAfterIndexing);
      return;
    }
    setSession({ cards: reviewOrder(cards, today), today, subtitle });
    setOpen(true);
    setSessionKey((value) => value + 1);
  }, [tryAfterIndexing]);

  const reviewTag = useCallback(
    (tag: string | null) => {
      const response = live.current.deck.response;
      if (!response?.ok) return;
      const cards = tag === null ? response.cards : response.cards.filter((card) => card.tags.includes(tag));
      start(cards, response.today, tag === null ? live.current.copy.section : `#${tag}`);
    },
    [start],
  );

  const reviewAll = useCallback(async () => {
    const loaded = live.current.deck.response;
    const response = loaded ?? (await window.doku.index.cards({ query: null }).catch(() => null));
    if (!response?.ok) {
      live.current.input.notify(live.current.copy.failed);
      return;
    }
    start(response.cards, response.today, live.current.copy.section);
  }, [start]);

  const close = useCallback(() => {
    setOpen(false);
    setReviews((value) => value + 1);
  }, []);

  const previewCards = useMemo<PreviewCards | undefined>(
    () =>
      available
        ? {
            hiddenLabel: copy.hidden,
            render: (query) => (
              <CardsMacro
                query={query}
                indexKey={input.indexKey}
                reviews={reviews}
                onReview={(cards, today, text) => start(cards, today, text ?? copy.section)}
              />
            ),
          }
        : undefined,
    [available, copy, input.indexKey, reviews, start],
  );

  if (!available) return { handlers: {}, dialog: null, sidebar: undefined, previewCards: undefined, printable: undefined };

  return {
    handlers: { 'vault.reviewCards': () => void reviewAll() },
    dialog: (
      <ReviewDialog
        key={sessionKey}
        open={open}
        cards={session?.cards ?? []}
        today={session?.today ?? ''}
        subtitle={session?.subtitle ?? ''}
        answer={answer}
        onOpenNote={(path, line) => {
          close();
          input.openAt(path, line);
        }}
        onClose={close}
      />
    ),
    sidebar: <CardsSection data={deck} onReview={reviewTag} />,
    previewCards,
    printable: printableCards,
  };
}
