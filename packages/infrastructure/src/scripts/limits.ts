/**
 * Limits of the vault's automations (PRD V2.17; TRD TR-SC-01).
 *
 * A script runs inside QuickJS, in a worker thread: it sees only the `doku`
 * API, never Node, the network, the file system or the page. These numbers
 * bound what one script can take from the computer.
 */

/**
 * Time one invocation (its load, a command, an event) may take, the vault's answers included;
 * only the time the person takes to answer a prompt or a write is not counted.
 */
export const SCRIPT_TIMEOUT_MS = 2_000;

/** Memory of one script's interpreter. */
export const SCRIPT_MEMORY_BYTES = 64 * 1024 * 1024;

/** Stack of one script's interpreter: small enough that deep recursion stops here, before the thread's own stack. */
export const SCRIPT_STACK_BYTES = 256 * 1024;

/** Size of one script file; a larger one is listed but not run. */
export const MAX_SCRIPT_BYTES = 256 * 1024;

/** Scripts read from `.doku/scripts/`. */
export const MAX_SCRIPTS = 64;

/** Commands one script may add to the palette. */
export const MAX_SCRIPT_COMMANDS = 32;

/** Handlers one script may attach to events. */
export const MAX_SCRIPT_HANDLERS = 64;

/** Size of the JSON a call carries in either direction (a note, a query's rows). */
export const MAX_SCRIPT_MESSAGE_BYTES = 8 * 1024 * 1024;

/** Longest text a script may write into a note. */
export const MAX_SCRIPT_WRITE_LENGTH = 5_000_000;

/** Text of `ui.notify`, `ui.prompt` labels, command names. */
export const MAX_SCRIPT_LABEL_LENGTH = 500;

/** How long a call may wait for the person (a prompt, a write to confirm) before it fails. */
export const SCRIPT_ASK_TIMEOUT_MS = 10 * 60_000;

/** A worker silent this long past a script's own limit (outside host calls) is stopped and started again. */
export const SCRIPT_WATCHDOG_GRACE_MS = 3_000;

/** Calls to `doku.*` in one invocation. */
export const MAX_SCRIPT_CALLS = 10_000;

/** Questions (prompts, writes to confirm) in one invocation; after a no, the next ones fail at once. */
export const MAX_SCRIPT_ASKS = 5;

/** Messages (`ui.notify`, errors) one invocation may show. */
export const MAX_SCRIPT_NOTICES = 5;

/** `console` lines kept in the session log: per invocation, and per script while the app runs. */
export const MAX_SCRIPT_CONSOLE_LINES = 100;
export const MAX_SCRIPT_CONSOLE_SESSION_LINES = 2_000;

/** Scripts of a vault that run at once: shared with the window, which explains the limit. */
export { MAX_RUNNING_SCRIPTS } from '@doku/schemas';

/** Writes kept in the activity list the settings show. */
export const SCRIPT_LOG_LENGTH = 50;
