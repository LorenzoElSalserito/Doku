import { z } from 'zod';
import { AbsolutePathSchema } from './import.js';
import { VaultRelativePathSchema } from './vault.js';
import { LanguageSchema, PdfExportVisualAssetSchema } from './settings.js';

/**
 * Export of the open vault (PRD V2.18): Markdown with one style of links, or a
 * static website. The vault is the one the main process has open; the window
 * only chooses the folder (from the system dialog) and sends the printable
 * notes of the website.
 */

export const MARKDOWN_LINK_STYLES = ['wiki', 'relative'] as const;

export const MarkdownExportRequestSchema = z.object({
  destination: AbsolutePathSchema,
  linkStyle: z.enum(MARKDOWN_LINK_STYLES),
});
export type MarkdownExportRequest = z.infer<typeof MarkdownExportRequestSchema>;

/** Most notes a website holds, and characters of one page. */
export const MAX_SITE_PAGES = 20_000;
export const MAX_SITE_PAGE_LENGTH = 20_000_000;

export const SitePageSourceSchema = z.object({
  path: VaultRelativePathSchema,
  title: z.string().min(1).max(500),
  aliases: z.array(z.string().max(500)).max(100).default([]),
  tags: z.array(z.string().max(255)).max(500).default([]),
  content: z.string().max(MAX_SITE_PAGE_LENGTH),
  /** Diagrams, charts and canvases as the app drew them, by fence index. */
  visualAssets: z.array(PdfExportVisualAssetSchema).max(500).optional(),
});
export type SitePageSourceInput = z.input<typeof SitePageSourceSchema>;

export const SiteExportRequestSchema = z.object({
  destination: AbsolutePathSchema,
  title: z.string().trim().min(1).max(200),
  language: LanguageSchema,
  /** The app's theme tokens (light and dark), so the site wears the same colours. */
  theme: z.string().max(500_000),
  labels: z.object({
    search: z.string().min(1).max(100),
    searchPlaceholder: z.string().min(1).max(100),
    noResults: z.string().min(1).max(200),
    backlinks: z.string().min(1).max(100),
    allNotes: z.string().min(1).max(100),
    theme: z.string().min(1).max(100),
    vaultRoot: z.string().min(1).max(100),
    skipToContent: z.string().min(1).max(100),
  }),
  pages: z.array(SitePageSourceSchema).max(MAX_SITE_PAGES),
});
export type SiteExportRequest = z.infer<typeof SiteExportRequestSchema>;
export type SiteExportRequestInput = z.input<typeof SiteExportRequestSchema>;

export const VAULT_EXPORT_ERRORS = ['no-vault', 'destination-not-empty', 'destination-in-vault', 'write-failed', 'busy', 'runtime-missing'] as const;
export type VaultExportError = (typeof VAULT_EXPORT_ERRORS)[number];

export type VaultExportResult =
  | { ok: true; destination: string; pages: number; files: number }
  | { ok: false; error: VaultExportError };

export interface VaultExportProgress {
  done: number;
  total: number;
}
