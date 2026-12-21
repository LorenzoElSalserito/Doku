import { Fragment } from 'react';
import {
  normalizeTag,
  parseBlockPropertyValue,
  type Property,
  type PropertyType,
  type PropertyValue,
} from '@doku/domain';
import { parseWikiInner, type WrittenLink } from '../links/linkSyntax.js';
import { NoteLink } from '../links/NoteLink.js';
import type { PreviewLinks } from '../links/previewLinks.js';
import type { PreviewProperties } from '../workspace/MarkdownPreview.js';
import { isTagsKey } from './propertyModel.js';

/** A tag as a pill; a link to the tag page when the preview can open it. */
export function TagChip({ tag, label, options }: { tag: string; label: string; options: PreviewProperties }) {
  const { openTag } = options;
  if (!openTag) {
    return (
      <span className="markdown-preview__tag" data-doku-tag={tag}>
        {label}
      </span>
    );
  }
  return (
    <a
      href="#"
      className="markdown-preview__tag"
      data-doku-tag={tag}
      title={options.labels.openTag.replace('{{tag}}', tag)}
      onClick={(event) => {
        event.preventDefault();
        openTag(tag);
      }}
    >
      {label}
    </a>
  );
}

function wikiLink(target: string): WrittenLink {
  return { kind: 'wiki', ...parseWikiInner(target) };
}

/** One typed property value, drawn the way the Properties pane reads it. */
function ValueView({
  propertyKey,
  value,
  type,
  links,
  options,
}: {
  propertyKey: string;
  value: PropertyValue;
  type: PropertyType;
  links?: PreviewLinks;
  options?: PreviewProperties;
}) {
  if (value === null || (Array.isArray(value) && value.length === 0)) {
    return <span className="markdown-preview__value-empty">—</span>;
  }
  const items = Array.isArray(value) ? value : [value];
  if (options && isTagsKey(propertyKey)) {
    return (
      <span className="markdown-preview__value-list">
        {items.map((item, index) => {
          const tag = normalizeTag(String(item));
          return tag ? <TagChip key={index} tag={tag} label={`#${String(item).replace(/^#/, '')}`} options={options} /> : null;
        })}
      </span>
    );
  }
  if (type === 'link' || type === 'linkList') {
    return (
      <span className="markdown-preview__value-links">
        {items.map((item, index) => {
          const link = wikiLink(String(item));
          const label = link.alias ?? link.target;
          return (
            <Fragment key={index}>
              {index > 0 ? ', ' : null}
              {links ? (
                <NoteLink link={link} links={links}>
                  {label}
                </NoteLink>
              ) : (
                <span>{label}</span>
              )}
            </Fragment>
          );
        })}
      </span>
    );
  }
  if (type === 'boolean' && typeof value === 'boolean') {
    return (
      <span
        className={`doku-task markdown-preview__value-check${value ? ' doku-task--checked' : ''}`}
        role="img"
        aria-label={value ? options?.labels.yes : options?.labels.no}
      />
    );
  }
  if (Array.isArray(value)) {
    return (
      <span className="markdown-preview__value-list">
        {items.map((item, index) => (
          <span key={index} className="markdown-preview__value-chip">
            {String(item)}
          </span>
        ))}
      </span>
    );
  }
  return <span className="markdown-preview__value-text">{String(value)}</span>;
}

/** The value of a `key:: value` line, typed as the index types it. */
export function PropertyValueView({
  propertyKey,
  raw,
  links,
  options,
}: {
  propertyKey: string;
  raw: string;
  links?: PreviewLinks;
  options?: PreviewProperties;
}) {
  const { value, type } = parseBlockPropertyValue(propertyKey, raw);
  return <ValueView propertyKey={propertyKey} value={value} type={type} links={links} options={options} />;
}

/** Front matter as a card of key/value rows above the note, instead of raw YAML. */
export function PreviewFrontmatter({
  properties,
  links,
  options,
}: {
  properties: Property[];
  links?: PreviewLinks;
  options: PreviewProperties;
}) {
  return (
    <dl className="markdown-preview__properties" aria-label={options.labels.properties}>
      {properties.map((property) => (
        <div key={`${property.line}:${property.key}`} className="markdown-preview__property">
          <dt>{property.key}</dt>
          <dd>
            <ValueView
              propertyKey={property.key}
              value={property.value}
              type={property.type}
              links={links}
              options={options}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}
