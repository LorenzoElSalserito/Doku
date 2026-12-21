import { ListRow } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';

interface JournalLinksProps {
  onToday: () => void;
  onJournal: () => void;
  onAgenda: () => void;
}

/** The "Journal" section of the vault sidebar: today's note, the Journal view, the Agenda. */
export function JournalLinks({ onToday, onJournal, onAgenda }: JournalLinksProps) {
  const copy = useDict().journal;
  return (
    <ul className="journal-links">
      <li>
        <ListRow icon="calendar-event" label={copy.today} onClick={onToday} />
      </li>
      <li>
        <ListRow icon="journal-text" label={copy.view} onClick={onJournal} />
      </li>
      <li>
        <ListRow icon="list-check" label={copy.agenda} onClick={onAgenda} />
      </li>
    </ul>
  );
}
