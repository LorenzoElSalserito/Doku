/** A highlight that was not written because its annotations note has unsaved changes in a tab. */
export class PdfNoteUnsavedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PdfNoteUnsavedError';
  }
}
