import { assignBlockId, newBlockId } from '@doku/domain';

/**
 * Gives the list item at `line` an id (kept when it has one) and returns the
 * new text with its `((id))` reference. New ids are checked against the note
 * and the vault index; null when the line is not in a list item.
 */
export async function blockReference(
  text: string,
  line: number,
  notePath: string,
): Promise<{ text: string; reference: string } | null> {
  const takenHere = (id: string) => new RegExp(`(?:\\^|\\bid::\\s*)${id}\\b`).test(text);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = assignBlockId(text, line, () => newBlockId(takenHere));
    if (!result) return null;
    const reference = `((${result.id}))`;
    if (result.text === text) return { text, reference };
    const [where] = await window.doku.index
      .resolveLinks({ from: notePath, links: [{ kind: 'blockRef', target: result.id }] })
      .catch(() => [{ status: 'missing' as const }]);
    if (!where || where.status === 'missing') return { text: result.text, reference };
  }
  return null;
}
