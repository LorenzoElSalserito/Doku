/**
 * "Snippets" in Preferences (PRD V2.11): texts the user inserts often, each
 * with a name for the palette, an optional shortcut and a body that takes
 * the template variables. Saved with the app settings, for every vault.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { COMMAND_DEFINITIONS, normalizeShortcut, type CommandDefinition } from '@doku/application';
import type { Settings, SettingsPatch, Snippet } from '@doku/schemas';
import { Button, Icon, IconButton, Input, Kbd, formatShortcut, isMac } from '@doku/ui';
import { shortcutOfEvent } from '../../commands/registry.js';
import { useDict } from '../../i18n/I18nProvider.js';
import { isReservedShortcut } from '../templates/reservedShortcuts.js';

interface SnippetsFieldProps {
  settings: Settings;
  onUpdate: (patch: SettingsPatch) => Promise<void>;
}

const newId = () => window.crypto.randomUUID();

export function SnippetsField({ settings, onUpdate }: SnippetsFieldProps) {
  const dict = useDict();
  const copy = dict.snippets;
  const snippets = settings.snippets;
  const [focusId, setFocusId] = useState<string | null>(null);
  // Each change builds on the one before, not on the last render: settings
  // come back only after the save, and two quick changes (a body left on
  // blur, then "Add") must not drop the first. Synced while nothing is saving.
  const latest = useRef(snippets);
  const saving = useRef(0);
  if (saving.current === 0) latest.current = snippets;

  const save = (change: (current: Snippet[]) => Snippet[]) => {
    const next = change(latest.current);
    latest.current = next;
    saving.current += 1;
    void onUpdate({ snippets: next }).finally(() => {
      saving.current -= 1;
    });
  };
  /** Changes some fields of one snippet, over its latest version. */
  const patch = (id: string, change: Partial<Omit<Snippet, 'id'>>) =>
    save((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item)));

  /** Why `shortcut` cannot be this snippet's (taken by a command, the editor or another snippet); null when it is free. */
  const problemOf = (shortcut: string, self: string): string | null => {
    const key = normalizeShortcut(shortcut);
    const taken = (owner: string) =>
      copy.conflict.replace('{{shortcut}}', () => formatShortcut(shortcut)).replace('{{command}}', () => owner);
    const command = (COMMAND_DEFINITIONS as readonly CommandDefinition[]).find(
      (definition) => definition.shortcut && normalizeShortcut(definition.shortcut) === key,
    );
    if (command) {
      const labels = dict.commands.labels as Record<string, string>;
      return taken(labels[command.id] ?? command.id);
    }
    if (isReservedShortcut(shortcut)) return copy.reserved.replace('{{shortcut}}', () => formatShortcut(shortcut));
    const other = latest.current.find(
      (item) => item.id !== self && item.shortcut && normalizeShortcut(item.shortcut) === key,
    );
    return other ? taken(other.name) : null;
  };

  return (
    <fieldset className="settings-field snippets">
      <legend className="settings-field__label">{copy.title}</legend>
      <p className="settings-field__hint">{copy.description}</p>
      {snippets.length === 0 ? <p className="snippets__empty">{copy.empty}</p> : null}
      <ul className="snippets__list">
        {snippets.map((snippet) => (
          <li key={snippet.id}>
            <SnippetCard
              snippet={snippet}
              autoFocus={snippet.id === focusId}
              problemOf={(shortcut) => problemOf(shortcut, snippet.id)}
              onChange={(change) => patch(snippet.id, change)}
              onRemove={() => save((current) => current.filter((item) => item.id !== snippet.id))}
            />
          </li>
        ))}
      </ul>
      <div>
        <Button
          variant="secondary"
          size="sm"
          disabled={snippets.length >= 200}
          onClick={() => {
            const id = newId();
            setFocusId(id);
            save((current) => [...current, { id, name: copy.untitled, shortcut: null, body: '' }]);
          }}
        >
          <Icon name="plus-lg" size={14} />
          {copy.add}
        </Button>
      </div>
    </fieldset>
  );
}

