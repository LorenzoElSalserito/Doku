import { useId, useMemo, useState, type FormEvent } from 'react';
import { Button, Icon, IconButton, ListRow, RailSection, useTooltip } from '@doku/ui';
import {
  parseNote,
  removeFrontmatterProperty,
  setBlockProperty,
  setFrontmatterProperty,
  type Block,
  type Property,
  type PropertyType,
  type PropertyValue,
} from '@doku/domain';
import type { PropertyCatalog, PropertySchemaProblem } from '@doku/application';
import { useDict } from '../../i18n/I18nProvider.js';
import { useCaretLine, type CaretLine } from './caretLine.js';
import { PropertyValueEditor, SuggestionList } from './PropertyEditors.js';
import {
  blockAtLine,
  emptyValue,
  keyProblem,
  typeForNewKey,
  viewProperty,
  type PropertyView,
} from './propertyModel.js';
import type { NamespaceInfo } from './useNamespace.js';

interface PropertiesPanelProps {
  /** Text of the open document; null when nothing is open. */
  content: string | null;
  caret: CaretLine;
  catalog: PropertyCatalog | null;
  noteTitles: readonly string[];
  /** Writes the edited text back to the document (one undoable edit). */
  onChange: (next: string) => void;
  onOpenLink?: (target: string) => void;
  onOpenTag?: (tag: string) => void;
  onOpenNote?: (path: string) => void;
  /** Folders above the note and notes inside it; null outside a vault. */
  namespace: NamespaceInfo | null;
}

/**
 * Inspector pane "Properties" (PRD V2.8.1): the note's front
 * matter and the properties of the block at the caret, each with an editor
 * for its type, plus the note's namespace. Every change is one lossless edit
 * of the text: other keys, comments and formatting stay as written.
 */
export function PropertiesPanel({
  content,
  caret,
  catalog,
  noteTitles,
  onChange,
  onOpenLink,
  onOpenTag,
  onOpenNote,
  namespace,
}: PropertiesPanelProps) {
  const copy = useDict().properties;
  const caretLine = useCaretLine(caret);
  const note = useMemo(() => (content === null ? null : parseNote('note.md', content)), [content]);
  const [focusKey, setFocusKey] = useState<string | null>(null);

  if (content === null || !note) {
    return <p className="workspace__panel-meta properties-panel__empty">{copy.noDocument}</p>;
  }

  const unclosed = note.warnings.some((warning) => warning.code === 'frontmatter-unclosed');
  const malformed = note.warnings.some((warning) => warning.code === 'frontmatter-malformed');
  const block = caretLine === null ? null : blockAtLine(note.blocks, caretLine);
  const shared = { catalog, noteTitles, onOpenLink, onOpenTag, focusKey };

  const writeNote = (key: string, value: PropertyValue, type: PropertyType) =>
    onChange(setFrontmatterProperty(content, key, { value, type }));
  const writeBlock = (target: Block, key: string, value: PropertyValue | undefined, type: PropertyType) =>
    onChange(setBlockProperty(content, target, key, value === undefined ? null : { value, type }));

  return (
    <div className="properties-panel">
      {catalog && catalog.schemaProblems.length > 0 ? <SchemaProblems problems={catalog.schemaProblems} /> : null}

      <RailSection id="inspector-properties-note" title={copy.noteSection} count={note.frontmatter.length}>
        {unclosed || malformed ? (
          <p className="properties-notice" role="note">
            <Icon name="exclamation-triangle" size={14} />
            <span>{unclosed ? copy.unclosed : copy.malformed}</span>
          </p>
        ) : null}
        <PropertyList
          properties={note.frontmatter}
          emptyText={copy.empty}
          {...shared}
          onCommit={writeNote}
          onRemove={(key) => onChange(removeFrontmatterProperty(content, key))}
        />
        {unclosed ? null : (
          <AddProperty
            target="note"
            existing={note.frontmatter.map((property) => property.key)}
            catalog={catalog}
            onAdd={(key) => {
              const type = typeForNewKey(key, catalog);
              setFocusKey(key);
              writeNote(key, emptyValue(type), type);
            }}
          />
        )}
      </RailSection>

      <RailSection id="inspector-properties-block" title={copy.blockSection} count={block?.properties.length}>
        {block ? (
          <>
            <p className="properties-block-caption" title={block.text}>
              {block.text || copy.blockUntitled}
            </p>
            <PropertyList
              properties={block.properties}
              emptyText={copy.blockEmpty}
              {...shared}
              onCommit={(key, value, type) => writeBlock(block, key, value, type)}
              onRemove={(key) => writeBlock(block, key, undefined, 'text')}
            />
            <AddProperty
              target="block"
              existing={block.properties.map((property) => property.key)}
              catalog={catalog}
              onAdd={(key) => {
                const type = typeForNewKey(key, catalog);
                setFocusKey(key);
                writeBlock(block, key, emptyValue(type), type);
              }}
            />
          </>
        ) : (
          <p className="workspace__panel-meta">{copy.blockNone}</p>
        )}
      </RailSection>

      {namespace && (namespace.crumbs.length > 0 || namespace.children.length > 0) ? (
        <NamespaceSection namespace={namespace} onOpenNote={onOpenNote} />
      ) : null}
    </div>
  );
}

