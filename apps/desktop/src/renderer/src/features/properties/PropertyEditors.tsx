import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { Icon, IconButton, Switch } from '@doku/ui';
import { normalizeTag, type PropertyType, type PropertyValue } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';
import { isTagsKey, listItems, type PropertyView } from './propertyModel.js';

export interface PropertyEditorProps {
  view: PropertyView;
  /** Id of the element that names the property (its key). */
  labelId: string;
  onCommit: (value: PropertyValue, type: PropertyType) => void;
  /** Follows a link value; absent outside a vault. */
  onOpenLink?: (target: string) => void;
  /** Opens a tag page from a `tags` chip; absent outside a vault. */
  onOpenTag?: (tag: string) => void;
  /** Note titles offered for link values. */
  noteTitles: readonly string[];
  autoFocus?: boolean;
}

/** Completion values of an input, capped so a large vault keeps the list light. */
export function SuggestionList({ id, values }: { id: string; values: readonly string[] }) {
  return (
    <datalist id={id}>
      {values.slice(0, 200).map((value) => (
        <option key={value} value={value} />
      ))}
    </datalist>
  );
}

/** Value as the text an input shows for its type. */
function inputText(value: PropertyValue, type: PropertyType): string {
  if (value === null || Array.isArray(value)) return '';
  const text = String(value);
  if (type === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : '';
  if (type === 'datetime') return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text) ? text.slice(0, 16) : '';
  return text;
}

/** Text typed in an input, as the value of the property type. */
function parseInput(text: string, type: PropertyType): PropertyValue {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  if (type === 'number') {
    const number = Number(trimmed);
    return Number.isFinite(number) ? number : trimmed;
  }
  return type === 'text' ? text : trimmed;
}

const INPUT_TYPES: Partial<Record<PropertyType, string>> = {
  number: 'number',
  date: 'date',
  datetime: 'datetime-local',
};

/** One-line editor for text, number, date, date-time and link values. Commits on Enter or blur; Escape reverts. */
function ScalarEditor({ view, labelId, onCommit, onOpenLink, noteTitles, autoFocus }: PropertyEditorProps) {
  const dict = useDict().properties;
  const type = view.editorType;
  const written = inputText(view.value, type);
  const [draft, setDraft] = useState(written);
  const listId = useId();
  useEffect(() => setDraft(written), [written]);

  const commit = (text: string) => {
    if (text === written) return;
    onCommit(parseInput(text, type), type);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commit(event.currentTarget.value);
    } else if (event.key === 'Escape') {
      // At once: leaving the field commits what it shows.
      flushSync(() => setDraft(written));
      event.currentTarget.blur();
    }
  };
  const suggestions = type === 'link' ? noteTitles : view.suggestions;
  const live = type === 'date';

  return (
    <div className="property-editor property-editor--scalar">
      <input
        className="doku-input property-input"
        type={INPUT_TYPES[type] ?? 'text'}
        step={type === 'number' ? 'any' : undefined}
        aria-labelledby={labelId}
        data-draft
        value={draft}
        placeholder={type === 'link' ? dict.linkPlaceholder : dict.emptyValue}
        list={suggestions.length > 0 ? listId : undefined}
        autoFocus={autoFocus}
        onChange={(event) => {
          setDraft(event.target.value);
          if (live) commit(event.target.value);
        }}
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={handleKeyDown}
      />
      {suggestions.length > 0 ? <SuggestionList id={listId} values={suggestions} /> : null}
      {type === 'link' && onOpenLink && written ? (
        <IconButton
          size="sm"
          label={dict.openLink.replace('{{note}}', written)}
          onClick={() => onOpenLink(written)}
        >
          <Icon name="file-earmark-text" size={14} />
        </IconButton>
      ) : null}
    </div>
  );
}

/** Chips for list and link-list values, with a field that adds one more. */
function ListEditor({ view, labelId, onCommit, onOpenLink, onOpenTag, noteTitles, autoFocus }: PropertyEditorProps) {
  const dict = useDict().properties;
  const type = view.editorType;
  const items = listItems(view.value);
  const [draft, setDraft] = useState('');
  const listId = useId();
  const isTags = isTagsKey(view.key);
  const suggestions = (type === 'linkList' ? noteTitles : view.suggestions).filter((value) => !items.includes(value));

  const write = (next: string[]) => onCommit(next, type);
  const add = (text: string) => {
    const parts = (type === 'linkList' ? [text] : text.split(','))
      .map((part) => (isTags ? part.trim().replace(/^#/, '') : part.trim()))
      .filter((part) => part !== '' && !items.includes(part));
    setDraft('');
    if (parts.length > 0) write([...items, ...parts]);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || (event.key === ',' && type !== 'linkList')) {
      event.preventDefault();
      add(draft);
    } else if (event.key === 'Backspace' && draft === '' && items.length > 0) {
      event.preventDefault();
      write(items.slice(0, -1));
    } else if (event.key === 'Escape') {
      flushSync(() => setDraft(''));
      event.currentTarget.blur();
    }
  };
  const open = (item: string) => {
    if (isTags && onOpenTag) onOpenTag(normalizeTag(item));
    else if (type === 'linkList' && onOpenLink) onOpenLink(item);
  };
  const canOpen = (isTags && Boolean(onOpenTag)) || (type === 'linkList' && Boolean(onOpenLink));

  return (
    <div className="property-editor property-editor--list" role="group" aria-labelledby={labelId}>
      {items.length > 0 ? (
        <ul className="property-chips">
          {items.map((item) => (
            <li key={item} className="property-chip">
              {canOpen ? (
                <button type="button" className="property-chip__label property-chip__label--link" onClick={() => open(item)}>
                  {isTags ? `#${item}` : item}
                </button>
              ) : (
                <span className="property-chip__label">{isTags ? `#${item}` : item}</span>
              )}
              <button
                type="button"
                className="property-chip__remove"
                aria-label={dict.removeItem.replace('{{value}}', item)}
                onClick={() => write(items.filter((value) => value !== item))}
              >
                <Icon name="x" size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        className="doku-input property-input property-input--add"
        aria-label={dict.addItem.replace('{{key}}', view.key)}
        placeholder={dict.addItemPlaceholder}
        data-draft
        value={draft}
        list={suggestions.length > 0 ? listId : undefined}
        autoFocus={autoFocus}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => add(draft)}
        onKeyDown={handleKeyDown}
      />
      {suggestions.length > 0 ? <SuggestionList id={listId} values={suggestions} /> : null}
    </div>
  );
}

function BooleanEditor({ view, labelId, onCommit, autoFocus }: PropertyEditorProps) {
  return (
    <div className="property-editor property-editor--boolean">
      <Switch
        aria-labelledby={labelId}
        checked={view.value === true}
        autoFocus={autoFocus}
        onChange={(event) => onCommit(event.target.checked, 'boolean')}
      />
    </div>
  );
}

/** The editor of a property value, by type (PRD V2.3.3). */
export function PropertyValueEditor(props: PropertyEditorProps) {
  switch (props.view.editorType) {
    case 'boolean':
      return <BooleanEditor {...props} />;
    case 'list':
    case 'linkList':
      return <ListEditor {...props} />;
    default:
      return <ScalarEditor {...props} />;
  }
}
