import { z } from 'zod';
import { ScriptConsentSchema } from './scriptConsent.js';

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
  /**
   * Vault folders whose automatic Git commit (`git.autoCommitMinutes` in their config) this
   * computer allows (PRD V2.16): a vault's own config never runs Git by itself.
   */
  autoCommit: z.array(z.string().min(1).max(MAX_PATH_LENGTH)).max(64).default([]),
  /**
   * The vault scripts this computer lets run (PRD V2.17), each bound to its vault and to the exact
   * text it was allowed with: a script that changes waits for a new yes.
   */
  scripts: z.array(ScriptConsentSchema).max(512).default([]),
});
export type VaultSettings = z.infer<typeof VaultSettingsSchema>;

export const DEFAULT_VAULT_SETTINGS: VaultSettings = {
  recent: [],
  lastOpenedPath: null,
  reopenLastOnStartup: true,
  autoCommit: [],
  scripts: [],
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

export const VaultEntryKindSchema = z.enum(['markdown', 'canvas', 'directory']);

/** Characters of a note created with its text (as large as any note Doku keeps a version of). */
export const MAX_NEW_NOTE_LENGTH = 20_000_000;

export const VaultCreateEntryRequestSchema = z.object({
  /** Folder (vault-relative, `''` for the root) where the entry is created. */
  parent: VaultRelativePathSchema,
  name: z.string().trim().min(1).max(255),
  kind: VaultEntryKindSchema,
  /**
   * Text of a new note (a saved view, an old version of a note); ignored for folders. Without it the
   * folder's template, if any, fills the note. Up to the size of a note the editor opens.
   */
  content: z.string().max(MAX_NEW_NOTE_LENGTH).optional(),
  /** Language of the month and weekday names a template writes. */
  locale: z.string().max(35).optional(),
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

/** The tag page of `tag` (normalized, no `#`), children included. */
export const TagPageRequestSchema = z.object({
  tag: z.string().trim().min(1).max(255),
});
export type TagPageRequest = z.input<typeof TagPageRequestSchema>;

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

/** The daily note of a date (PRD V2.7): ISO `YYYY-MM-DD`, local day of the user. */
export const JournalOpenRequestSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Language of the month and weekday names the journal template writes. */
  locale: z.string().max(35).optional(),
});
export type JournalOpenRequest = z.infer<typeof JournalOpenRequestSchema>;

/** Done or open again for the task on `line` (PRD V2.8.3); refused when the line is no longer `text`. */
export const TaskSetRequestSchema = z.object({
  path: VaultRelativePathSchema,
  line: z.number().int().min(0),
  text: z.string().max(20_000),
  done: z.boolean(),
});
export type TaskSetRequest = z.infer<typeof TaskSetRequestSchema>;

/** A query to run on the index (PRD V2.10): the text inside `{{query …}}` or a `doku-query` block. */
export const QueryRequestSchema = z.object({
  syntax: z.enum(['simple', 'doku']),
  // Above the parser's own limit, so a long query gets its inline `too-long` error.
  text: z.string().max(20_000),
  /** First day of the week in the reader's language (0 = Sunday), for `start-of-week`. */
  weekStart: z.number().int().min(0).max(6),
});
export type QueryRequest = z.infer<typeof QueryRequestSchema>;

const PropertyScalarSchema = z.union([z.string().max(10_000), z.number().finite(), z.boolean(), z.null()]);

/** One front matter property of a note written from a query view (PRD V2.10.3). */
export const PropertySetRequestSchema = z.object({
  path: VaultRelativePathSchema,
  key: z.string().trim().min(1).max(200),
  value: z.union([PropertyScalarSchema, z.array(PropertyScalarSchema).max(500)]),
  type: z.enum(['text', 'number', 'boolean', 'date', 'datetime', 'list', 'link', 'linkList']),
});
export type PropertySetRequest = z.infer<typeof PropertySetRequestSchema>;

/** Moves the `SCHEDULED`/`DEADLINE` date of the task on `line` (null removes it); refused when the line is no longer `text`. */
export const PlanningSetRequestSchema = z.object({
  path: VaultRelativePathSchema,
  line: z.number().int().min(0),
  text: z.string().max(20_000),
  kind: z.enum(['SCHEDULED', 'DEADLINE']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});
export type PlanningSetRequest = z.infer<typeof PlanningSetRequestSchema>;

/** Rename or move of a note with link rewriting (PLAN K2.5). */
export const NoteRenameRequestSchema = z.object({
  from: VaultRelativePathSchema,
  to: VaultRelativePathSchema,
});
export type NoteRenameRequest = z.infer<typeof NoteRenameRequestSchema>;

/**
 * Replace in the vault (PRD V2.9, PLAN K3.4): the words and phrases of
 * `query` become `replacement` in the notes the query finds, or only in
 * `paths` when given (the notes the user kept in the preview).
 */
export const VaultReplaceRequestSchema = z.object({
  query: z.string().min(1).max(500),
  replacement: z.string().max(1000),
  paths: z.array(VaultRelativePathSchema).max(1000).optional(),
});
export type VaultReplaceRequest = z.infer<typeof VaultReplaceRequestSchema>;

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