function SnippetCard({
  snippet,
  autoFocus,
  problemOf,
  onChange,
  onRemove,
}: {
  snippet: Snippet;
  autoFocus: boolean;
  problemOf: (shortcut: string) => string | null;
  onChange: (change: Partial<Omit<Snippet, 'id'>>) => void;
  onRemove: () => void;
}) {
  const copy = useDict().snippets;
  const baseId = useId();
  const [name, setName] = useState(snippet.name);
  const [body, setBody] = useState(snippet.body);
  const [recording, setRecording] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => setName(snippet.name), [snippet.name]);
  useEffect(() => setBody(snippet.body), [snippet.body]);

  const commitName = () => {
    const next = name.trim();
    if (!next) setName(snippet.name);
    else if (next !== snippet.name) onChange({ name: next });
  };
  const commitBody = () => {
    if (body !== snippet.body) onChange({ body });
  };

  const clearShortcut = () => {
    setProblem('');
    onChange({ shortcut: null });
  };

  const record = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!recording || event.key === 'Tab') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') {
      setRecording(false);
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      setRecording(false);
      clearShortcut();
      return;
    }
    const shortcut = shortcutOfEvent(event.nativeEvent, isMac());
    if (!shortcut) return;
    const reason = problemOf(shortcut);
    setRecording(false);
    if (reason) {
      setProblem(reason);
      return;
    }
    setProblem('');
    onChange({ shortcut });
  };

  return (
    <article className="snippet-card" aria-labelledby={`${baseId}-name`}>
      <div className="snippet-card__row">
        <div className="snippet-card__field snippet-card__field--name">
          <label
            id={`${baseId}-name`}
            htmlFor={`${baseId}-name-input`}
            className="snippet-card__label"
          >
            {copy.name}
          </label>
          <Input
            id={`${baseId}-name-input`}
            value={name}
            autoFocus={autoFocus}
            maxLength={120}
            placeholder={copy.namePlaceholder}
            onChange={(event) => setName(event.target.value)}
            data-draft
            onBlur={commitName}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
          />
        </div>
        <div className="snippet-card__tools">
          <div className="snippet-card__field">
            <span id={`${baseId}-shortcut`} className="snippet-card__label">
              {copy.shortcut}
            </span>
            <div className="snippet-card__shortcut">
              <button
                type="button"
                className={`snippet-card__record${recording ? ' snippet-card__record--on' : ''}`}
                aria-labelledby={`${baseId}-shortcut ${baseId}-shortcut-value`}
                aria-describedby={problem ? `${baseId}-problem` : undefined}
                aria-pressed={recording}
                onClick={() => setRecording((value) => !value)}
                onBlur={() => setRecording(false)}
                onKeyDown={record}
              >
                <span id={`${baseId}-shortcut-value`}>
                  {recording ? (
                    copy.shortcutRecord
                  ) : snippet.shortcut ? (
                    <Kbd>{formatShortcut(snippet.shortcut)}</Kbd>
                  ) : (
                    copy.shortcutNone
                  )}
                </span>
              </button>
              {snippet.shortcut && !recording ? (
                <IconButton label={copy.shortcutClear} size="sm" onClick={clearShortcut}>
                  <Icon name="x-lg" size={12} />
                </IconButton>
              ) : null}
            </div>
          </div>
          <IconButton
            label={copy.remove.replace('{{name}}', () => snippet.name)}
            size="sm"
            className="snippet-card__remove"
            onClick={onRemove}
          >
            <Icon name="trash" size={14} />
          </IconButton>
        </div>
      </div>
      {problem ? (
        <p id={`${baseId}-problem`} className="snippet-card__problem" role="alert">
          {problem}
        </p>
      ) : null}
      <div className="snippet-card__field">
        <label htmlFor={`${baseId}-body`} className="snippet-card__label">
          {copy.body}
        </label>
        <textarea
          id={`${baseId}-body`}
          className="snippet-card__body"
          value={body}
          rows={4}
          maxLength={20_000}
          spellCheck={false}
          aria-describedby={`${baseId}-hint`}
          onChange={(event) => setBody(event.target.value)}
          data-draft
          onBlur={commitBody}
        />
        <span id={`${baseId}-hint`} className="settings-field__hint">
          {copy.bodyHint}
        </span>
      </div>
    </article>
  );
}
