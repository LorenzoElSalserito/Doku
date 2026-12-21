import { useEffect, useMemo, useRef, useState } from 'react';
import type { CardItem } from '@doku/application';
import { CARD_GRADES, previewIntervals, type CardGrade } from '@doku/domain';
import { Button, Dialog } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';
import type { CardAnswer } from './useCardAnswer.js';

interface ReviewDialogProps {
  open: boolean;
  /** The session's cards, in the order they are asked; fixed while the session runs. */
  cards: readonly CardItem[];
  today: string;
  /** Subtitle: what is reviewed (every card, a tag, a query). */
  subtitle: string;
  answer: (card: CardItem, grade: CardGrade) => Promise<CardAnswer>;
  onOpenNote: (path: string, line: number) => void;
  onClose: () => void;
}

const GRADE_KEYS: Record<string, CardGrade> = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
const NO_TALLY: Record<CardGrade, number> = { again: 0, hard: 0, good: 0, easy: 0 };

/** Card text for reading: links show their words (they do not open from a review). */
function readable(markdown: string): string {
  return markdown.replace(/(?<!!)\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/(?<!!)\[\[([^\]]+)\]\]/g, '$1');
}

/**
 * A review session (PRD V2.12): the front of each card, then its answer
 * and the four grades, each with the days until the card comes back.
 * Space shows the answer, 1 to 4 answer; the end shows what was done.
 * An answer that could not be saved says why here, with a way to skip the
 * card. Mounted again for each session (`key`), so a session starts clean.
 */
export function ReviewDialog({ open, cards, today, subtitle, answer, onOpenNote, onClose }: ReviewDialogProps) {
  const dict = useDict();
  const copy = dict.cards;
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tally, setTally] = useState(NO_TALLY);
  const [error, setError] = useState<string | null>(null);

  const card = cards[position] ?? null;
  const showRef = useRef<HTMLButtonElement>(null);
  const goodRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const intervals = useMemo(() => (card ? previewIntervals(card.schedule, today) : null), [card, today]);
  const reviewed = tally.again + tally.hard + tally.good + tally.easy;

  const grade = async (value: CardGrade) => {
    if (!card || !revealed || busy) return;
    setBusy(true);
    const saved = await answer(card, value);
    setBusy(false);
    // A card whose answer was not saved stays on screen with the reason, until it is answered again or skipped.
    if (!saved.ok) {
      setError(saved.message);
      return;
    }
    setTally((current) => ({ ...current, [value]: current[value] + 1 }));
    next();
  };

  const next = () => {
    setError(null);
    setRevealed(false);
    setPosition((current) => current + 1);
  };

  // The button under the keyboard follows the session: Show answer, then Good (Space answers Good), then Close.
  useEffect(() => {
    if (!open) return;
    const target = card ? (revealed ? goodRef : showRef) : doneRef;
    target.current?.focus();
  }, [open, card, revealed]);

  // The Good button lost the focus while it was disabled: Skip takes it.
  useEffect(() => {
    if (error) skipRef.current?.focus();
  }, [error]);

  // Keys work wherever the focus is in the dialog, also after the button that had it went away.
  const keys = useRef<(event: KeyboardEvent) => void>(() => undefined);
  keys.current = (event) => {
    if (!card || event.altKey || event.ctrlKey || event.metaKey) return;
    // Space and Enter keep their own meaning on any other button (the note link, Skip).
    const onOtherButton = event.target instanceof HTMLButtonElement && event.target !== showRef.current;
    if (!revealed && !onOtherButton && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      setRevealed(true);
      return;
    }
    const value = GRADE_KEYS[event.key];
    if (revealed && value) {
      event.preventDefault();
      void grade(value);
    }
  };
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => keys.current(event);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const cardsLabels = { hiddenLabel: copy.hidden };

  return (
    <Dialog open={open} onClose={onClose} title={copy.title} subtitle={subtitle} className="doku-dialog--cards">
      <div className="card-review" data-testid="card-review">
        {cards.length === 0 ? (
          <div className="card-review__done" role="status">
            <p>{copy.nothingDue}</p>
            <Button ref={doneRef} variant="primary" onClick={onClose} data-dialog-autofocus>
              {copy.close}
            </Button>
          </div>
        ) : card ? (
          <>
            <div className="card-review__progress">
              <span>{copy.progress.replace('{{current}}', String(position + 1)).replace('{{total}}', String(cards.length))}</span>
              <span className="card-review__bar" aria-hidden="true">
                <span style={{ inlineSize: `${(position / cards.length) * 100}%` }} />
              </span>
            </div>
            <article className="card-review__card" aria-live="polite">
              <div className="card-review__front">
                <MarkdownPreview
                  content={readable(card.front)}
                  emptyLabel=""
                  visualLabels={dict.workspace.visualBlocks}
                  cards={{ ...cardsLabels, hideClozes: !revealed }}
                />
              </div>
              {revealed ? (
                <div className="card-review__back">
                  {card.back.trim() ? (
                    <MarkdownPreview content={readable(card.back)} emptyLabel="" visualLabels={dict.workspace.visualBlocks} cards={cardsLabels} />
                  ) : (
                    <p className="card-review__muted">{copy.noBack}</p>
                  )}
                </div>
              ) : null}
              <button type="button" className="card-review__source" onClick={() => onOpenNote(card.path, card.line)}>
                {copy.source.replace('{{title}}', card.title)}
              </button>
            </article>
            <div className="card-review__actions">
              {revealed ? (
                <div className="card-review__grades" role="group" aria-label={copy.keys}>
                  {CARD_GRADES.map((value, index) => (
                    <Button
                      key={value}
                      ref={value === 'good' ? goodRef : undefined}
                      data-dialog-autofocus={value === 'good' ? true : undefined}
                      variant="secondary"
                      className={`card-review__grade card-review__grade--${value}`}
                      disabled={busy}
                      onClick={() => void grade(value)}
                      aria-keyshortcuts={String(index + 1)}
                      aria-label={`${copy.grades[value]}, ${copy.intervalLabel.replace('{{count}}', String(intervals![value]))}`}
                    >
                      <span className="card-review__grade-label">{copy.grades[value]}</span>
                      <span className="card-review__grade-days" aria-hidden="true">
                        {copy.interval.replace('{{count}}', String(intervals![value]))}
                      </span>
                    </Button>
                  ))}
                </div>
              ) : (
                <Button ref={showRef} variant="primary" onClick={() => setRevealed(true)} aria-keyshortcuts="Space" data-dialog-autofocus>
                  {copy.show}
                </Button>
              )}
              {error ? (
                <div className="card-review__error">
                  <p role="alert">{error}</p>
                  <Button ref={skipRef} variant="ghost" size="sm" onClick={next}>
                    {copy.skip}
                  </Button>
                </div>
              ) : null}
              <p className="card-review__hint">{copy.keys}</p>
            </div>
          </>
        ) : (
          <div className="card-review__done" role="status">
            <h3>{copy.doneTitle}</h3>
            <p>{copy.done.replace('{{count}}', String(reviewed))}</p>
            <p className="card-review__muted">
              {copy.doneGrades
                .replace('{{again}}', String(tally.again))
                .replace('{{hard}}', String(tally.hard))
                .replace('{{good}}', String(tally.good))
                .replace('{{easy}}', String(tally.easy))}
            </p>
            <Button ref={doneRef} variant="primary" onClick={onClose} data-dialog-autofocus>
              {copy.close}
            </Button>
          </div>
        )}
      </div>
    </Dialog>
  );
}