interface PropertyListProps {
  properties: Property[];
  emptyText: string;
  catalog: PropertyCatalog | null;
  noteTitles: readonly string[];
  focusKey: string | null;
  onOpenLink?: (target: string) => void;
  onOpenTag?: (tag: string) => void;
  onCommit: (key: string, value: PropertyValue, type: PropertyType) => void;
  onRemove: (key: string) => void;
}

function PropertyList({ properties, emptyText, catalog, focusKey, onCommit, onRemove, ...rest }: PropertyListProps) {
  if (properties.length === 0) return <p className="workspace__panel-meta">{emptyText}</p>;
  return (
    <ul className="property-list">
      {properties.map((property) => (
        <PropertyRow
          key={`${property.line}:${property.key}`}
          view={viewProperty(property.key, property.value, property.type, catalog)}
          autoFocus={focusKey === property.key}
          onCommit={(value, type) => onCommit(property.key, value, type)}
          onRemove={() => onRemove(property.key)}
          {...rest}
        />
      ))}
    </ul>
  );
}

function PropertyRow({
  view,
  autoFocus,
  noteTitles,
  onOpenLink,
  onOpenTag,
  onCommit,
  onRemove,
}: {
  view: PropertyView;
  autoFocus: boolean;
  noteTitles: readonly string[];
  onOpenLink?: (target: string) => void;
  onOpenTag?: (tag: string) => void;
  onCommit: (value: PropertyValue, type: PropertyType) => void;
  onRemove: () => void;
}) {
  const copy = useDict().properties;
  const labelId = useId();
  return (
    <li className="property-row" data-property={view.key}>
      <div className="property-row__head">
        <span id={labelId} className="property-row__key" title={view.key}>
          {view.key}
        </span>
        {view.issue ? <IssueBadge view={view} /> : null}
        <span className="property-row__type">{copy.types[view.editorType]}</span>
        <IconButton
          size="sm"
          className="property-row__remove"
          label={copy.remove.replace('{{key}}', view.key)}
          onClick={onRemove}
        >
          <Icon name="trash3" size={14} />
        </IconButton>
      </div>
      <PropertyValueEditor
        view={view}
        labelId={labelId}
        noteTitles={noteTitles}
        onOpenLink={onOpenLink}
        onOpenTag={onOpenTag}
        onCommit={onCommit}
        autoFocus={autoFocus}
      />
    </li>
  );
}

/** Warning icon with a text tooltip: the value does not fit the schema. */
function IssueBadge({ view }: { view: PropertyView }) {
  const copy = useDict().properties;
  const text =
    view.issue === 'type'
      ? copy.mismatchType.replace('{{type}}', copy.types[view.schema?.type ?? view.editorType])
      : copy.mismatchValue.replace('{{values}}', (view.schema?.values ?? []).join(', '));
  const tooltip = useTooltip(text);
  return (
    <>
      <span className="property-row__issue" role="img" aria-label={text} tabIndex={0} {...tooltip.triggerProps}>
        <Icon name="exclamation-triangle" size={14} />
      </span>
      {tooltip.bubble}
    </>
  );
}

