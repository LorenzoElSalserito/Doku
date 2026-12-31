/**
 * Owns: what must be on the disk before Doku ends. Writes that answer later are
 * remembered while they run, and the workspace says how to save everything.
 * Does not: close the window (see useWindowClosing).
 */
const writes = new Set<Promise<unknown>>();

/** Remembers a write until it ends, so that Doku waits for it before closing. */
export function trackWrite<T>(write: Promise<T>): Promise<T> {
  const forget = () => writes.delete(write);
  writes.add(write);
  write.then(forget, forget);
  return write;
}

/** Waits for the writes still running. False when one of them failed. */
export async function writesDone(): Promise<boolean> {
  let done = true;
  while (writes.size > 0) {
    const results = await Promise.allSettled([...writes]);
    if (results.some(({ status }) => status === 'rejected')) done = false;
  }
  return done;
}

const nothingToSave = () => Promise.resolve(true);
let saveEverything: () => Promise<boolean> = nothingToSave;

/** Sets how everything is saved; the returned function takes it away. */
export function onLeaving(save: () => Promise<boolean>): () => void {
  saveEverything = save;
  return () => {
    if (saveEverything === save) saveEverything = nothingToSave;
  };
}

/** Saves everything for a command that ends Doku. False when the person prefers to stay. */
export function readyToLeave(): Promise<boolean> {
  return saveEverything();
}
