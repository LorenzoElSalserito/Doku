import { useContext } from 'react';
import type { CardItem } from '@doku/application';
import { cardCounts } from '@doku/domain';
import { Button, Icon } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { errorMessage } from '../queries/printQueries.js';
import { IndexReady } from '../vault/indexReady.js';
import { useCardsData } from './useCardsData.js';

interface CardsMacroProps {
  query: string | null;
  indexKey: string;
  reviews: number;
  onReview: (cards: readonly CardItem[], today: string, query: string | null) => void;
}

/** A `{{cards …}}` macro in the preview: how many of its cards are due, and a button to review them. */
export function CardsMacro({ query, indexKey, reviews, onReview }: CardsMacroProps) {
  const dict = useDict();
  const copy = dict.cards;
  const { response, failed } = useCardsData(query, indexKey, reviews);
  const indexReady = useContext(IndexReady);
  let body;
  if (failed) body = <span>{copy.failed}</span>;
  else if (!response || !indexReady) body = <span aria-busy="true">{copy.macro.replace('{{due}}', '…').replace('{{total}}', '…')}</span>;
  else if (!response.ok) body = <span>{copy.macroError.replace('{{message}}', errorMessage(dict.queries, response.error))}</span>;
  else {
    const counts = cardCounts(response.cards, response.today).all;
    body = (
      <>
        <span>{copy.macro.replace('{{due}}', String(counts.due)).replace('{{total}}', String(counts.total))}</span>
        <Button size="sm" variant="secondary" disabled={counts.total === 0} onClick={() => onReview(response.cards, response.today, query)}>
          {copy.macroReview}
        </Button>
      </>
    );
  }
  return (
    <div className="cards-macro" data-testid="cards-macro">
      <Icon name="stack" />
      {body}
    </div>
  );
}