function AddProperty({
  target,
  existing,
  catalog,
  onAdd,
}: {
  target: 'note' | 'block';
  existing: string[];
  catalog: PropertyCatalog | null;
  onAdd: (key: string) => void;
}) {
  const copy = useDict().properties;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [tried, setTried] = useState(false);
  const listId = useId();
  const errorId = useId();
  const problem = keyProblem(name, existing, target);
  const suggestions = (catalog?.keys ?? [])
    .map((key) => key.key)
    .filter((key) => keyProblem(key, existing, target) === null);

  const close = () => {
    setOpen(false);
    setName('');
    setTried(false);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (problem) return;
    onAdd(name.trim());
    close();
  };

  if (!open) {
    return (
      <button type="button" className="workspace-explorer__action properties-add" onClick={() => setOpen(true)}>
        <Icon name="plus-lg" size={14} />
        {target === 'note' ? copy.addProperty : copy.addToBlock}
      </button>
    );
  }
  const error = tried && problem ? copy.keyProblems[problem].replace('{{key}}', name.trim()) : null;
  return (
    <form className="properties-add-form" onSubmit={submit}>
      <input
        className="doku-input property-input"
        aria-label={copy.keyLabel}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        placeholder={copy.keyPlaceholder}
        value={name}
        list={suggestions.length > 0 ? listId : undefined}
        autoFocus
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close();
          }
        }}
      />
      {suggestions.length > 0 ? <SuggestionList id={listId} values={suggestions} /> : null}
      <div className="properties-add-form__actions">
        <Button size="sm" type="submit">
          {copy.add}
        </Button>
        <Button size="sm" variant="ghost" onClick={close}>
          {copy.cancel}
        </Button>
      </div>
      {error ? (
        <p id={errorId} className="properties-add-form__error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}

function SchemaProblems({ problems }: { problems: PropertySchemaProblem[] }) {
  const copy = useDict().properties;
  return (
    <div className="properties-notice properties-notice--schema" role="note">
      <Icon name="exclamation-triangle" size={14} />
      <ul>
        {problems.map((problem, index) => (
          <li key={index}>
            {copy.schemaProblem.replace(
              '{{detail}}',
              copy.schemaProblems[problem.code]
                .replace('{{key}}', 'key' in problem ? problem.key : '')
                .replace('{{type}}', 'type' in problem ? problem.type : ''),
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function NamespaceSection({ namespace, onOpenNote }: { namespace: NamespaceInfo; onOpenNote?: (path: string) => void }) {
  const copy = useDict().properties;
  return (
    <RailSection id="inspector-properties-namespace" title={copy.namespaceSection} count={namespace.children.length || undefined}>
      {namespace.crumbs.length > 0 ? (
        <nav aria-label={copy.namespaceLabel}>
          <ol className="properties-breadcrumb">
            {namespace.crumbs.map((crumb) => (
              <li key={crumb.folder}>
                {crumb.exists && onOpenNote ? (
                  <button type="button" className="properties-breadcrumb__link" onClick={() => onOpenNote(crumb.notePath)}>
                    {crumb.label}
                  </button>
                ) : (
                  <span>{crumb.label}</span>
                )}
                <Icon name="chevron-right" size={10} />
              </li>
            ))}
            <li aria-current="page">{namespace.title}</li>
          </ol>
        </nav>
      ) : null}
      {namespace.children.length > 0 ? (
        <>
          <h4 className="properties-subheading">{copy.namespaceChildren}</h4>
          <ul className="inspector-recent">
            {namespace.children.map((child) => (
              <li key={child.path}>
                <ListRow
                  icon="file-earmark-text"
                  label={child.title}
                  meta={child.relative !== child.title ? child.relative : undefined}
                  title={child.path}
                  onClick={() => onOpenNote?.(child.path)}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </RailSection>
  );
}
