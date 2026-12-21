import { useState } from 'react';
import { Icon } from '@doku/ui';
import { useDict, useI18n } from '../../../i18n/I18nProvider.js';
import { toHostPath } from '../../links/vaultPaths.js';
import { resolveAssetUrl } from '../../workspace/MarkdownPreview.js';
import { fieldLabel, formatValue } from '../queryValues.js';
import { blockLabel, rowKey } from '../queryRows.js';
import type { QueryViewProps } from './viewProps.js';

const HIDDEN = new Set(['title', 'text', 'path']);

/**
 * Results as cards (PRD V2.10.3): the first image of each note, resolved
 * from the note's folder like the preview does, its title and a few
 * properties. A note without an image gets a quiet placeholder.
 */
export function QueryGalleryView({ rows, shape, actions, root }: QueryViewProps) {
  const copy = useDict().queries;
  const { language } = useI18n();
  const [broken, setBroken] = useState<Set<string>>(() => new Set());
  const extra = shape.columns.filter((name) => !HIDDEN.has(name)).slice(0, 2);

  return (
    <ul className="query-gallery">
      {rows.map((row) => {
        const key = rowKey(row);
        const url = row.image && !broken.has(key) ? resolveAssetUrl(row.image, toHostPath(row.path, root)) : null;
        const label = blockLabel(row);
        return (
          <li key={key} className="query-gallery__card">
            <button
              type="button"
              className="query-gallery__open"
              title={copy.openNote.replace('{{title}}', row.title)}
              onClick={() => actions.open(row)}
            >
              <span className="query-gallery__media">
                {url ? (
                  <img
                    src={url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={() => setBroken((current) => new Set(current).add(key))}
                  />
                ) : (
                  <Icon name="file-earmark-text" size={28} />
                )}
              </span>
              <span className="query-gallery__title">{label}</span>
            </button>
            {extra.length > 0 ? (
              <dl className="query-gallery__fields">
                {extra.map((name) => {
                  const text = formatValue(row.values[name] ?? null, copy, language);
                  return text ? (
                    <div key={name} className="query-gallery__field">
                      <dt>{fieldLabel(name, copy)}</dt>
                      <dd>{text}</dd>
                    </div>
                  ) : null;
                })}
              </dl>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
