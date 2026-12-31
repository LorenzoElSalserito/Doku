import type { WrittenLink } from './linkSyntax.js';

/** Where a link goes, as far as the renderer knows (`pending` until the index answers). */
export type LinkStatus = 'resolved' | 'missing' | 'ambiguous' | 'pending';

/** What the preview needs to draw and follow note links (PLAN K2.3). */
export interface PreviewLinks {
  statusOf: (link: Pick<WrittenLink, 'kind' | 'target'>) => LinkStatus;
  /** Click or Enter on a link. `newPane` for Shift+click. */
  activate: (link: WrittenLink, options: { newPane: boolean }) => void;
  /** Pointer or focus on a link (null when it leaves), for the preview popover. */
  hover: (link: WrittenLink | null, anchor: HTMLElement | null) => void;
  /** `pdfPage` ("Page {{page}}") names the page of a link to a PDF. */
  labels: { missing: string; pdfPage?: string };
  /**
   * Where the picture of `![[map.png]]` is, as a URL: undefined while the index looks,
   * null when the vault has no such picture. Absent outside a vault.
   */
  picture?: (link: Pick<WrittenLink, 'kind' | 'target'>) => string | null | undefined;
  /** How often other notes point to a block of this one, and where; absent for embedded notes. */
  blockReferences?: BlockReferences;
}

export interface BlockReferences {
  count: (id: string) => number;
  show: (id: string) => void;
  /** Name of the button that shows them. */
  label: (count: number) => string;
}
