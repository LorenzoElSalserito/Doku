import { useEffect, useId, useMemo, useState } from 'react';
import { Button, Dialog, Input } from '@doku/ui';
import type { RenamePlan, WorkspaceNode } from '@doku/application';
import { countText } from '../../i18n/countText.js';
import { useI18n } from '../../i18n/I18nProvider.js';
import { toVaultPath, vaultFolder, vaultTitle } from './vaultPaths.js';

interface RenameDialogProps {
  open: boolean;
  /** Vault path of the note to rename or move. */
  notePath: string;
  /** Folder preselected (a drop in the explorer); the note's own folder otherwise. */
  initialFolder?: string;
  root: string;
  tree: WorkspaceNode[];
  /** Runs the rename; resolves with an error message, or null on success. */
  onConfirm: (from: string, to: string, plan: RenamePlan) => Promise<string | null>;
  errorMessage: (error: unknown, name?: string) => string;
  onClose: () => void;
}

const PLAN_DELAY_MS = 250;

/**
 * Rename or move a note (PRD V2.5.2; PLAN K2.5). The notes whose links will
 * be rewritten are listed, with their link count, before anything is
 * written; nothing changes until the user confirms.
 */
export function RenameDialog({
  open,
  notePath,
  initialFolder,
  root,
  tree,
  onConfirm,
  errorMessage,
  onClose,
}: RenameDialogProps) {
  const { dict, language } = useI18n();
  const copy = dict.links;
  const nameId = useId();
  const folderId = useId();
  // A canvas is renamed as a file and keeps its extension, like a note.
  const extension = /\.(md|markdown|mdown|canvas)$/i.exec(notePath)?.[0] ?? '.md';
  const [name, setName] = useState(vaultTitle(notePath).replace(/\.canvas$/i, ''));
  const [folder, setFolder] = useState(initialFolder ?? vaultFolder(notePath));
  const [plan, setPlan] = useState<RenamePlan | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const folders = useMemo(() => ['', ...collectFolders(tree, root)].sort(), [root, tree]);
  const target = `${folder ? `${folder}/` : ''}${name.trim()}${extension}`;
  const unchanged = target === notePath;

  useEffect(() => {
    setPlan(null);
    setProblem(null);
    if (unchanged || name.trim() === '') return undefined;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void window.doku.vault
        .planRename({ from: notePath, to: target })
        .then((result) => {
          if (!cancelled) setPlan(result);
        })
        .catch((error: unknown) => {
          if (!cancelled) setProblem(errorMessage(error, name.trim()));
        });
    }, PLAN_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [errorMessage, name, notePath, target, unchanged]);

  const confirm = async () => {
    if (!plan) return;
    setBusy(true);
    const failure = await onConfirm(notePath, target, plan);
    setBusy(false);
    if (failure) setProblem(failure);
    else onClose();
  };

  const others = plan?.files.filter((file) => file.path !== notePath) ?? [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={copy.renameTitle}
      subtitle={copy.renameSubtitle}
      className="rename-dialog"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button
            variant="primary"
            onClick={() => void confirm()}
            disabled={!plan || unchanged || busy}
            loading={busy}
          >
            {copy.renameConfirm}
          </Button>
        </>
      }
    >
      <form
        className="rename-dialog__form"
        onSubmit={(event) => {
          event.preventDefault();
          void confirm();
        }}
      >
        <label className="rename-dialog__field" htmlFor={nameId}>
          <span className="settings-field__label">{copy.nameLabel}</span>
          <Input
            id={nameId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            data-dialog-autofocus
            spellCheck={false}
            aria-invalid={problem ? true : undefined}
          />
        </label>
        <label className="rename-dialog__field" htmlFor={folderId}>
          <span className="settings-field__label">{copy.folderLabel}</span>
          <select
            id={folderId}
            className="settings-select"
            value={folder}
            onChange={(event) => setFolder(event.target.value)}
          >
            {folders.map((path) => (
              <option key={path} value={path}>
                {path === '' ? copy.rootFolder : path}
              </option>
            ))}
          </select>
        </label>
      </form>

      <div className="rename-dialog__plan" aria-live="polite">
        {problem ? (
          <p className="rename-dialog__problem" role="alert">
            {problem}
          </p>
        ) : unchanged ? null : !plan ? (
          <p className="workspace__panel-meta">{copy.planning}</p>
        ) : (
          <>
            <h3 className="rename-dialog__heading">{copy.filesHeading}</h3>
            {others.length === 0 ? (
              <p className="workspace__panel-meta">{copy.noFiles}</p>
            ) : (
              <ul className="rename-dialog__files">
                {others.map((file) => (
                  <li key={file.path} className="rename-dialog__file">
                    <span className="rename-dialog__file-title" title={file.path}>
                      {file.title}
                    </span>
                    <span className="rename-dialog__file-count">
                      {countText(copy.fileLinksOne, copy.fileLinks, file.links, language)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="rename-dialog__note">{copy.snapshotNote}</p>
          </>
        )}
      </div>
    </Dialog>
  );
}

function collectFolders(nodes: WorkspaceNode[], root: string): string[] {
  const out: string[] = [];
  for (const node of nodes) {
    if (node.kind !== 'directory') continue;
    const path = toVaultPath(node.path, root);
    if (path && !path.split('/').some((part) => part.startsWith('.'))) out.push(path);
    out.push(...collectFolders(node.children ?? [], root));
  }
  return out;
}
