import { useMemo } from 'react';
import type { TrashEntryData } from '@doku/schemas';
import { Button, Icon, IconButton } from '@doku/ui';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';

interface TrashSectionProps {
  entries: TrashEntryData[] | null;
  onRestore: (entry: TrashEntryData) => void;
  onDelete: (entry: TrashEntryData) => void;
  onEmpty: () => void;
}

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);

/** The "Trash" section of the vault panel (PRD V2.16): what was deleted, to restore or delete for good. */
export function TrashSection({ entries, onRestore, onDelete, onEmpty }: TrashSectionProps) {
  const copy = useDict().trash;
  const { language } = useI18n();
  const when = useMemo(() => new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }), [language]);
  if (!entries) return null;
  if (entries.length === 0) return <p className="vault-trash__note">{copy.empty}</p>;

  return (
    <div className="vault-trash">
      <ul className="vault-trash__list">
        {entries.map((entry) => {
          const name = entry.path.split('/').pop() ?? entry.path;
          const folder = entry.path.includes('/') ? entry.path.slice(0, entry.path.lastIndexOf('/')) : copy.root;
          const meta = fill(copy.deletedAt, { time: when.format(entry.deletedAt), folder });
          return (
            <li key={entry.id} className="vault-trash__item">
              <Icon name={entry.kind === 'folder' ? 'folder' : 'file-earmark-text'} size={14} className="vault-trash__icon" />
              <span className="vault-trash__text">
                <span className="vault-trash__name" title={entry.path}>
                  {name}
                </span>
                <span className="vault-trash__meta" title={meta}>
                  {meta}
                </span>
              </span>
              <IconButton label={fill(copy.restoreAria, { name })} size="sm" onClick={() => onRestore(entry)}>
                <Icon name="arrow-counterclockwise" size={14} />
              </IconButton>
              <IconButton label={fill(copy.deleteAria, { name })} size="sm" onClick={() => onDelete(entry)}>
                <Icon name="x-lg" size={12} />
              </IconButton>
            </li>
          );
        })}
      </ul>
      <Button size="sm" variant="secondary" className="vault-trash__empty" onClick={onEmpty}>
        <Icon name="trash3" size={14} />
        {copy.emptyTrash}
      </Button>
    </div>
  );
}
