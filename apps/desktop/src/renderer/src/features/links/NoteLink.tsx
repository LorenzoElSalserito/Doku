import type { ReactNode } from 'react';
import type { WrittenLink } from './linkSyntax.js';
import type { BlockReferences, PreviewLinks } from './previewLinks.js';

/** After a block other notes point to: how many times, and a way to see where. */
export function BlockReferencesButton({ id, references }: { id: string; references: BlockReferences }) {
  const count = references.count(id);
  if (count === 0) return null;
  const label = references.label(count);
  return (
    <button type="button" className="markdown-preview__block-refs" title={label} aria-label={label} onClick={() => references.show(id)}>
      {count}
    </button>
  );
}

/** A link to a note: resolved, missing (dashed, muted) or ambiguous. */
export function NoteLink({
  link,
  links,
  children,
  className,
}: {
  link: WrittenLink;
  links: PreviewLinks;
  children: ReactNode;
  className?: string;
}) {
  const status = links.statusOf(link);
  return (
    <a
      href="#"
      className={`markdown-preview__link markdown-preview__note-link markdown-preview__note-link--${status}${className ? ` ${className}` : ''}`}
      data-doku-link={link.kind}
      data-link-status={status}
      title={status === 'missing' ? links.labels.missing : undefined}
      onClick={(event) => {
        event.preventDefault();
        links.hover(null, null);
        links.activate(link, { newPane: event.shiftKey });
      }}
      onMouseEnter={(event) => links.hover(link, event.currentTarget)}
      onMouseLeave={() => links.hover(null, null)}
      onFocus={(event) => links.hover(link, event.currentTarget)}
      onBlur={() => links.hover(null, null)}
    >
      {children}
    </a>
  );
}
