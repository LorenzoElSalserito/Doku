import { useEffect, useMemo, useRef, useState } from 'react';
import { useConfirm } from '@doku/ui';
import { VaultSidebar } from '../vault/VaultSidebar.js';
import { useVault } from '../vault/useVault.js';
import { BacklinksPanel } from '../links/BacklinksPanel.js';
import { useLinkActions } from '../links/useLinkActions.js';
import { usePreviewLinks } from '../links/usePreviewLinks.js';
import { LinkPreviewPopover } from '../links/LinkPreviewPopover.js';
import { RenameDialog } from '../links/RenameDialog.js';
import { toVaultPath, vaultFolder } from '../links/vaultPaths.js';
import { useDict } from '../../i18n/I18nProvider.js';
import { DefaultMarkdownAppDialog } from './DefaultMarkdownAppDialog.js';
import { EditorPanes } from './EditorPanes.js';
import type { MonacoEditorHandle } from './MonacoEditor.js';
import { QuickActionsBar } from './QuickActionsBar.js';
import { ResizeHandle } from './ResizeHandle.js';
import { WorkspaceHeader } from './WorkspaceHeader.js';
import { DocumentInfoPanel, ExplorerPanel } from './WorkspaceSidePanels.js';
import { useAutosave } from './hooks/useAutosave.js';
import { useDocumentLoader } from './hooks/useDocumentLoader.js';
import { useDocumentOpening } from './hooks/useDocumentOpening.js';
import { useDocumentTabs } from './hooks/useDocumentTabs.js';
import { useEditorReadiness } from './hooks/useEditorReadiness.js';
import { useImageDrop } from './hooks/useImageDrop.js';
import { useImmersiveMode } from './hooks/useImmersiveMode.js';
import { useOverlayPanels } from './hooks/useOverlayPanels.js';
import { usePreviewZoom } from './hooks/usePreviewZoom.js';
import { useQuickActions } from './hooks/useQuickActions.js';
import { useResizablePanels } from './hooks/useResizablePanels.js';
import { useSessionRestore } from './hooks/useSessionRestore.js';
import { useViewMode } from './hooks/useViewMode.js';
import { useWorkspaceTree } from './hooks/useWorkspaceTree.js';
import { useWorkspaceStore } from './state/workspaceStore.js';
import { LEFT_MAX, LEFT_MIN, RIGHT_MAX, RIGHT_MIN, type WorkspaceProps } from './workspaceTypes.js';
import {
  extractSnippet,
  resolveDocumentDisplayTitle,
  resolveDocumentExportTitle,
} from './workspaceDocuments.js';

/**
 * Composes the workspace: wires the hooks to the header, the quick actions
 * bar, the side panels and the editor panes. Holds no state of its own beyond
 * the shared editor and preview refs.
 */
