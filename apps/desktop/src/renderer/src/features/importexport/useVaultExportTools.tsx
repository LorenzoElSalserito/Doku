import { useCallback, useState, type ReactNode } from 'react';
import type { SitePageSourceInput } from '@doku/schemas';
import themeTokens from '@doku/ui/tokens.css?raw';
import type { CommandHandlers } from '../../commands/registry.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { hasVisualBlocks } from '../export/captureVisualAssets.js';
import { listAllNotes } from './listAllNotes.js';
import { VaultExportDialog, type CaptureVisuals } from './VaultExportDialog.js';

export interface VaultExportTools {
  handlers: CommandHandlers;
  overlay: ReactNode;
}

interface VaultExportToolsInput {
  /** Absolute folder of the open vault; null without a vault. */
  root: string | null;
  vaultName: string | null;
  /** A note as the PDFs print it (embeds, block references, cards, queries, canvases). */
  printable: (content: string, notePath: string) => Promise<string>;
}

const NOTE = /\.(md|markdown|mdown)$/i;

/**
 * Export of the vault as a website or as Markdown (PRD V2.18), behind the
 * `import` flag with a vault open. The website's pages are the notes as the
 * app prints them, with the pictures the app draws.
 */
export function useVaultExportTools({ root, vaultName, printable }: VaultExportToolsInput): VaultExportTools {
  const enabled = useFeatureFlag('import') && root !== null;
  const bridge = window.doku?.vaultExport;
  const [open, setOpen] = useState(false);

  const collectPages = useCallback(
    async (capture: CaptureVisuals, onProgress: (done: number, total: number) => void): Promise<SitePageSourceInput[] | { read: string }> => {
      const notes = (await listAllNotes()).filter((note) => NOTE.test(note.path));
      const pages: SitePageSourceInput[] = [];
      onProgress(0, notes.length);
      for (const [index, note] of notes.entries()) {
        let content: string;
        try {
          content = await printable((await window.doku.vault.read(note.path)).content, note.path);
        } catch {
          return { read: note.title };
        }
        const visualAssets = hasVisualBlocks(content) ? await capture(content, note.path) : undefined;
        pages.push({ path: note.path, title: note.title, aliases: [...note.aliases], tags: [...note.tags], content, ...(visualAssets?.length ? { visualAssets } : {}) });
        onProgress(index + 1, notes.length);
      }
      return pages;
    },
    [printable],
  );

  if (!enabled || !bridge) return { handlers: {}, overlay: null };
  return {
    handlers: { 'vault.export': () => setOpen(true) },
    overlay: open ? (
      <VaultExportDialog
        open={open}
        onClose={() => setOpen(false)}
        bridge={bridge}
        defaultTitle={vaultName ?? ''}
        theme={themeTokens}
        collectPages={collectPages}
      />
    ) : null,
  };
}
