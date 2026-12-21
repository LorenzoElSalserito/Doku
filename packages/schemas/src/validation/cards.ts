import { z } from 'zod';
import { VaultRelativePathSchema } from './vault.js';

/**
 * Flashcards (PRD V2.12): the review state in `.doku/cards.json` and the
 * requests that read and change it.
 */

const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** A block id as written after `^` or in `id::` (Logseq writes UUIDs there, other tools anything). */
const BlockIdSchema = z.string().min(1).max(200);

export const CardScheduleSchema = z.object({
  repetitions: z.number().int().min(0).max(100_000),
  interval: z.number().int().min(1).max(365_000),
  ease: z.number().min(1.3).max(10),
  due: IsoDateSchema,
  lastReviewed: IsoDateSchema,
  lapses: z.number().int().min(0).max(100_000),
});

/** `.doku/cards.json`: review state by block id; cards whose block left the vault in `archived`. */
export const CardsFileSchema = z.object({
  version: z.literal(1),
  cards: z.record(BlockIdSchema, CardScheduleSchema),
  archived: z.record(BlockIdSchema, CardScheduleSchema.extend({ archivedOn: IsoDateSchema })),
});
export type CardsFile = z.infer<typeof CardsFileSchema>;

/** The deck: every card, or those a Logseq-style query keeps (`{{cards …}}`). */
export const CardsRequestSchema = z.object({
  query: z.string().max(20_000).nullable(),
});
export type CardsRequest = z.infer<typeof CardsRequestSchema>;

/** One answer to a card. */
export const CardReviewRequestSchema = z.object({
  id: BlockIdSchema,
  grade: z.enum(['again', 'hard', 'good', 'easy']),
});
export type CardReviewRequest = z.infer<typeof CardReviewRequestSchema>;

/** Gives the block at `line` an id (when it has none); `text` is that line as the caller saw it. */
export const BlockIdAssignRequestSchema = z.object({
  path: VaultRelativePathSchema,
  line: z.number().int().min(0),
  text: z.string().max(20_000),
});
export type BlockIdAssignRequest = z.infer<typeof BlockIdAssignRequestSchema>;
