import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { onLeaving, writesDone } from '../../../leaving.js';
import { handOverDraft } from '../state/handOverDraft.js';

/** Longer than any usual save, and shorter than the time the main process waits for an answer. */
const SAVE_TIMEOUT_MS = 8_000;

interface WindowClosingOptions {
  /** Saves every tab with unsaved text. False when some of it could not be saved. */
  saveAll: () => Promise<boolean>;
  /** Writes the list of the open tabs. */
  persistSession: () => Promise<void>;
  /** Asks whether to leave without what could not be saved. */
  askToLeave: () => Promise<boolean>;
}

/**
 * Owns: what the workspace does before Doku ends. The field being edited hands
 * over its text, then every tab, the list of tabs and the writes still running
 * reach the disk.
 * Does not: keep the window open; the main process waits for the answer.
 */
export function useWindowClosing(options: WindowClosingOptions): void {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    let leaveAnyway = false;
    const save = async (): Promise<boolean> => {
      flushSync(handOverDraft);
      const saved = await optionsRef.current.saveAll();
      await optionsRef.current.persistSession().catch(() => undefined);
      return (await writesDone()) && saved;
    };
    // A disk that does not answer must not decide for the person: what is still being saved counts as not saved.
    const saveEverything = (): Promise<boolean> => {
      let timer = 0;
      const late = new Promise<boolean>((resolve) => {
        timer = window.setTimeout(() => resolve(false), SAVE_TIMEOUT_MS);
      });
      return Promise.race([save(), late]).finally(() => window.clearTimeout(timer));
    };
    const stopLeaving = onLeaving(async () => (await saveEverything()) || optionsRef.current.askToLeave());
    const stopClosing = window.doku.system.onWindowClosing?.(async () => {
      if (leaveAnyway || (await saveEverything())) return true;
      // The window learns at once that it stays: the question can wait as long as it takes.
      void optionsRef.current.askToLeave().then((leave) => {
        leaveAnyway = leave;
        if (leave) window.close();
      });
      return false;
    });
    return () => {
      stopLeaving();
      stopClosing?.();
    };
  }, []);
}
