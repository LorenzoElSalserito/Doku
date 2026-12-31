const STACK_LINE = /^\s+at .*:\d+:\d+\)?$/;

/**
 * What the session log may know of an error nobody caught: its kind and where
 * it happened. Never the message: the engine and the libraries quote in it the
 * value they were reading, which may be a piece of a note.
 */
export function uncaughtError(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { name: typeof error };
  return {
    name: error.name,
    stack: (error.stack ?? '').replace(error.message, '').split('\n').filter((line) => STACK_LINE.test(line)).join('\n'),
  };
}
