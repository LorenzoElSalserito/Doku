import { useCallback, useRef } from 'react';
import { vaultErrorCodeOf, type CardItem, type CardScheduleData } from '@doku/application';
import { locateLine, type CardGrade } from '@doku/domain';
import { useDict } from '../../i18n/I18nProvider.js';
import { trackWrite } from '../../leaving.js';
import { useLinkRewrites } from '../links/useLinkRewrites.js';
import { blockReference } from '../outline/blockReference.js';

interface CardAnswerInput {
  root: string | null;
  /** Vault path and live text of the note in the editor. */
  activePath: string | null;
  activeContent: string;
  applyContent: (next: string) => void;
}

/** What one answer did: the card's id (given now if it had none) and its new schedule, or why nothing was saved. */
export type CardAnswer = { ok: true; id: string; schedule: CardScheduleData } | { ok: false; message: string };

/**
 * Records an answer to a card. A card without a block id gets one first,
 * where it is written: in the editor when its note is open (Undo works, the
 * autosave saves it), otherwise on disk; never in a note with unsaved edits
 * in another tab. The card's line is looked for near where the deck saw
 * it, since an id given to a card above may have moved it.
 */
export function useCardAnswer(input: CardAnswerInput): (card: CardItem, grade: CardGrade) => Promise<CardAnswer> {
  const dict = useDict();
  const rewrites = useLinkRewrites(input.root);
  const live = useRef({ input, dict, rewrites });
  live.current = { input, dict, rewrites };
  // Ids given to cards whose answer then failed: a retry finds the line that now ends in its id. Dropped once saved.
  const given = useRef(new Map<string, string>());

  return useCallback(async (card, grade) => {
    const { input: current, dict: copy, rewrites: tabs } = live.current;
    const failed = (message: string): CardAnswer => ({ ok: false, message });
    try {
      const seen = `${card.path}\u0000${card.line}\u0000${card.lineText}`;
      let id = card.id ?? given.current.get(seen) ?? null;
      if (!id && card.path === current.activePath) {
        const text = current.activeContent;
        const line = locateLine(text.split('\n').map((each) => each.replace(/\r$/, '')), card.line, card.lineText);
        if (line < 0) return failed(copy.cards.stale);
        const assigned = await blockReference(text, line, card.path);
        if (!assigned) return failed(copy.cards.saveFailed);
        if (assigned.text !== text) current.applyContent(assigned.text);
        id = assigned.reference.slice(2, -2);
        given.current.set(seen, id);
      } else if (!id) {
        const unsaved = tabs.unsavedAmong([card.path]);
        if (unsaved.length > 0) return failed(copy.cards.unsaved.replace('{{title}}', unsaved[0]!));
        id = (await trackWrite(window.doku.vault.assignBlockId({ path: card.path, line: card.line, text: card.lineText }))).id;
        given.current.set(seen, id);
        await tabs.reload([card.path]);
      }
      const schedule = await trackWrite(window.doku.vault.reviewCard({ id, grade }));
      given.current.delete(seen);
      return { ok: true, id, schedule };
    } catch (error) {
      return failed(vaultErrorCodeOf(error) === 'stale-content' ? copy.cards.stale : copy.cards.saveFailed);
    }
  }, []);
}
