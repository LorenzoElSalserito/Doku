export type { PdfExportRequest, PdfExportResult, PdfExportVisualAsset } from '@doku/schemas';

/**
 * Linux: the export programs Doku ships take only the GNU C library from the
 * system, and need at least the version they were built against. On an older
 * system the main process refuses the export with this message; the export
 * dialog recognizes it and says it in the user's language.
 */
export function glibcTooOldMessage(required: string, system: string): string {
  return `PDF export needs glibc ${required} or newer; this system has glibc ${system}.`;
}

export function parseGlibcTooOld(message: string): { required: string; system: string } | null {
  const match =
    /PDF export needs glibc (\d+(?:\.\d+)+) or newer; this system has glibc (\d+(?:\.\d+)+)\./.exec(
      message,
    );
  return match ? { required: match[1]!, system: match[2]! } : null;
}
