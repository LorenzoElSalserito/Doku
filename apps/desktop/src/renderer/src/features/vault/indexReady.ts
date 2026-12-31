import { createContext, useContext } from 'react';
import { useDict } from '../../i18n/I18nProvider.js';

/**
 * Whether the index holds the whole vault. While it is being built, a note it does not know may well exist:
 * nothing may be called missing, and creating it is not offered.
 */
export const IndexReady = createContext(true);

/** What a list with nothing in it says: `text`, or that the vault is still being indexed. */
export function useEmptyText(): (text: string) => string {
  const ready = useContext(IndexReady);
  const { indexing } = useDict().palette;
  return (text) => (ready ? text : indexing);
}