export function WorkspaceShell({
  settings,
  initialTabs,
  initialActiveTabId,
  onUpdate,
  onOpenSettings,
  onOpenInfo,
  onOpenGuide,
  onOpenExport,
  onReady,
}: WorkspaceProps) {
  const dict = useDict();
  const { tabs, activeTabId, sessionRestoreComplete, noticeMessage, setNoticeMessage } =
    useWorkspaceStore();
  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const monacoEditorRef = useRef<MonacoEditorHandle | null>(null);
  const launcherRef = useRef(settings.launcher);

  const zoom = usePreviewZoom();
  const vault = useVault(settings, onUpdate);
  const [renameTarget, setRenameTarget] = useState<{ notePath: string; folder?: string } | null>(null);

  useEffect(() => {
    launcherRef.current = settings.launcher;
  }, [settings.launcher]);

  const panels = useResizablePanels(settings.workspace, onUpdate);
  const { viewMode, handleViewModeChange, handleEditorScrollChange, handlePreviewWheel } =
    useViewMode(settings.workspaceViewMode, onUpdate, previewScrollRef, monacoEditorRef);
  const quickActions = useQuickActions({ settings, viewMode, onUpdate, monacoEditorRef });
  const [confirm, confirmElement] = useConfirm();

  // F1 opens the guide, Mod+, the preferences (shown in the "More" menu).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (window.document.querySelector('dialog[open]')) return;
      if (event.key === 'F1' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        onOpenGuide();
      } else if (event.key === ',' && (event.ctrlKey || event.metaKey) && !event.altKey) {
        event.preventDefault();
        onOpenSettings();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenGuide, onOpenSettings]);
  const documentTabs = useDocumentTabs(dict.workspace.tabs, confirm);
  const { document, saveState, loadState, errorMessage } = documentTabs;
  const readiness = useEditorReadiness({
    hasDocument: Boolean(document),
    viewMode,
    tabs,
    activeTabId,
    sessionRestoreComplete,
    onReady,
  });
  const opening = useDocumentOpening(onUpdate, documentTabs.activateDocumentTab);
  const tree = useWorkspaceTree({
    documentPath: document?.path,
    lastSavedAt: document?.lastSavedAt,
    explorerLabels: dict.workspace.workspaceExplorer,
    openWorkspaceFile: opening.handleOpenWorkspaceFile,
    setActiveTabErrorMessage: documentTabs.setActiveTabErrorMessage,
    setActiveTabSaveState: documentTabs.setActiveTabSaveState,
  });
  useSessionRestore({
    initialTabs,
    initialActiveTabId,
    persistedSession: { tabs: settings.sessionTabs, active: settings.activeSessionTabId },
    launcherRef,
    onUpdate,
    dict,
  });
  useDocumentLoader(dict, launcherRef, onUpdate);
  const { saveDocument, defaultAppPromptOpen, closeDefaultAppPrompt } = useAutosave({
    document,
    saveState,
    defaultMarkdownAppPrompt: settings.defaultMarkdownAppPrompt,
    dict,
    onUpdate,
    replaceActiveTabWithDocument: documentTabs.replaceActiveTabWithDocument,
    setActiveTabSaveState: documentTabs.setActiveTabSaveState,
    setActiveTabErrorMessage: documentTabs.setActiveTabErrorMessage,
  });
  const imageDrop = useImageDrop({
    documentPath: document?.path,
    workspaceDict: dict.workspace,
    monacoEditorRef,
    setNoticeMessage,
    setActiveTabErrorMessage: documentTabs.setActiveTabErrorMessage,
    setActiveTabSaveState: documentTabs.setActiveTabSaveState,
  });
  const { immersive, toggleImmersive } = useImmersiveMode();
  const links = useLinkActions({
    rootPath: vault.vault?.rootPath ?? null,
    documentPath: document?.path,
    revision: document?.lastSavedAt,
    confirm,
    openHostFile: (path) => void opening.handleOpenWorkspaceFile(path),
    notify: setNoticeMessage,
  });
  // `vault` is a new object on every render, so this is not memoized.
  const vaultMenu = vault.enabled
    ? {
        labels: {
          openVault: dict.workspace.fileMenu.openVault,
          closeVault: dict.workspace.fileMenu.closeVault,
          recentHeading: dict.workspace.fileMenu.recentVaultsHeading,
          rename: dict.links.rename,
        },
        isOpen: vault.vault !== null,
        recents: vault.recents.slice(0, 5),
        onOpen: () => void vault.openWithDialog(),
        onClose: () => void vault.close(),
        onSelectRecent: (info: { rootPath: string }) => void vault.openPath(info.rootPath),
        onRename: links.notePath
          ? () => setRenameTarget({ notePath: links.notePath! })
          : undefined,
      }
    : undefined;
  const previewLinks = usePreviewLinks({
    notePath: links.notePath,
    content: document?.content ?? '',
    openNote: links.openNote,
    createNote: links.createNote,
    notify: setNoticeMessage,
  });

  const layout = panels.layout;
  const drawers = useOverlayPanels(panels);
  const recentDocuments = useMemo(
    () =>
      settings.launcher.recentDocuments
        .filter((summary) => summary.id !== document?.id)
        .slice(0, 4),
    [document?.id, settings.launcher.recentDocuments],
  );

  const handleContentChange = (nextValue: string) => {
    // Same text as the open document: nothing was edited, nothing to save.
    if (nextValue === documentTabs.document?.content) return;
    documentTabs.setActiveTabDocument((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        title: resolveDocumentDisplayTitle(
          nextValue,
          current.path,
          dict.workspace.untitledDocument,
        ),
        content: nextValue,
        snippet: extractSnippet(nextValue),
        lastOpenedAt: new Date().toISOString(),
      };
    });
    documentTabs.setActiveTabSaveState('dirty');
  };

  return (
    <div className={immersive ? 'workspace workspace--immersive' : 'workspace'}>
      <div className="workspace__topbar">
        <WorkspaceHeader
          recents={settings.launcher.recentDocuments.slice(0, 5)}
          vaultMenu={vaultMenu}
          tabs={tabs}
          activeTabId={activeTabId}
          layout={{
            ...layout,
            leftPanelCollapsed: !drawers.leftVisible,
            rightPanelCollapsed: !drawers.rightVisible,
          }}
          quickActionsVisible={quickActions.quickActionsVisible}
          viewMode={viewMode}
          saveState={saveState}
          onNewDocument={opening.handleNewDocument}
          onOpenFile={() => void opening.handleOpenFile()}
          onSelectRecent={opening.handleSelectRecent}
          onActivateTab={documentTabs.handleActivateTab}
          onCloseTab={documentTabs.handleCloseTab}
          onReorderTabs={documentTabs.handleReorderTabs}
          onReopenTabFromDisk={opening.handleReopenTabFromDisk}
          onToggleLeft={drawers.toggleLeft}
          onToggleQuickActions={quickActions.toggleQuickActions}
          onToggleRight={drawers.toggleRight}
          onViewModeChange={handleViewModeChange}
          onSave={() => void saveDocument('save')}
          onSaveAs={() => void saveDocument('saveAs')}
          onExport={() =>
            onOpenExport({
              title: resolveDocumentExportTitle(document) ?? '',
              content: document?.content ?? '',
              path: document?.path,
              noteLinks: links.notePath !== null,
            })
          }
          onOpenGuide={onOpenGuide}
          onOpenSettings={onOpenSettings}
          onOpenInfo={onOpenInfo}
        />
      </div>

      <div
        className={drawers.narrow ? 'workspace__body workspace__body--drawers' : 'workspace__body'}
      >
        {drawers.overlay && (
          // Pointer-only backdrop: keyboard users close with Escape or the toggle.
          <div className="workspace__scrim" aria-hidden="true" onClick={drawers.close} />
        )}
        {drawers.leftVisible && (
          <>
            {vault.enabled ? (
              <VaultSidebar
                style={drawers.narrow ? undefined : panels.leftStyle}
                vault={vault}
                document={document}
                workspaceTree={tree.workspaceTree}
                onOpenFile={(path) => void opening.handleOpenWorkspaceFile(path)}
                onCreateFile={() => void tree.handleCreateWorkspaceFile()}
                onCreateFolder={() => void tree.handleCreateWorkspaceFolder()}
                onMoveNote={
                  links.enabled
                    ? (filePath, folderPath) => {
                        const notePath = toVaultPath(filePath, links.root);
                        const folder = folderPath === null ? '' : toVaultPath(folderPath, links.root);
                        if (notePath && folder !== null && vaultFolder(notePath) !== folder) {
                          setRenameTarget({ notePath, folder });
                        }
                      }
                    : undefined
                }
              />
            ) : (
              <ExplorerPanel
                style={drawers.narrow ? undefined : panels.leftStyle}
                document={document}
                workspaceTree={tree.workspaceTree}
                onOpenFile={(path) => void opening.handleOpenWorkspaceFile(path)}
                onCreateFile={() => void tree.handleCreateWorkspaceFile()}
                onCreateFolder={() => void tree.handleCreateWorkspaceFolder()}
              />
            )}

            {!drawers.narrow && (
              <ResizeHandle
                side="left"
                value={layout.leftPanelWidth}
                min={LEFT_MIN}
                max={LEFT_MAX}
                onPointerDown={() => panels.startDrag('left')}
                onKeyboardResize={panels.resizeFromKeyboard}
              />
            )}
          </>
        )}

        <EditorPanes
          previewLinks={previewLinks.links}
          editorLinks={previewLinks.editorLinks}
          toolbar={
            quickActions.quickActionsVisible ? (
              <QuickActionsBar viewMode={viewMode} controls={quickActions} />
            ) : undefined
          }
          document={document}
          loadState={loadState}
          errorMessage={errorMessage}
          noticeMessage={noticeMessage}
          viewMode={viewMode}
          useTextareaEditor={readiness.safeMode || readiness.plainTextFallbackEnabled}
          monacoEditorRef={monacoEditorRef}
          previewScrollRef={previewScrollRef}
          imageDrop={imageDrop}
          zoom={zoom}
          contentColorStyle={quickActions.contentColorStyle}
          immersive={immersive}
          onToggleImmersive={toggleImmersive}
          onContentChange={handleContentChange}
          onEditorScrollChange={handleEditorScrollChange}
          onPreviewWheel={handlePreviewWheel}
          onMonacoReady={readiness.handleMonacoReady}
          onMonacoError={readiness.handleMonacoError}
        />

        {drawers.rightVisible && (
          <>
            {!drawers.narrow && (
              <ResizeHandle
                side="right"
                value={layout.rightPanelWidth}
                min={RIGHT_MIN}
                max={RIGHT_MAX}
                onPointerDown={() => panels.startDrag('right')}
                onKeyboardResize={panels.resizeFromKeyboard}
              />
            )}

            <DocumentInfoPanel
              style={drawers.narrow ? undefined : panels.rightStyle}
              document={document}
              recentDocuments={recentDocuments}
              saveState={saveState}
              errorMessage={errorMessage}
              viewMode={viewMode}
              onSelectRecent={opening.handleSelectRecent}
              referencesPane={
                links.enabled ? (
                  <BacklinksPanel
                    notePath={links.notePath}
                    backlinks={links.references.backlinks}
                    unlinked={links.references.unlinked}
                    loading={links.references.loading}
                    onOpenNote={links.openNote}
                    onLinkMention={(hit) => void links.linkMention(hit)}
                  />
                ) : undefined
              }
            />
          </>
        )}
      </div>

      <DefaultMarkdownAppDialog
        open={defaultAppPromptOpen}
        platform={window.doku.system.platform}
        onClose={(choice) => closeDefaultAppPrompt(choice, false)}
        onOpenPreferences={(choice) => closeDefaultAppPrompt(choice, true)}
      />
      {confirmElement}
      {renameTarget && links.root ? (
        <RenameDialog
          key={`${renameTarget.notePath}:${renameTarget.folder ?? ''}`}
          open
          notePath={renameTarget.notePath}
          initialFolder={renameTarget.folder}
          root={links.root}
          tree={vault.tree}
          onConfirm={links.renameNote}
          errorMessage={links.errorMessage}
          onClose={() => setRenameTarget(null)}
        />
      ) : null}
      <LinkPreviewPopover
        hovered={previewLinks.hovered}
        onClose={() => previewLinks.links?.hover(null, null)}
      />
    </div>
  );
}
