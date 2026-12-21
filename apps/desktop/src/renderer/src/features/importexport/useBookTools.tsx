import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { NoteSummary } from '@doku/application';
import { assembleBook, createFileCatalog, createLinkCatalog, parseNote, resolveLink } from '@doku/domain';
import type { CommandHandlers } from '../../commands/registry.js';
import { useI18n } from '../../i18n/I18nProvider.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { weekStartOf } from '../journal/dateLabels.js';
import { errorMessage } from '../queries/printQueries.js';
import { fill } from '../scripts/fill.js';
import type { ExportDraft } from '../workspace/workspaceTypes.js';
import { BookExportDialog, type BookSpec } from './BookExportDialog.js';
import { listAllNotes } from './listAllNotes.js';

export interface BookTools {
  handlers: CommandHandlers;
  overlay: ReactNode;
}

interface BookToolsInput {
  /** Absolute folder of the open vault; null without a vault. */
  root: string | null;
  vaultName: string | null;
  /** A note as the PDFs print it (embeds, block references, cards, queries, canvases). */
  printable: (content: string, notePath: string) => Promise<string>;
  onOpenExport: (draft: ExportDraft) => void;
}

/**
 * The book export (PRD V2.18), behind the `import` flag with a vault open:
 * the command, the dialog that picks and orders the notes, and the assembly
 * that hands one document to the PDF export.
 */
export function useBookTools({ root, vaultName, printable, onOpenExport }: BookToolsInput): BookTools {
  const enabled = useFeatureFlag('import') && root !== null;
  const { dict, language } = useI18n();
  const copy = dict.book;
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<NoteSummary[] | null>(null);

  useEffect(() => {
    if (!open) return;
    let live = true;
    setNotes(null);
    listAllNotes()
      .then((list) => live && setNotes(list))
      .catch(() => live && setNotes([]));
    return () => {
      live = false;
    };
  }, [open]);

  const runQuery = useCallback(
    async (text: string) => {
      const response = await window.doku.index.query({ syntax: 'doku', text, weekStart: weekStartOf(language) });
      if (!response.ok) return { error: errorMessage(dict.queries, response.error) };
      return [...new Set(response.rows.map((row) => row.path))];
    },
    [dict.queries, language],
  );

  const linksOf = useCallback(
    async (path: string) => {
      const { content } = await window.doku.vault.read(path);
      const catalog = createLinkCatalog(notes ?? []);
      const found: string[] = [];
      for (const link of parseNote(path, content).links) {
        if (link.kind !== 'wiki' && link.kind !== 'markdown') continue;
        const resolved = resolveLink(link, path, catalog);
        if (resolved.status === 'resolved' && resolved.path !== path && !found.includes(resolved.path)) found.push(resolved.path);
      }
      return found;
    },
    [notes],
  );

  const prepare = useCallback(
    async (spec: BookSpec): Promise<string | null> => {
      const byPath = new Map((notes ?? []).map((note) => [note.path, note]));
      const chapters = [];
      for (const path of spec.paths) {
        const note = byPath.get(path);
        const title = note?.title ?? path;
        try {
          const { content } = await window.doku.vault.read(path);
          chapters.push({ path, title, content: await printable(content, path), tags: note?.tags ?? [] });
        } catch {
          return fill(copy.errors.read, { title });
        }
      }
      const base = root!.replace(/\\/g, '/').replace(/\/+$/, '');
      const files = await window.doku.vaultExport?.files?.().catch(() => null);
      const content = assembleBook(chapters, {
        catalog: createLinkCatalog(notes ?? []),
        tagIndex: spec.tagIndex ? copy.tagIndexTitle : null,
        ...(files ? { files: createFileCatalog(files) } : {}),
        attachment: (path) => `${base}/${path}`,
      });
      setOpen(false);
      onOpenExport({
        title: spec.title,
        content,
        noteLinks: true,
        book: {
          ...(spec.subtitle.trim() ? { subtitle: spec.subtitle.trim() } : {}),
          ...(spec.author.trim() ? { author: spec.author.trim() } : {}),
          ...(spec.contents ? { contents: copy.contentsTitle } : {}),
        },
      });
      return null;
    },
    [copy, notes, onOpenExport, printable, root],
  );

  if (!enabled) return { handlers: {}, overlay: null };
  return {
    handlers: { 'file.exportBook': () => setOpen(true) },
    overlay: open ? (
      <BookExportDialog
        open={open}
        onClose={() => setOpen(false)}
        notes={notes}
        defaultTitle={vaultName ?? ''}
        runQuery={runQuery}
        linksOf={linksOf}
        onPrepare={prepare}
      />
    ) : null,
  };
}
