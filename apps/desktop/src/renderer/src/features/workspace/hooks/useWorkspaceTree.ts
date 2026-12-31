import { useCallback, useEffect, useState } from 'react';
import type { WorkspaceNode } from '@doku/application';
import { logWorkspaceEvent } from '../workspaceDocuments.js';
import { trackWrite } from '../../../leaving.js';

interface WorkspaceTreeOptions {
  documentPath: string | undefined;
  lastSavedAt: string | null | undefined;
  openWorkspaceFile: (filePath: string) => Promise<void>;
  /** The new file exists but did not open: the dialog has already closed, so the workspace says it. */
  onOpenCreatedFailed: () => void;
}

/** What the explorer is asking a name for; `open` turns false first, so the dialog keeps its title while it closes. */
export interface WorkspaceCreating {
  open: boolean;
  kind: 'file' | 'folder';
}

/**
 * Owns: the folder tree around the active file (refreshed on save and on
 * file-system changes) and creating files and folders in it, after a name
 * dialog (Electron has no `window.prompt`).
 * Exposes: the tree, the dialog state and the create handlers.
 * Does not: render the explorer or the dialog.
 */
export function useWorkspaceTree({ documentPath, lastSavedAt, openWorkspaceFile, onOpenCreatedFailed }: WorkspaceTreeOptions) {
  // Null when the folder could not be read.
  const [workspaceTree, setWorkspaceTree] = useState<WorkspaceNode[] | null>([]);
  const [creating, setCreating] = useState<WorkspaceCreating>({ open: false, kind: 'file' });

  const refreshWorkspaceTree = useCallback(async () => {
    if (!documentPath) {
      setWorkspaceTree([]);
      return;
    }

    try {
      const nodes = await window.doku.documents.listWorkspaceTree(documentPath);
      setWorkspaceTree(nodes);
    } catch {
      setWorkspaceTree(null);
    }
  }, [documentPath]);

  useEffect(() => {
    void refreshWorkspaceTree();
  }, [lastSavedAt, refreshWorkspaceTree]);

  useEffect(() => {
    if (!documentPath) {
      return undefined;
    }

    return window.doku.documents.watchWorkspaceTree(documentPath, () => {
      void refreshWorkspaceTree();
    });
  }, [documentPath, refreshWorkspaceTree]);

  const handleCreateWorkspaceFile = useCallback(() => {
    if (documentPath) setCreating({ open: true, kind: 'file' });
  }, [documentPath]);

  const handleCreateWorkspaceFolder = useCallback(() => {
    if (documentPath) setCreating({ open: true, kind: 'folder' });
  }, [documentPath]);

  const closeCreating = useCallback(() => setCreating((current) => ({ ...current, open: false })), []);

  /** Creates the entry named in the dialog; a rejection keeps the dialog open with its error. */
  const createWorkspaceEntry = useCallback(
    async (name: string) => {
      if (!documentPath) {
        setCreating((current) => ({ ...current, open: false }));
        return;
      }
      const folder = creating.kind === 'folder';
      let filePath: string | null = null;
      try {
        if (folder) await trackWrite(window.doku.documents.createWorkspaceFolder(documentPath, name));
        else filePath = (await trackWrite(window.doku.documents.createWorkspaceFile(documentPath, name))).path;
      } catch (error) {
        logWorkspaceEvent(folder ? 'workspace-folder-create-failed' : 'workspace-file-create-failed', { documentPath, name });
        throw error;
      }
      logWorkspaceEvent(folder ? 'workspace-folder-created' : 'workspace-file-created', { documentPath, name, path: filePath });
      setCreating((current) => ({ ...current, open: false }));
      await refreshWorkspaceTree();
      if (!filePath) return;
      try {
        await openWorkspaceFile(filePath);
      } catch {
        logWorkspaceEvent('workspace-file-open-after-create-failed', { path: filePath });
        onOpenCreatedFailed();
      }
    },
    [creating.kind, documentPath, onOpenCreatedFailed, openWorkspaceFile, refreshWorkspaceTree],
  );

  return {
    workspaceTree,
    creating,
    closeCreating,
    createWorkspaceEntry,
    handleCreateWorkspaceFile,
    handleCreateWorkspaceFolder,
  };
}
