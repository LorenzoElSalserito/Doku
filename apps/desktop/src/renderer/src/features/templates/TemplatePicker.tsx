/**
 * Choosing a template (PRD V2.11): the vault's `templates/*.md` in a list
 * that filters as you type, with the filled-in template previewed on the
 * right on wide windows. To insert it where the caret is, or, with a name,
 * to start a new note from it.
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { splitTemplate } from '@doku/domain';
import { Button, Icon, Input } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { fuzzyMatch } from '../search/fuzzy.js';
import { MarkdownPreview } from '../workspace/MarkdownPreview.js';

export interface TemplateEntry {
  path: string;
  title: string;
}

export type TemplatePickerMode = 'insert' | 'new';

export interface TemplatePickerProps {
  mode: TemplatePickerMode;
  /** Null while the list loads. */
  templates: readonly TemplateEntry[] | null;
  /** Folder a new note goes to (`''`: the vault root). */
  folder: string;
  /** The template filled in for `title`, for the preview. */
  preview: (path: string, title: string) => Promise<string>;
  onChoose: (template: TemplateEntry, name: string) => Promise<void>;
  onClose: () => void;
}

export function TemplatePicker({ mode, templates, folder, preview, onChoose, onClose }: TemplatePickerProps) {
  const copy = useDict().templates;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shown, setShown] = useState<{ path: string; text: string } | null>(null);
  // A new filter starts from its first template in the same render: an Enter
  // right after typing must not take the template at the old position.
  const [activeFor, setActiveFor] = useState(query);
  if (activeFor !== query) {
    setActiveFor(query);
    setActive(0);
  }

  const matches = useMemo(() => {
    if (!templates) return [];
    if (!query.trim()) return [...templates];
    return templates
      .map((template) => ({ template, match: fuzzyMatch(query, template.title) }))
      .filter((item) => item.match !== null)
      .sort((a, b) => b.match!.score - a.match!.score)
      .map((item) => item.template);
  }, [query, templates]);
  const current = matches[Math.min(active, matches.length - 1)] ?? null;
  const title = name.trim() || copy.untitled;

  // Opens as a modal dialog; Escape and a click outside close it.
  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!node.open) node.showModal();
    (mode === 'new' ? nameRef : searchRef).current?.focus();
    const handleCancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    node.addEventListener('cancel', handleCancel);
    return () => {
      node.removeEventListener('cancel', handleCancel);
      if (node.open) node.close();
      // Right away: a key pressed as the dialog goes would land nowhere.
      if (opener?.isConnected) opener.focus();
    };
  }, [mode, onClose]);

  useEffect(() => {
    if (!current) {
      setShown(null);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      void preview(current.path, title).then(
        (text) => live && setShown({ path: current.path, text }),
        () => live && setShown({ path: current.path, text: '' }),
      );
    }, 80);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [current, preview, title]);

  const choose = async (template: TemplateEntry | null) => {
    if (!template || busy) return;
    if (mode === 'new' && !name.trim()) {
      setError(copy.nameRequired);
      nameRef.current?.focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onChoose(template, name.trim());
    } catch (reason) {
      setError(reason instanceof Error && reason.message ? reason.message : copy.failed);
      setBusy(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (matches.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((index) => (Math.min(index, matches.length - 1) + step + matches.length) % matches.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      void choose(current);
    }
  };

  const listId = `${baseId}-list`;
  const optionId = (index: number) => `${baseId}-option-${index}`;
  const activeIndex = current ? matches.indexOf(current) : -1;
  // Both fields move through the list with the arrows; they point at it only while it is there.
  const listShown = templates !== null && templates.length > 0 && matches.length > 0;
  const listLinks = {
    'aria-controls': listShown ? listId : undefined,
    'aria-activedescendant': listShown && activeIndex >= 0 ? optionId(activeIndex) : undefined,
  };
  const heading = mode === 'new' ? copy.newTitle : copy.insertTitle;

  let body;
  if (templates === null) body = <p className="palette__empty">{copy.loading}</p>;
  else if (templates.length === 0) body = <p className="palette__empty">{copy.empty}</p>;
  else if (matches.length === 0) body = <p className="palette__empty">{copy.noMatch}</p>;
  else {
    body = (
      <ul id={listId} role="listbox" aria-label={heading} className="template-picker__list">
        {matches.map((template, index) => (
          <li
            key={template.path}
            id={optionId(index)}
            role="option"
            aria-selected={index === activeIndex}
            className={`template-picker__option${index === activeIndex ? ' template-picker__option--active' : ''}`}
            onMouseMove={() => {
              if (index !== activeIndex) setActive(index);
            }}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => void choose(template)}
          >
            <Icon name="file-earmark-text" size={16} className="palette__icon" />
            <span className="palette__stack">
              <span className="palette__primary">{template.title}</span>
              <span className="palette__secondary">{template.path}</span>
            </span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      className="palette template-picker"
      aria-labelledby={`${baseId}-title`}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="palette__card template-picker__card">
        <header className="template-picker__head">
          <span className="template-picker__badge" aria-hidden="true">
            <Icon name={mode === 'new' ? 'file-earmark-plus' : 'file-earmark-text'} size={16} />
          </span>
          <h2 id={`${baseId}-title`} className="template-picker__title">
            {heading}
          </h2>
          <Button variant="ghost" size="sm" aria-label={copy.cancel} onClick={onClose}>
            <Icon name="x-lg" size={14} />
          </Button>
        </header>

        {mode === 'new' ? (
          <div className="template-picker__name">
            <label htmlFor={`${baseId}-name-input`} className="template-picker__label">
              {copy.name}
            </label>
            <Input
              ref={nameRef}
              id={`${baseId}-name-input`}
              value={name}
              placeholder={copy.namePlaceholder}
              aria-describedby={`${baseId}-folder`}
              aria-invalid={error === copy.nameRequired || undefined}
              {...listLinks}
              spellCheck={false}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError('');
              }}
              onKeyDown={handleKeyDown}
            />
            <span id={`${baseId}-folder`} className="template-picker__folder">
              {copy.inFolder.replace('{{folder}}', () => folder || copy.root)}
            </span>
          </div>
        ) : null}

        <div className="palette__field">
          <Icon name="search" size={16} className="palette__field-icon" />
          <Input
            ref={searchRef}
            role="combobox"
            aria-label={copy.search}
            aria-expanded={listShown}
            aria-autocomplete="list"
            {...listLinks}
            placeholder={copy.search}
            value={query}
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>

        <p className="palette__summary" role="status" aria-live="polite">
          {error ||
            (templates && templates.length > 0
              ? matches.length === 1
                ? copy.countOne
                : copy.count.replace('{{count}}', () => String(matches.length))
              : '')}
        </p>

        <div className="template-picker__body">
          <div className="template-picker__choices">{body}</div>
          <section className="template-picker__preview" aria-label={copy.preview}>
            <h3 className="template-picker__preview-title">{copy.preview}</h3>
            <div className="template-picker__preview-page">
              {shown && current && shown.path === current.path ? (
                <TemplatePreview text={shown.text} emptyLabel={copy.previewEmpty} />
              ) : (
                <p className="palette__empty">{current ? copy.loading : copy.previewEmpty}</p>
              )}
            </div>
          </section>
        </div>

        <footer className="template-picker__foot">
          <p className="palette__hint template-picker__hint" aria-hidden="true">
            {copy.hint}
          </p>
          <Button variant="secondary" onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button variant="primary" disabled={!current || busy} onClick={() => void choose(current)}>
            {mode === 'new' ? copy.create : copy.insert}
          </Button>
        </footer>
      </div>
    </dialog>
  );
}

/** A front matter property's value on one line: `key: value`, or its `- item` lines joined with commas. */
function propertyValue([first, ...rest]: string[]): string {
  return [first!.slice(first!.indexOf(':') + 1), ...rest]
    .map((line) => line.trim().replace(/^- /, ''))
    .filter(Boolean)
    .join(', ');
}

/** The filled-in template: its front matter as a list of properties, then its body. */
function TemplatePreview({ text, emptyLabel }: { text: string; emptyLabel: string }) {
  const parts = useMemo(() => splitTemplate(text), [text]);
  return (
    <>
      {parts.properties.length > 0 ? (
        <dl className="template-picker__props">
          {parts.properties.map((property) => (
            <div key={property.key} className="template-picker__prop">
              <dt>{property.key}</dt>
              <dd>{propertyValue(property.lines) || '—'}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <MarkdownPreview content={parts.body} emptyLabel={emptyLabel} />
    </>
  );
}
