import { z } from 'zod';
import { DEFAULT_VAULT_SETTINGS, VaultSettingsSchema } from './vault.js';
import { DEFAULT_DOKU_TYPOGRAPHY, DokuTypographySchema } from './fonts.js';
import { AssistantSettingsSchema, DEFAULT_ASSISTANT_SETTINGS } from './assistants.js';

export const LanguageSchema = z.enum(['it', 'en', 'es', 'de', 'fr', 'pt']);
export type Language = z.infer<typeof LanguageSchema>;

export const ThemeBaseSchema = z.enum(['light', 'dark']);
export type ThemeBase = z.infer<typeof ThemeBaseSchema>;

export const ThemePreferenceSchema = z.enum(['light', 'dark', 'system', 'custom']);
export type ThemePreference = z.infer<typeof ThemePreferenceSchema>;

export const AppZoomSchema = z.union([
  z.literal(75),
  z.literal(100),
  z.literal(125),
  z.literal(150),
]);
export type AppZoom = z.infer<typeof AppZoomSchema>;

const HexColorSchema = z
  .string()
  .regex(/^#(?:[0-9a-fA-F]{6})$/, 'Expected a 6-digit hex color like #00A3EE');

export const CustomThemeSchema = z.object({
  mode: ThemeBaseSchema,
  base: HexColorSchema,
  surface: HexColorSchema,
  elevated: HexColorSchema,
  accent: HexColorSchema,
  accentSoft: HexColorSchema,
  textPrimary: HexColorSchema,
  textSecondary: HexColorSchema,
  border: HexColorSchema,
  focusRing: HexColorSchema,
});
export type CustomTheme = z.infer<typeof CustomThemeSchema>;

export const DEFAULT_CUSTOM_THEME: CustomTheme = {
  mode: 'light',
  base: '#F6F3EE',
  surface: '#FDFBF7',
  elevated: '#FFFFFF',
  accent: '#00A3EE',
  accentSoft: '#EEF8FF',
  textPrimary: '#1A1816',
  textSecondary: '#6B6560',
  border: '#E5E0D8',
  focusRing: '#66CBF5',
};

const NullableHexColorSchema = HexColorSchema.nullable();

export const ContentColorsSchema = z.object({
  link: NullableHexColorSchema.default(null),
  heading: NullableHexColorSchema.default(null),
  code: NullableHexColorSchema.default(null),
  quote: NullableHexColorSchema.default(null),
  /** Added later: absent means "not picked", like null. */
  tableHeader: NullableHexColorSchema.optional(),
  tableText: NullableHexColorSchema.optional(),
  math: NullableHexColorSchema.optional(),
});
export type ContentColors = z.infer<typeof ContentColorsSchema>;

export const DEFAULT_CONTENT_COLORS: ContentColors = {
  link: null,
  heading: null,
  code: null,
  quote: null,
};

export const DocumentKindSchema = z.enum(['file', 'draft']);
export type DocumentKind = z.infer<typeof DocumentKindSchema>;

export const DocumentSummarySchema = z.object({
  id: z.string().min(1),
  kind: DocumentKindSchema,
  title: z.string().min(1),
  path: z.string().min(1).optional(),
  snippet: z.string(),
  lastOpenedAt: z.string().min(1),
});
export type DocumentSummary = z.infer<typeof DocumentSummarySchema>;

export const DocumentSessionSchema = DocumentSummarySchema.extend({
  content: z.string(),
  lastSavedAt: z.string().nullable(),
  /** The text of the file when it was last read or written: an edit made elsewhere shows against it. */
  savedContent: z.string().optional(),
});
export type DocumentSession = z.infer<typeof DocumentSessionSchema>;

export const DocumentSaveModeSchema = z.enum(['save', 'saveAs', 'autosave']);
export type DocumentSaveMode = z.infer<typeof DocumentSaveModeSchema>;

export const DocumentSaveRequestSchema = z.object({
  id: z.string().min(1),
  kind: DocumentKindSchema,
  title: z.string().min(1),
  path: z.string().min(1).optional(),
  content: z.string(),
  mode: DocumentSaveModeSchema,
  /** What the file said when `content` was started from it (`savedContent`). */
  base: z.string().optional(),
});
export type DocumentSaveRequest = z.infer<typeof DocumentSaveRequestSchema>;

export const DocumentAssetImportStrategySchema = z.enum(['relative-path', 'project-assets']);
export type DocumentAssetImportStrategy = z.infer<typeof DocumentAssetImportStrategySchema>;

export const DocumentAssetImportRequestSchema = z.object({
  documentPath: z.string().min(1),
  sourcePath: z.string().min(1),
  strategy: DocumentAssetImportStrategySchema,
});
export type DocumentAssetImportRequest = z.infer<typeof DocumentAssetImportRequestSchema>;

export const DocumentAssetImportResultSchema = z.object({
  fileName: z.string().min(1),
  assetPath: z.string().min(1),
  relativePath: z.string().min(1),
});
export type DocumentAssetImportResult = z.infer<typeof DocumentAssetImportResultSchema>;

export const WorkspaceNodeKindSchema = z.enum(['directory', 'markdown', 'asset', 'other']);
export type WorkspaceNodeKind = z.infer<typeof WorkspaceNodeKindSchema>;

export type WorkspaceNode = {
  name: string;
  path: string;
  kind: WorkspaceNodeKind;
  children?: WorkspaceNode[];
};

export const WorkspaceNodeSchema: z.ZodType<WorkspaceNode> = z.lazy(() =>
  z.object({
    name: z.string().min(1),
    path: z.string().min(1),
    kind: WorkspaceNodeKindSchema,
    children: z.array(WorkspaceNodeSchema).optional(),
  }),
);

export const WorkspaceListingRequestSchema = z.object({
  documentPath: z.string().min(1),
});
export type WorkspaceListingRequest = z.infer<typeof WorkspaceListingRequestSchema>;

export const WorkspaceWatchRequestSchema = z.object({
  watchId: z.string().min(1),
  documentPath: z.string().min(1),
});
export type WorkspaceWatchRequest = z.infer<typeof WorkspaceWatchRequestSchema>;

export const WorkspaceCreateEntryKindSchema = z.enum(['markdown', 'directory']);
export type WorkspaceCreateEntryKind = z.infer<typeof WorkspaceCreateEntryKindSchema>;

export const WorkspaceCreateEntryRequestSchema = z.object({
  documentPath: z.string().min(1),
  name: z.string().min(1),
  kind: WorkspaceCreateEntryKindSchema,
});
export type WorkspaceCreateEntryRequest = z.infer<typeof WorkspaceCreateEntryRequestSchema>;

export const WorkspaceCreateEntryResultSchema = z.object({
  path: z.string().min(1),
  kind: WorkspaceCreateEntryKindSchema,
});
export type WorkspaceCreateEntryResult = z.infer<typeof WorkspaceCreateEntryResultSchema>;

export const LauncherStateSchema = z.object({
  recentDocuments: z.array(DocumentSummarySchema).max(8),
  quickResumeId: z.string().nullable(),
});
export type LauncherState = z.infer<typeof LauncherStateSchema>;

export const DocumentOperationResultSchema = z.object({
  document: DocumentSessionSchema,
  launcher: LauncherStateSchema,
  /**
   * Set when something else wrote the file since `base`: its edits were `merged` in the text, or
   * they touched the same lines and `content` won, with the other text `kept` in the history of
   * the note or `replaced` (a file outside the vault has none).
   */
  outsideEdit: z.enum(['merged', 'kept', 'replaced']).optional(),
});
export type DocumentOperationResult = z.infer<typeof DocumentOperationResultSchema>;

/**
 * A visual block (Mermaid, Markmap, chart, canvas) rendered by the app, captured so
 * the PDF shows the same picture as the preview. `index` is the position of
 * the block among the document's visual code fences, in source order.
 */
export const PdfExportVisualAssetSchema = z.object({
  index: z.number().int().nonnegative(),
  kind: z.enum(['mermaid', 'markmap', 'chart', 'canvas']),
  /** Standalone SVG markup. */
  svg: z.string().min(1).optional(),
  /** Base64 PNG (no data-URL prefix), rasterised at 2× for print. */
  png: z.string().min(1).optional(),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
});
export type PdfExportVisualAsset = z.infer<typeof PdfExportVisualAssetSchema>;

/**
 * Content colours of the light page, already made readable by the app
 * (`contentPalette`): the web/print PDF wears them like the preview does.
 */
export const PdfContentPaletteSchema = z
  .object({
    link: HexColorSchema,
    heading: HexColorSchema,
    math: HexColorSchema,
    tableText: HexColorSchema,
    tableHead: HexColorSchema,
    tableHeadInk: HexColorSchema,
    code: HexColorSchema,
    codeInk: HexColorSchema,
    quote: HexColorSchema,
    quoteInk: HexColorSchema,
  })
  .partial();
export type PdfContentPalette = z.infer<typeof PdfContentPaletteSchema>;

export const PdfExportRequestSchema = z.object({
  engine: z.enum(['lualatex', 'weasy']),
  title: z.string().min(1).optional(),
  content: z.string(),
  sourcePath: z.string().min(1).optional(),
  typography: DokuTypographySchema.optional(),
  visualAssets: z.array(PdfExportVisualAssetSchema).optional(),
  /** Language of the document: hyphenation and quotes in the typographic PDF. */
  language: LanguageSchema.optional(),
  /**
   * The preview draws note links (a note of the open vault, `links` flag on):
   * `[[...]]`, links to `.md` files and trailing `^id` are printed the same way.
   */
  noteLinks: z.boolean().optional(),
  /** Colours picked for the content (web/print profile only: the book prints in ink). */
  palette: PdfContentPaletteSchema.optional(),
  /**
   * Several notes printed as one book (PRD V2.18): a title page, chapters that
   * open on a new page, links between chapters that jump inside the PDF.
   */
  book: z
    .object({
      subtitle: z.string().max(300).optional(),
      author: z.string().max(300).optional(),
      /** Heading of the table of contents; absent leaves it out. */
      contents: z.string().min(1).max(120).optional(),
    })
    .optional(),
});
export type PdfExportRequest = z.infer<typeof PdfExportRequestSchema>;

export const PdfExportResultSchema = z.object({
  outputPath: z.string().min(1),
  fileSizeBytes: z.number().int().nonnegative(),
  engine: z.enum(['lualatex', 'weasy']),
  exportedAt: z.string().min(1),
});
export type PdfExportResult = z.infer<typeof PdfExportResultSchema>;

/** An image saved through a save dialog (the graph view: PRD V2.13). */
export const ImageExportRequestSchema = z.object({
  format: z.enum(['png', 'svg']),
  /** Suggested file name, without extension. */
  name: z.string().min(1).max(200),
  /** SVG markup, or base64 PNG without the data-URL prefix (at most 64 MB). */
  data: z.string().min(1).max(64 * 1024 * 1024),
});
export type ImageExportRequest = z.infer<typeof ImageExportRequestSchema>;

/** Where the image went; null when the dialog was cancelled. */
export interface ImageExportResult {
  outputPath: string | null;
}

export const WorkspaceLayoutSchema = z.object({
  leftPanelWidth: z.number().min(220).max(420),
  rightPanelWidth: z.number().min(260).max(520),
  leftPanelCollapsed: z.boolean(),
  rightPanelCollapsed: z.boolean(),
});
export type WorkspaceLayout = z.infer<typeof WorkspaceLayoutSchema>;

export const WorkspaceViewModeSchema = z.enum(['write', 'preview', 'split']);
export type WorkspaceViewMode = z.infer<typeof WorkspaceViewModeSchema>;

export const DEFAULT_WORKSPACE_LAYOUT: WorkspaceLayout = {
  leftPanelWidth: 280,
  rightPanelWidth: 340,
  leftPanelCollapsed: true,
  rightPanelCollapsed: true,
};

export const DefaultAppPromptSchema = z.object({
  dismissed: z.boolean(),
  shown: z.boolean(),
});
export type DefaultAppPrompt = z.infer<typeof DefaultAppPromptSchema>;

/**
 * v2 "Doku Knowledge" capabilities, one per sprint (PLAN Part 2). Every flag is
 * off by default: with all flags off the app behaves exactly like 0.2.0. A
 * flag is switched on by default only once its sprint is closed.
 */
export const FEATURE_FLAG_IDS = [
  'vault',
  'links',
  'search',
  'properties',
  'outline',
  'journal',
  'queries',
  'templates',
  'graph',
  'cards',
  'canvas',
  'pdf',
  'history',
  'scripts',
  'import',
] as const;
export const FeatureFlagIdSchema = z.enum(FEATURE_FLAG_IDS);
export type FeatureFlagId = z.infer<typeof FeatureFlagIdSchema>;

export const FeatureFlagsSchema = z.object(
  Object.fromEntries(FEATURE_FLAG_IDS.map((id) => [id, z.boolean().default(false)])) as Record<
    FeatureFlagId,
    z.ZodDefault<z.ZodBoolean>
  >,
);
export type FeatureFlags = z.infer<typeof FeatureFlagsSchema>;

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = Object.fromEntries(
  FEATURE_FLAG_IDS.map((id) => [id, false]),
) as FeatureFlags;

/**
 * Monthly support appeal: the last calendar month (`YYYY-MM`, local time) in
 * which it was shown. It has no on/off switch by design; an unreadable value
 * reads as "never shown" instead of invalidating the settings.
 */
export const SupportPromptStateSchema = z.object({
  lastShownMonth: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .nullable()
    .catch(null),
});
export type SupportPromptState = z.infer<typeof SupportPromptStateSchema>;

/** A text the user inserts often (PRD V2.11): a name in the palette, an optional shortcut, a body with template variables. */
export const SnippetSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  /** Canonical shortcut ("Mod+Alt+1"), or null. */
  shortcut: z.string().min(1).max(64).nullable(),
  body: z.string().max(20_000),
});
export type Snippet = z.infer<typeof SnippetSchema>;

