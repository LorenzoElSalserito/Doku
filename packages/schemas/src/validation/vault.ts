import { z } from 'zod';

/**
 * Vault and index payloads (PRD V2.3, V2.4, V2.23; PLAN K1.3). Every request
 * that reaches the main process from the renderer is parsed with one of these
 * schemas first; paths inside a vault are always vault-relative with `/`.
 */

const MAX_PATH_LENGTH = 4096;

/** A folder opened as a vault, as remembered in settings. */
export const VaultInfoSchema = z.object({
  rootPath: z.string().min(1).max(MAX_PATH_LENGTH),
  name: z.string().min(1).max(255),
  lastOpenedAt: z.string().min(1),
});
export type VaultInfo = z.infer<typeof VaultInfoSchema>;

export const MAX_RECENT_VAULTS = 8;

/** App-level vault preferences (not the vault's own `.doku/config.json`). */
export const VaultSettingsSchema = z.object({
  recent: z.array(VaultInfoSchema).max(MAX_RECENT_VAULTS).default([]),
  /** Root of the vault open when the app last closed, or null. */
  lastOpenedPath: z.string().min(1).max(MAX_PATH_LENGTH).nullable().default(null),
  /** Reopen `lastOpenedPath` at startup (PLAN K1.4). */
  reopenLastOnStartup: z.boolean().default(true),
});
export type VaultSettings = z.infer<typeof VaultSettingsSchema>;

export const DEFAULT_VAULT_SETTINGS: VaultSettings = {
  recent: [],
  lastOpenedPath: null,
  reopenLastOnStartup: true,
};

/** Absolute host path of a folder to open as vault. */
export const VaultOpenRequestSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_PATH_LENGTH)
  .refine((value) => !value.includes('\0'), 'Path contains a NUL byte');

/** A path inside the open vault, relative to its root. */
export const VaultRelativePathSchema = z
  .string()
  .max(MAX_PATH_LENGTH)
  .refine((value) => !value.includes('\0'), 'Path contains a NUL byte');

export const VaultEntryKindSchema = z.enum(['markdown', 'directory']);

export const VaultCreateEntryRequestSchema = z.object({
  /** Folder (vault-relative, `''` for the root) where the entry is created. */
  parent: VaultRelativePathSchema,
  name: z.string().trim().min(1).max(255),
  kind: VaultEntryKindSchema,
});
export type VaultCreateEntryRequest = z.infer<typeof VaultCreateEntryRequestSchema>;

export const NoteListFilterSchema = z
  .object({
    /** Only notes under this vault-relative folder. */
    folder: VaultRelativePathSchema.optional(),
    /** Only notes carrying this tag (normalized, no `#`). */
    tag: z.string().min(1).max(255).optional(),
    limit: z.number().int().min(1).max(10_000).default(500),
    offset: z.number().int().min(0).default(0),
  })
  .default({});
export type NoteListFilter = z.input<typeof NoteListFilterSchema>;

export const IndexSearchRequestSchema = z.object({
  query: z.string().max(500),
  limit: z.number().int().min(1).max(200).default(50),
});
export type IndexSearchRequest = z.input<typeof IndexSearchRequestSchema>;

/** Links written in one note, to resolve against the vault (PLAN K2.2, K2.3). */
export const LinkResolveRequestSchema = z.object({
  from: VaultRelativePathSchema,
  links: z
    .array(
      z.object({
        kind: z.enum(['wiki', 'markdown', 'blockRef', 'embed']),
        target: z.string().max(MAX_PATH_LENGTH),
      }),
    )
    .max(2000),
});
export type LinkResolveRequest = z.infer<typeof LinkResolveRequestSchema>;

/** Turns one unlinked mention into a wikilink (PLAN K2.4). */
export const LinkMentionRequestSchema = z.object({
  source: VaultRelativePathSchema,
  target: VaultRelativePathSchema,
  line: z.number().int().min(0),
  start: z.number().int().min(0),
  end: z.number().int().min(0),
  /** The mention as listed: the write is refused when the file no longer has it there. */
  text: z.string().min(1).max(1000),
});
export type LinkMentionRequest = z.infer<typeof LinkMentionRequestSchema>;

/** Rename or move of a note with link rewriting (PLAN K2.5). */
export const NoteRenameRequestSchema = z.object({
  from: VaultRelativePathSchema,
  to: VaultRelativePathSchema,
});
export type NoteRenameRequest = z.infer<typeof NoteRenameRequestSchema>;

/** Opening text of a note, section or block for the link popover (PLAN K2.3). */
export const NoteExcerptRequestSchema = z.object({
  path: VaultRelativePathSchema,
  heading: z.string().max(500).nullable().optional(),
  blockId: z.string().max(200).nullable().optional(),
});
export type NoteExcerptRequest = z.infer<typeof NoteExcerptRequestSchema>;

/** Blocks with an id matching `query`, for `((` completion (PLAN K2.2). */
export const BlockSearchRequestSchema = z.object({
  query: z.string().max(200),
  limit: z.number().int().min(1).max(100).default(30),
});
export type BlockSearchRequest = z.input<typeof BlockSearchRequestSchema>;
