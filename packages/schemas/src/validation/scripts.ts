import { z } from 'zod';
import { VaultRelativePathSchema } from './vault.js';
import { ScriptCommandIdSchema, ScriptConsentSchema, ScriptFileSchema, type ScriptWrites } from './scriptConsent.js';

export * from './scriptConsent.js';

/**
 * The vault's automations (PRD V2.17): scripts in `.doku/scripts/`, which ones this computer lets
 * run (each bound to the exact text it was allowed with), and what crosses between the app's
 * window and the scripts.
 */

/** Scripts of a vault that run at once (each has its own engine and memory); the rest wait, turned off. */
export const MAX_RUNNING_SCRIPTS = 16;

/** The scripts of the vault at `root` this window allows; null root stops them all. */
export const ScriptsConfigureSchema = z.object({
  root: z.string().min(1).max(4096).nullable(),
  // As many as the settings keep: consents of scripts since deleted stay, and must not stop the rest.
  allowed: z.array(ScriptConsentSchema.omit({ root: true })).max(512),
  /** Failed scripts to start again (the person asked to). */
  retry: z.array(ScriptFileSchema).max(64).optional(),
  /** Language of dates in `templates.render`. */
  locale: z.string().min(2).max(35).default('en'),
});
export type ScriptsConfigureRequest = z.input<typeof ScriptsConfigureSchema>;

/** Events the window reports; `vault:opened` comes from the scripts' own start. */
export const ScriptEmitSchema = z.discriminatedUnion('event', [
  // `auto`: Doku saved it on its own after a pause in typing (not Save).
  z.object({ event: z.literal('note:saved'), payload: z.object({ path: VaultRelativePathSchema, auto: z.boolean().default(false) }) }),
  z.object({
    event: z.literal('journal:created'),
    payload: z.object({ path: VaultRelativePathSchema, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
  }),
]);
export type ScriptEmitRequest = z.infer<typeof ScriptEmitSchema>;

export const ScriptRunSchema = z.object({ file: ScriptFileSchema, command: ScriptCommandIdSchema });
export type ScriptRunRequest = z.infer<typeof ScriptRunSchema>;

/** The window's answer to a prompt (text, or null) or to a write to confirm (yes or no). */
export const ScriptAnswerSchema = z.object({
  id: z.number().int().positive(),
  value: z.union([z.string().max(10_000), z.boolean(), z.null()]),
});
export type ScriptAnswer = z.infer<typeof ScriptAnswerSchema>;

/**
 * - `off`: not allowed on this computer; `changed`: allowed, but its text changed since (it waits
 *   for a new yes); `too-large`: over the size limit, never run;
 * - `waiting`: allowed, it starts when the vault is fully indexed;
 * - `running`: loaded, its commands and handlers active; `failed`: it stopped with an error.
 */
export type ScriptStatus = 'off' | 'changed' | 'too-large' | 'waiting' | 'running' | 'failed';

/**
 * Why a script stopped or what went wrong: its time or memory limit, the scripts all stopped
 * (`stopped`), or an error of its own (`error`, its message as the script wrote it).
 */
export interface ScriptError {
  kind: 'timeout' | 'memory' | 'stopped' | 'error';
  message: string;
}

export interface ScriptInfo {
  file: string;
  /** The script's first comment, one line. */
  description: string;
  hash: string;
  size: number;
  status: ScriptStatus;
  /** The last error it met (running or not), null when none. */
  error: ScriptError | null;
  writes: ScriptWrites;
  commands: { id: string; name: string }[];
}

/** One write a script made to a note. */
export interface ScriptActivity {
  time: number;
  file: string;
  path: string;
}

export interface ScriptsState {
  /** The vault the scripts belong to, null when none runs. */
  root: string | null;
  scripts: ScriptInfo[];
  /** Writes made by scripts, newest first. */
  activity: ScriptActivity[];
}

/** What the scripts tell the window. */
export type ScriptsPush =
  | { kind: 'state'; state: ScriptsState }
  | { kind: 'notify'; file: string; text: string }
  | { kind: 'error'; file: string; error: ScriptError }
  | { kind: 'prompt'; id: number; file: string; label: string }
  | { kind: 'confirm-write'; id: number; file: string; path: string; creates: boolean };