export const SettingsSchema = z.object({
  language: LanguageSchema,
  theme: ThemePreferenceSchema,
  appZoom: AppZoomSchema,
  customTheme: CustomThemeSchema,
  contentColors: ContentColorsSchema.default(DEFAULT_CONTENT_COLORS),
  typography: DokuTypographySchema,
  writingFontFamily: z.string().min(1).nullable(),
  workspaceQuickActionsVisible: z.boolean(),
  defaultMarkdownAppPrompt: DefaultAppPromptSchema,
  firstRunCompleted: z.boolean(),
  launcher: LauncherStateSchema,
  workspace: WorkspaceLayoutSchema,
  workspaceViewMode: WorkspaceViewModeSchema,
  sessionTabs: z.array(DocumentSummarySchema).max(40).default([]),
  activeSessionTabId: z.string().nullable().default(null),
  features: FeatureFlagsSchema.default(DEFAULT_FEATURE_FLAGS),
  /**
   * Released flags whose "on by default" switch has already been applied to
   * these settings (PLAN P2.1). A flag is turned on once, when its sprint
   * ships; after that the user's choice in Preferences is never overridden.
   */
  featureReleasesApplied: z.array(FeatureFlagIdSchema).default([]),
  vault: VaultSettingsSchema.default(DEFAULT_VAULT_SETTINGS),
  supportPrompt: SupportPromptStateSchema.default({ lastShownMonth: null }),
  snippets: z.array(SnippetSchema).max(200).default([]),
  assistants: AssistantSettingsSchema.default(DEFAULT_ASSISTANT_SETTINGS),
});
export type Settings = z.infer<typeof SettingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  theme: 'system',
  appZoom: 100,
  customTheme: DEFAULT_CUSTOM_THEME,
  contentColors: DEFAULT_CONTENT_COLORS,
  typography: DEFAULT_DOKU_TYPOGRAPHY,
  writingFontFamily: null,
  workspaceQuickActionsVisible: false,
  defaultMarkdownAppPrompt: {
    dismissed: false,
    shown: false,
  },
  firstRunCompleted: false,
  launcher: {
    recentDocuments: [],
    quickResumeId: null,
  },
  workspace: DEFAULT_WORKSPACE_LAYOUT,
  workspaceViewMode: 'split',
  sessionTabs: [],
  activeSessionTabId: null,
  features: DEFAULT_FEATURE_FLAGS,
  featureReleasesApplied: [],
  vault: DEFAULT_VAULT_SETTINGS,
  supportPrompt: { lastShownMonth: null },
  snippets: [],
  assistants: DEFAULT_ASSISTANT_SETTINGS,
};

export const SettingsPatchSchema = SettingsSchema.partial();
export type SettingsPatch = z.infer<typeof SettingsPatchSchema>;
