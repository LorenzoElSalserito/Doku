import { z } from 'zod';

/**
 * Which vault scripts this computer lets run (PRD V2.17). Apart from `scripts.ts` so the app
 * settings (`vault.ts`) can hold the consents without importing the rest.
 */

/** A script's file name in `.doku/scripts/`. */
export const ScriptFileSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9 _.()-]{0,118}\.js$/);

/** SHA-256 of a script's text, in hex. */
export const ScriptHashSchema = z.string().regex(/^[0-9a-f]{64}$/);

/** Whether a script's writes to notes ask the person first. */
export const ScriptWritesSchema = z.enum(['ask', 'allow']);
export type ScriptWrites = z.infer<typeof ScriptWritesSchema>;

/** A command id a script registers. */
export const ScriptCommandIdSchema = z.string().regex(/^[A-Za-z0-9_.:-]{1,64}$/);

/** One script this computer lets run, in one vault, while its text stays the one allowed. */
export const ScriptConsentSchema = z.object({
  root: z.string().min(1).max(4096),
  file: ScriptFileSchema,
  hash: ScriptHashSchema,
  writes: ScriptWritesSchema.default('ask'),
});
export type ScriptConsent = z.infer<typeof ScriptConsentSchema>;
