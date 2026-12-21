import { z } from 'zod';
import { VaultRelativePathSchema } from './vault.js';

/**
 * PDF highlights (PRD V2.15): where each highlight sits on its page, kept in
 * `.doku/pdf-annotations.json` by PDF path, and the requests that add and remove them. The
 * annotations note next to the PDF decides which highlights exist.
 */

const HighlightIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const FractionSchema = z.number().min(0).max(1);

export const PdfHighlightSchema = z.object({
  id: HighlightIdSchema,
  page: z.number().int().min(1).max(100_000),
  kind: z.enum(['text', 'area']),
  color: z.enum(['yellow', 'green', 'blue', 'red', 'purple']),
  rects: z.array(z.tuple([FractionSchema, FractionSchema, FractionSchema, FractionSchema])).min(1).max(500),
  text: z.string().max(20_000),
});
export type PdfHighlightData = z.infer<typeof PdfHighlightSchema>;

/** `.doku/pdf-annotations.json`. */
export const PdfAnnotationsFileSchema = z.object({
  version: z.literal(1),
  pdfs: z.record(VaultRelativePathSchema, z.array(PdfHighlightSchema).max(20_000)),
});
export type PdfAnnotationsFile = z.infer<typeof PdfAnnotationsFileSchema>;

/** A new highlight: the id is given by the vault; `areaLabel` names an area in the note. */
export const PdfHighlightAddRequestSchema = z.object({
  pdf: VaultRelativePathSchema,
  highlight: PdfHighlightSchema.omit({ id: true }),
  areaLabel: z.string().min(1).max(200),
});
export type PdfHighlightAddRequest = z.infer<typeof PdfHighlightAddRequestSchema>;

export const PdfHighlightRemoveRequestSchema = z.object({
  pdf: VaultRelativePathSchema,
  id: HighlightIdSchema,
});
export type PdfHighlightRemoveRequest = z.infer<typeof PdfHighlightRemoveRequestSchema>;

/** The highlights of a PDF that its annotations note still has, and that note's path. */
export const PdfHighlightsResponseSchema = z.object({
  note: VaultRelativePathSchema,
  highlights: z.array(PdfHighlightSchema),
});
export type PdfHighlightsResponse = z.infer<typeof PdfHighlightsResponseSchema>;
