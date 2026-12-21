import type { QueryRowItem, QueryShape } from '@doku/application';
import type { QueryActions } from '../useQueryActions.js';

/** What every query view draws from. */
export interface QueryViewProps {
  rows: QueryRowItem[];
  shape: QueryShape;
  actions: QueryActions;
  /** Vault folder on disk (images of the gallery). */
  root: string;
}
