import { cardCounts } from '@doku/domain';
import { Button, ListRow } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { useEmptyText } from '../vault/indexReady.js';
import type { CardsDataState } from './useCardsData.js';

interface CardsSectionProps {
  data: CardsDataState;
  /** Starts a session: every card (tag null) or the cards of one tag. */
  onReview: (tag: string | null) => void;
}

/** The "Cards" section of the vault panel: what is due today, in all and for each tag. */
export function CardsSection({ data, onReview }: CardsSectionProps) {
  const copy = useDict().cards;
  const emptyText = useEmptyText();
  const { response, failed } = data;
  if (failed || (response && !response.ok)) return <p className="vault-cards__note">{copy.failed}</p>;
  if (!response) return null;
  if (response.cards.length === 0) return <p className="vault-cards__note">{emptyText(copy.none)}</p>;
  const counts = cardCounts(response.cards, response.today);
  const format = (text: string, values: Record<string, string | number>) =>
    Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, String(value)), text);

  return (
    <div className="vault-cards">
      <div className="vault-cards__summary">
        <p className="vault-cards__counts">{format(copy.counts, { ...counts.all })}</p>
        <Button size="sm" variant={counts.all.due > 0 ? 'primary' : 'secondary'} onClick={() => onReview(null)}>
          {copy.review}
        </Button>
      </div>
      {counts.tags.length > 0 ? (
        <ul className="vault-cards__tags" aria-label={copy.section}>
          {counts.tags.map((tag) => (
            <li key={tag.tag}>
              <ListRow
                icon="hash"
                label={tag.tag}
                meta={format(copy.tagCounts, { ...tag })}
                aria-label={format(copy.reviewTag, { tag: tag.tag })}
                onClick={() => onReview(tag.tag)}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
