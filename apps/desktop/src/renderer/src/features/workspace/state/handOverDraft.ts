const holders = new Set<() => void>();

/** Calls `give` whenever a note is about to leave the screen: for text that losing the focus does not hand over. */
export function onHandOver(give: () => void): () => void {
  holders.add(give);
  return () => holders.delete(give);
}

/**
 * A field marked `data-draft` keeps the text being typed until it loses the focus. This takes the
 * focus away now, so the text goes where it belongs before its note leaves the screen.
 */
export function handOverDraft(): void {
  const field = document.activeElement;
  if (field instanceof HTMLElement && field.dataset.draft !== undefined) field.blur();
  for (const give of holders) give();
}
