import { useId, useMemo, useState } from 'react';
import { Button, RailSection } from '@doku/ui';
import type { BacklinkHit, UnlinkedHit } from '@doku/application';
import { countText } from '../../i18n/countText.js';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useEmptyText } from '../vault/indexReady.js';
import { writtenLinkLabel } from './linkLabel.js';
import { noteHrefTarget, parseWikiInner } from './linkSyntax.js';

interface BacklinksPanelProps {
  /** Vault path of the open note, or null when it is not in the vault. */
  notePath: string | null;
  backlinks: BacklinkHit[];
  unlinked: UnlinkedHit[];
  loading: boolean;
  onOpenNote: (path: string) => void;
  onLinkMention: (hit: UnlinkedHit) => void;
  /** Only the references to this block of the note. */
  blockId?: string | null;
  onShowAll?: () => void;
}

/**
 * Inspector pane "References" (PRD V2.5.2; PLAN K2.4): notes that link to the
 * open note, grouped by note with the block around each link, and mentions of
 * its title or aliases that are not links yet, each with a Link action.
 */
export function BacklinksPanel({
  notePath,
  backlinks,
  unlinked,
  loading,
  onOpenNote,
  onLinkMention,
  blockId = null,
  onShowAll,
}: BacklinksPanelProps) {
  const { dict, language } = useI18n();
  const copy = dict.links;
  const emptyText = useEmptyText();
  const filterId = useId();
  const [filter, setFilter] = useState('');
  const query = filter.trim().toLowerCase();

  const groups = useMemo(() => {
    const byNote = new Map<string, { title: string; hits: BacklinkHit[] }>();
    for (const hit of backlinks) {
      if (blockId && !hit.blockIds?.includes(blockId)) continue;
      if (query && !`${hit.sourceTitle} ${hit.context ?? ''}`.toLowerCase().includes(query)) continue;
      const group = byNote.get(hit.sourcePath) ?? { title: hit.sourceTitle, hits: [] };
      group.hits.push(hit);
      byNote.set(hit.sourcePath, group);
    }
    return [...byNote.entries()];
  }, [backlinks, blockId, query]);

  const mentions = useMemo(
    () =>
      query
        ? unlinked.filter((hit) => `${hit.sourceTitle} ${hit.context}`.toLowerCase().includes(query))
        : unlinked,
    [unlinked, query],
  );

  if (!notePath) {
    return <p className="workspace__panel-meta links-panel__empty">{copy.notInVault}</p>;
  }

  const linkedCount = groups.reduce((sum, [, group]) => sum + group.hits.length, 0);

  return (
    <div className="links-panel" aria-busy={loading || undefined}>
      <div className="links-panel__filter">
        <label htmlFor={filterId} className="sr-only">
          {copy.filterLabel}
        </label>
        <input
          id={filterId}
          type="search"
          className="doku-input links-panel__filter-input"
          placeholder={copy.filterPlaceholder}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
      </div>

      {blockId ? (
        <div className="links-panel__scope" role="status">
          <span>{copy.blockReferences.only}</span>
          <Button variant="ghost" size="sm" onClick={onShowAll}>
            {copy.blockReferences.all}
          </Button>
        </div>
      ) : null}

      <RailSection id="inspector-links-linked" title={copy.linkedTitle} count={linkedCount}>
        {groups.length === 0 ? (
          <p className="workspace__panel-meta">
            {loading ? copy.loading : query ? copy.emptyFilter : emptyText(copy.emptyLinked)}
          </p>
        ) : (
          <ul className="links-panel__groups">
            {groups.map(([path, group]) => (
              <li key={path} className="links-panel__group">
                <button
                  type="button"
                  className="links-panel__note"
                  title={path}
                  onClick={() => onOpenNote(path)}
                >
                  <span className="links-panel__note-title">{group.title}</span>
                  <span className="links-panel__note-count" aria-hidden="true">
                    {group.hits.length}
                  </span>
                  <span className="sr-only">{countText(copy.countLabelOne, copy.countLabel, group.hits.length, language)}</span>
                </button>
                <ul className="links-panel__hits">
                  {group.hits.map((hit) => (
                    <li key={hit.line}>
                      <p className="links-panel__context">
                        <ContextText text={hit.context ?? group.title} />
                      </p>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </RailSection>

      {blockId ? null : (
        <RailSection id="inspector-links-unlinked" title={copy.unlinkedTitle} count={mentions.length}>
          {mentions.length === 0 ? (
            <p className="workspace__panel-meta">
              {loading ? copy.loading : query ? copy.emptyFilter : emptyText(copy.emptyUnlinked)}
            </p>
          ) : (
            <ul className="links-panel__mentions">
              {mentions.map((hit) => (
                <li key={`${hit.sourcePath}:${hit.line}:${hit.start}`} className="links-panel__mention">
                  <button
                    type="button"
                    className="links-panel__note links-panel__note--small"
                    title={hit.sourcePath}
                    onClick={() => onOpenNote(hit.sourcePath)}
                  >
                    <span className="links-panel__note-title">{hit.sourceTitle}</span>
                  </button>
                  <p className="links-panel__context">
                    <Highlighted context={hit.context} text={hit.text} />
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="links-panel__link"
                    aria-label={`${copy.link}: ${hit.text} — ${hit.sourceTitle}`}
                    onClick={() => onLinkMention(hit)}
                  >
                    {copy.link}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </RailSection>
      )}
    </div>
  );
}

/** The context line with the first occurrence of the mention marked. */
function Highlighted({ context, text }: { context: string; text: string }) {
  const at = context.indexOf(text);
  if (at < 0) return <ContextText text={context} />;
  return (
    <>
      <ContextText text={context.slice(0, at)} />
      <mark className="links-panel__mark">{text}</mark>
      <ContextText text={context.slice(at + text.length)} />
    </>
  );
}

const CONTEXT_LINK = /!?\[\[([^\]\n]+)\]\]|\[([^\]\n]*)\]\(([^)\s]+)\)/g;
const BLOCK_ID_TAIL = /(?:^|[ \t])\^[A-Za-z0-9-]+[ \t]*$/;

/**
 * A context line as the preview would read it: links show their label
 * (alias, else "Nota › Titolo") instead of their syntax, and the block id
 * that ends the line is hidden.
 */
function ContextText({ text }: { text: string }) {
  const pageLabel = useDict().pdf.pageAria;
  const clean = text.replace(BLOCK_ID_TAIL, '');
  const parts: (string | JSX.Element)[] = [];
  let last = 0;
  for (const match of clean.matchAll(CONTEXT_LINK)) {
    const at = match.index ?? 0;
    let label: string | null = null;
    if (match[1] !== undefined) {
      const link = parseWikiInner(match[1]);
      label = writtenLinkLabel(link, pageLabel);
    } else if (noteHrefTarget(match[3]!)) {
      label = match[2]!;
    }
    if (label === null) continue;
    parts.push(
      clean.slice(last, at),
      <span key={at} className="links-panel__ref">
        {label}
      </span>,
    );
    last = at + match[0].length;
  }
  parts.push(clean.slice(last));
  return <>{parts}</>;
}
