import { useCallback } from 'react';
import { vaultErrorCodeOf, type RenamePlan, type UnlinkedHit } from '@doku/application';
import type { ConfirmOptions } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { trackWrite } from '../../leaving.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { useTemplateLocale } from '../templates/useTemplateLocale.js';
import { useLinkRewrites } from './useLinkRewrites.js';
import { useNoteLinks, type NoteLinksState } from './useNoteLinks.js';
import { toHostPath, toVaultPath, vaultFolder } from './vaultPaths.js';

export interface LinkActions {
  /** The `links` flag is on and a vault is open. */
  enabled: boolean;
  root: string | null;
  /** Vault path of the open note, or null when it is not in the vault. */
  notePath: string | null;
  references: NoteLinksState;
  openNote: (path: string) => void;
  linkMention: (hit: UnlinkedHit) => Promise<void>;
  /** Asks, then creates the missing note `name` next to the open note and opens it. */
  createNote: (name: string) => Promise<void>;
  /** Renames or moves a planned note; resolves with an error message, or null on success. */
  renameNote: (from: string, to: string, plan: RenamePlan) => Promise<string | null>;
  /** Readable message for a failed vault request. */
  errorMessage: (error: unknown, name?: string) => string;
  rewrites: ReturnType<typeof useLinkRewrites>;
}

interface LinkActionsInput {
  rootPath: string | null;
  documentPath: string | null | undefined;
  /** Changes whenever the open note is saved, so the references refresh. */
  revision: unknown;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  openHostFile: (path: string) => void;
  notify: (message: string | null) => void;
  /** Whether the index holds the whole vault: before, a mention could be linked to the wrong note of that name. */
  indexReady?: boolean;
}

/**
 * Owns: the link features of the open note (PLAN K2): its references, the
 * Link action on unlinked mentions, opening linked notes and creating
 * missing ones. Inert unless the `links` flag is on and a vault is open.
 */
export function useLinkActions({
  rootPath,
  documentPath,
  revision,
  confirm,
  openHostFile,
  notify,
  indexReady = true,
}: LinkActionsInput): LinkActions {
  const dict = useDict();
  const copy = dict.links;
  const flag = useFeatureFlag('links');
  const templateLocale = useTemplateLocale();
  const root = flag ? rootPath : null;
  const notePath = toVaultPath(documentPath, root);
  const references = useNoteLinks(notePath, revision);
  const rewrites = useLinkRewrites(root);

  const errorMessage = useCallback(
    (error: unknown, name = '') => dict.vault.errors[vaultErrorCodeOf(error)].replace('{{name}}', name),
    [dict],
  );

  const openNote = useCallback(
    (path: string) => {
      if (root) openHostFile(toHostPath(path, root));
    },
    [openHostFile, root],
  );

  const linkMention = useCallback(
    async (hit: UnlinkedHit) => {
      if (!notePath) return;
      if (!indexReady) {
        notify(dict.palette.tryAfterIndexing);
        return;
      }
      const unsaved = rewrites.unsavedAmong([hit.sourcePath]);
      if (unsaved.length > 0) {
        notify(copy.unsavedBlocked.replace('{{titles}}', unsaved.join(', ')));
        return;
      }
      const target = notePath.slice(notePath.lastIndexOf('/') + 1).replace(/\.(md|markdown|mdown)$/i, '');
      const ok = await confirm({
        title: copy.linkConfirmTitle,
        message: copy.linkConfirmBody
          .replace('{{note}}', hit.sourceTitle)
          .replace('{{text}}', hit.text)
          .replace('{{target}}', target),
        confirmLabel: copy.link,
        cancelLabel: copy.cancel,
      });
      if (!ok) return;
      try {
        await trackWrite(window.doku.vault.linkMention({
          source: hit.sourcePath,
          target: notePath,
          line: hit.line,
          start: hit.start,
          end: hit.end,
          text: hit.text,
        }));
        await rewrites.reload([hit.sourcePath]);
        notify(copy.linkDone);
      } catch (error) {
        notify(errorMessage(error, hit.sourceTitle));
      }
      references.refresh();
    },
    [confirm, copy, dict, errorMessage, indexReady, notePath, notify, references, rewrites],
  );

  const createNote = useCallback(
    async (name: string) => {
      if (!root) return;
      const clean = name.trim().replace(/\.(md|markdown|mdown)$/i, '');
      const folder = notePath ? vaultFolder(notePath) : '';
      const ok = await confirm({
        title: copy.createConfirmTitle,
        message: copy.createConfirmBody
          .replace('{{name}}', () => clean)
          .replace('{{folder}}', () => (folder === '' ? copy.rootFolder : folder)),
        confirmLabel: copy.create,
        cancelLabel: copy.cancel,
      });
      if (!ok) return;
      // `[[cartella/Nota]]` creates the note in that subfolder of the current one.
      const slash = clean.lastIndexOf('/');
      const parent = [folder, slash < 0 ? '' : clean.slice(0, slash)].filter(Boolean).join('/');
      const fileName = slash < 0 ? clean : clean.slice(slash + 1);
      const create = async () => {
        if (slash >= 0) {
          // Missing intermediate folders are created one level at a time.
          let current = folder;
          for (const part of clean.slice(0, slash).split('/')) {
            await window.doku.vault
              .createEntry({ parent: current, name: part, kind: 'directory' })
              .catch((error: unknown) => {
                if (vaultErrorCodeOf(error) !== 'already-exists') throw error;
              });
            current = current ? `${current}/${part}` : part;
          }
        }
        return window.doku.vault.createEntry({ parent, name: fileName, kind: 'markdown', locale: templateLocale });
      };
      try {
        const created = await trackWrite(create());
        openHostFile(created.path);
      } catch (error) {
        notify(errorMessage(error, clean));
      }
    },
    [confirm, copy, errorMessage, notePath, notify, openHostFile, root, templateLocale],
  );

  const renameNote = useCallback(
    async (from: string, to: string, plan: RenamePlan) => {
      const unsaved = rewrites.unsavedAmong([from, ...plan.files.map((file) => file.path)]);
      if (unsaved.length > 0) return copy.unsavedBlocked.replace('{{titles}}', unsaved.join(', '));
      try {
        const result = await trackWrite(window.doku.vault.rename({ from, to }));
        await rewrites.reload(result.updated, { from, to });
        notify(copy.renameDone.replace('{{count}}', String(result.updated.filter((path) => path !== from).length)));
        return null;
      } catch (error) {
        return errorMessage(error, to);
      }
    },
    [copy, errorMessage, notify, rewrites],
  );

  return {
    enabled: root !== null,
    renameNote,
    root,
    notePath,
    references,
    openNote,
    linkMention,
    createNote,
    errorMessage,
    rewrites,
  };
}
