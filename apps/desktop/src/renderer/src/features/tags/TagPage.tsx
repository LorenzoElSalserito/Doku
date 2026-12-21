import { Fragment, useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Icon, IconButton } from '@doku/ui';
import { isTagOrChild, normalizeTag, tagWithAncestors } from '@doku/domain';
import type { TagCount } from '@doku/application';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { vaultFolder } from '../links/vaultPaths.js';
import { useTagPage } from './useTags.js';

interface TagPageProps {
  tag: string;
  /** Every tag of the vault, for the child tags of this one. */
  tags: readonly TagCount[];
  onClose: () => void;
  onOpenTag: (tag: string) => void;
  /** Opens a note (vault-relative path), at a 0-based line when given. */
  onOpenNote: (path: string, line?: number) => void;
}

const TAG_TOKEN_RE = /#(?:\[\[[^\]]+\]\]|[^\s#,.;:!?()[\]{}"']+)/gu;

/** Block text with the tags of this page marked. */
function markTags(text: string, tag: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TAG_TOKEN_RE)) {
    const at = match.index ?? 0;
    if (!isTagOrChild(normalizeTag(match[0]), tag)) continue;
    if (at > last) out.push(text.slice(last, at));
    out.push(
      <mark key={at} className="tag-page__mark">
        {match[0]}
      </mark>,
    );
    last = at + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/**
 * The page of a tag (PRD V2.8.2): a view over the editor, not a
 * file. Lists the notes tagged with the tag or a child tag and, under each
 * note, the blocks that carry it; a click opens the note at that block.
 */
export function TagPage({ tag, tags, onClose, onOpenTag, onOpenNote }: TagPageProps) {
  const copy = useDict().tags;
  const { language } = useI18n();
  const state = useTagPage(tag);
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const format = new Intl.NumberFormat(language);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, []);
  useEffect(() => headingRef.current?.focus(), [tag]);

  const ancestors = tagWithAncestors(tag).slice(0, -1);
  const label = tag.split('/').pop() ?? tag;
  const depth = tag.split('/').length;
  const children = tags.filter((item) => item.name.startsWith(`${tag}/`) && item.name.split('/').length === depth + 1);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    onClose();
  };

  const notes = state.status === 'ready' ? state.notes : [];
  const blockCount = notes.reduce((sum, note) => sum + note.blocks.length, 0);

  return (
    <section className="tag-page" aria-labelledby={headingId} data-testid="tag-page" onKeyDown={handleKeyDown}>
      <header className="tag-page__header">
        <div className="tag-page__title-row">
          <span className="tag-page__icon" aria-hidden="true">
            <Icon name="hash" size={20} />
          </span>
          <h2 id={headingId} ref={headingRef} className="tag-page__title" tabIndex={-1}>
            {ancestors.map((ancestor) => (
              <Fragment key={ancestor}>
                <button
                  type="button"
                  className="tag-page__parent"
                  title={copy.openTag.replace('{{tag}}', ancestor)}
                  onClick={() => onOpenTag(ancestor)}
                >
                  {ancestor.split('/').pop()}
                </button>
                <span className="tag-page__separator" aria-hidden="true">
                  /
                </span>
              </Fragment>
            ))}
            <span>{label}</span>
          </h2>
          <IconButton label={copy.close} onClick={onClose}>
            <Icon name="x-lg" size={16} />
          </IconButton>
        </div>
        {state.status === 'ready' ? (
          <p className="tag-page__summary">
            {copy.summary
              .replace('{{notes}}', format.format(notes.length))
              .replace('{{blocks}}', format.format(blockCount))}
          </p>
        ) : null}
        {children.length > 0 ? (
          <div className="tag-page__children">
            <span className="tag-page__children-label">{copy.children}</span>
            <ul>
              {children.map((child) => (
                <li key={child.name}>
                  <button type="button" className="tag-page__chip" onClick={() => onOpenTag(child.name)}>
                    #{child.name.split('/').pop()}
                    <span className="tag-page__chip-count">{format.format(child.count)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </header>

      <div className="tag-page__body" aria-busy={state.status === 'loading' || undefined}>
        {state.status === 'loading' ? (
          <p className="workspace__panel-meta">{copy.loading}</p>
        ) : state.status === 'error' ? (
          <p className="tag-page__error" role="alert">
            {copy.error}
          </p>
        ) : notes.length === 0 ? (
          <p className="workspace__panel-meta">{copy.pageEmpty}</p>
        ) : (
          <ul className="tag-page__notes">
            {notes.map((note) => {
              const folder = vaultFolder(note.path);
              return (
                <li key={note.path} className="tag-page__note">
                  <div className="tag-page__note-head">
                    <button type="button" className="tag-page__note-title" onClick={() => onOpenNote(note.path)}>
                      <Icon name="file-earmark-text" size={14} />
                      <span>{note.title}</span>
                    </button>
                    {folder ? <span className="tag-page__note-path">{folder}</span> : null}
                    {note.noteTagged ? <span className="tag-page__badge">{copy.noteTagged}</span> : null}
                  </div>
                  {note.blocks.length > 0 ? (
                    <ul className="tag-page__blocks">
                      {note.blocks.map((block) => (
                        <li key={block.line}>
                          <button
                            type="button"
                            className="tag-page__block"
                            aria-label={`${block.text} · ${copy.openAtLine.replace('{{line}}', String(block.line + 1))}`}
                            onClick={() => onOpenNote(note.path, block.line)}
                          >
                            {markTags(block.text, tag)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
