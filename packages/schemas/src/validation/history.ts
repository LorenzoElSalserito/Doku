import { z } from 'zod';
import { VaultRelativePathSchema } from './vault.js';

/**
 * Note history and trash (PRD V2.16): which version of a note to read or restore (a version kept
 * in `.doku/history` or a Git commit), and which trash entry to restore or delete.
 */

export const HistoryVersionRefSchema = z.discriminatedUnion('source', [
  z.object({ source: z.literal('snapshot'), id: z.string().regex(/^\d{8}T\d{9}Z-[0-9a-f]{12}$/) }),
  z.object({ source: z.literal('git'), id: z.string().regex(/^[0-9a-f]{40,64}$/) }),
]);
export type HistoryVersionRef = z.infer<typeof HistoryVersionRefSchema>;

export const HistoryVersionRequestSchema = z.object({ path: VaultRelativePathSchema, ref: HistoryVersionRefSchema });
export type HistoryVersionRequest = z.infer<typeof HistoryVersionRequestSchema>;

/**
 * The history on or off, and whether this computer allows the automatic Git commit of the vault
 * at `root` (the yes holds only if that vault is the one open when the request arrives).
 */
export const HistoryEnableSchema = z.object({
  enabled: z.boolean(),
  autoCommit: z.boolean().default(false),
  root: z.string().min(1).max(4096).nullable().default(null),
});
export type HistoryEnableRequest = z.input<typeof HistoryEnableSchema>;

export const TrashIdSchema = z.string().regex(/^[0-9]{13}-[0-9a-f]{8}$/);
export const TrashPurgeRequestSchema = TrashIdSchema.nullable();

export interface HistoryListResponse {
  /** Versions kept by Doku, newest first. */
  versions: { id: string; time: number; size: number }[];
  /** Commits that touched the note, newest first (empty without Git). */
  commits: { hash: string; author: string; time: number; subject: string }[];
  /** Whether the vault is in a Git repository and the system has Git. */
  git: boolean;
  /** Minutes between automatic commits the vault config asks for (`git.autoCommitMinutes`); 0 when none or without Git. */
  autoCommitMinutes: number;
  /**
   * Doku makes no automatic commit in this repository: its config names filter commands (they would
   * run on every file added), or its Git data is not plainly its own (elsewhere, shared, behind links).
   */
  autoCommitBlocked: boolean;
}

export interface TrashEntryData {
  id: string;
  path: string;
  kind: 'file' | 'folder';
  deletedAt: number;
}
