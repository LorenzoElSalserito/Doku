/**
 * Counts a long job's files: tells `onProgress` every 50 files and at the
 * end, and every 200 files lets the window's other requests through.
 */
export function progressTicker(total: number, onProgress?: (progress: { done: number; total: number }) => void): () => Promise<void> {
  let done = 0;
  let reported = 0;
  return async () => {
    done += 1;
    if (onProgress && (done === total || done - reported >= 50)) {
      reported = done;
      onProgress({ done, total });
    }
    if (done % 200 === 0) await new Promise((resolve) => setImmediate(resolve));
  };
}
