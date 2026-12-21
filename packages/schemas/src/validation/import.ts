import { z } from 'zod';

/**
 * Import of notes from other apps (PRD V2.19): what the window asks for and what it is told.
 * Paths come from the system's file dialogs; the main process checks them again.
 */

export const IMPORT_KINDS = ['obsidian', 'logseq', 'notion'] as const;
export const ImportKindSchema = z.enum(IMPORT_KINDS);
export type ImportKindId = z.infer<typeof ImportKindSchema>;

export const AbsolutePathSchema = z
  .string()
  .min(1)
  .max(4096)
  .refine((path) => !path.includes('\0') && (path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path) || path.startsWith('\\\\')), 'absolute path');

export const ImportPickSourceRequestSchema = z.object({
  kind: ImportKindSchema,
  /** Name of the ZIP filter in the dialog, in the person's language. */
  archiveLabel: z.string().min(1).max(100),
});
export type ImportPickSourceRequest = z.infer<typeof ImportPickSourceRequestSchema>;

export const ImportRequestSchema = z.object({
  kind: ImportKindSchema,
  source: AbsolutePathSchema,
  /** Words of the notes the import writes itself. */
  labels: z.object({ bookmarks: z.string().trim().min(1).max(100) }),
});
export type ImportRequest = z.infer<typeof ImportRequestSchema>;

export const ImportRunRequestSchema = ImportRequestSchema.extend({ destination: AbsolutePathSchema });
export type ImportRunRequest = z.infer<typeof ImportRunRequestSchema>;

export const IMPORT_ISSUE_CODES = [
  'renamed',
  'org-not-supported',
  'whiteboard-not-supported',
  'advanced-query-kept',
  'inline-field-kept',
  'app-file-skipped',
  'link-not-found',
  'row-without-page',
  'unreadable',
  'link-skipped',
  'too-large',
] as const;
export type ImportIssueCodeId = (typeof IMPORT_ISSUE_CODES)[number];

export const ImportIssueSchema = z.object({ code: z.enum(IMPORT_ISSUE_CODES), path: z.string(), detail: z.string().optional() });
export type ImportIssueInfo = z.infer<typeof ImportIssueSchema>;

export const ImportReportSchema = z.object({
  kind: ImportKindSchema,
  notes: z.number().int().nonnegative(),
  attachments: z.number().int().nonnegative(),
  journals: z.number().int().nonnegative(),
  databases: z.number().int().nonnegative(),
  warnings: z.array(ImportIssueSchema),
  skipped: z.array(ImportIssueSchema),
  counts: z.record(z.string(), z.number().int().nonnegative()),
});
export type ImportReportInfo = z.infer<typeof ImportReportSchema>;

export const IMPORT_ERRORS = [
  'source-not-found',
  'not-a-zip',
  'too-large',
  'corrupt',
  'destination-not-empty',
  'destination-in-source',
  'write-failed',
  'busy',
] as const;
export type ImportErrorId = (typeof IMPORT_ERRORS)[number];

export type ImportResult = { ok: true; report: ImportReportInfo } | { ok: false; error: ImportErrorId };

export interface ImportProgressInfo {
  done: number;
  total: number;
}
