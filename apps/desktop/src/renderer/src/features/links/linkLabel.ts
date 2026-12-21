import { isPdfPath, parsePdfFragment } from '@doku/domain';

/**
 * How a `[[link]]` without its own text reads: the alias, else "Note › Heading". A link to a
 * page of a PDF (`[[Paper.pdf#page=3&hl=…]]`) reads "Paper.pdf › Page 3" when `pageLabel`
 * ("Page {{page}}") is given, instead of its fragment.
 */
export function writtenLinkLabel(link: { target: string; heading?: string | null; alias?: string | null }, pageLabel?: string): string {
  if (link.alias) return link.alias;
  if (pageLabel && link.heading && isPdfPath(link.target)) {
    const { page } = parsePdfFragment(link.heading);
    if (page !== null) return `${link.target.split('/').pop()} › ${pageLabel.replace('{{page}}', String(page))}`;
  }
  return [link.target, link.heading].filter(Boolean).join(' › ');
}
