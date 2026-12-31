import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DocumentSummary } from '@doku/application';
import { convertToBlocks, isCanvasPath, isPdfPath } from '@doku/domain';
import { useConfirm } from '@doku/ui';
import { VaultSidebar } from '../vault/VaultSidebar.js';
import { NameDialog } from '../vault/NameDialog.js';
import { IndexReady } from '../vault/indexReady.js';
import { useVault, useVaultRevision } from '../vault/useVault.js';
import { BacklinksPanel } from '../links/BacklinksPanel.js';
import { NoteBeside } from '../links/NoteBeside.js';
import { useInspectorLinks } from '../links/useInspectorLinks.js';
import { useLinkActions } from '../links/useLinkActions.js';
import { usePreviewLinks } from '../links/usePreviewLinks.js';
import { LinkPreviewPopover } from '../links/LinkPreviewPopover.js';
import { RenameDialog } from '../links/RenameDialog.js';
import { toHostPath, toVaultPath, vaultFolder } from '../links/vaultPaths.js';
import { parseWikiInner } from '../links/linkSyntax.js';
import { blockReference } from '../outline/blockReference.js';
import { OutlineBar } from '../outline/OutlineBar.js';
import type { PreviewBlocks } from '../outline/PreviewEmbed.js';
import { createTransclusionResolver, printableBlocks } from '../outline/transclusions.js';
import { useOutlineMode } from '../outline/useOutlineMode.js';
import { createCaretLine } from '../properties/caretLine.js';
import { PropertiesPanel } from '../properties/PropertiesPanel.js';
import { useNamespace } from '../properties/useNamespace.js';
import { useNoteTitles, usePropertyCatalog } from '../properties/usePropertyCatalog.js';
import { TagPage } from '../tags/TagPage.js';
import { useJournalTools } from '../journal/useJournalTools.js';
import { useGraphTools } from '../graph/useGraphTools.js';
import { usePdfTools } from '../pdf/usePdfTools.js';
import { useHistoryTools } from '../history/useHistoryTools.js';
import { useCardTools } from '../cards/useCardTools.js';
import { createCanvasLoader, printableCanvases } from '../canvas/CanvasEmbed.js';
import { canvasLinkText, useCanvasTools } from '../canvas/useCanvasTools.js';
import { useQueryTools } from '../queries/useQueryTools.js';
import { useTemplateTools } from '../templates/useTemplateTools.js';
import { TagsSection } from '../tags/TagsSection.js';
import { useTagCounts } from '../tags/useTags.js';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { availableCommands, useCommandShortcuts, type CommandHandlers } from '../../commands/registry.js';
import { useFeatureFlag } from '../featureFlags/FeatureFlags.js';
import { CommandPalette, type PaletteMode } from '../search/CommandPalette.js';
import { useOpenAtLine } from '../search/useOpenAtLine.js';
import { DefaultMarkdownAppDialog } from './DefaultMarkdownAppDialog.js';
import { EditorPanes } from './EditorPanes.js';
import type { PreviewProperties } from './MarkdownPreview.js';
import { MARKDOWN_ACTION_SPECS } from './markdownActions.js';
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
import { useWindowClosing } from './hooks/useWindowClosing.js';
import { useWorkspaceTree } from './hooks/useWorkspaceTree.js';
import { useWorkspaceStore } from './state/workspaceStore.js';
import { useOutsideEdits } from './hooks/useOutsideEdits.js';
import { useScriptTools, type ScriptTools } from '../scripts/useScriptTools.js';
import { withNotePictures } from '../export/notePictures.js';
import { useBookTools } from '../importexport/useBookTools.js';
import { useVaultExportTools } from '../importexport/useVaultExportTools.js';
import { useImportTools } from '../importexport/useImportTools.js';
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
  onLiveQueries,
}: WorkspaceProps) {
  const dict = useDict();
  const { tabs, activeTabId, sessionRestoreComplete, noticeMessage, setNoticeMessage } =
    useWorkspaceStore();
  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const scriptLocale = useI18n().language;
  // The vault scripts hear of saves and new journals; their hook comes after the ones that report them.
  const scriptEvents = useRef<ScriptTools | null>(null);
  const monacoEditorRef = useRef<MonacoEditorHandle | null>(null);
  const launcherRef = useRef(settings.launcher);

  const zoom = usePreviewZoom();
  const vault = useVault(settings, onUpdate);
  const indexReady = vault.status.state !== 'indexing' && vault.status.state !== 'loading-cache';
  const [renameTarget, setRenameTarget] = useState<{ notePath: string; folder?: string } | null>(null);
  const searchOn = useFeatureFlag('search');
  const [palette, setPalette] = useState<{ mode: PaletteMode; replace: boolean } | null>(null);
  const closePalette = useCallback(() => setPalette(null), []);
  const openPalette = (mode: PaletteMode, replace = false) => setPalette({ mode, replace });

  useEffect(() => {
    launcherRef.current = settings.launcher;
  }, [settings.launcher]);

  const panels = useResizablePanels(settings.workspace, onUpdate);
  const { viewMode, handleViewModeChange, handleEditorScrollChange, handlePreviewWheel } =
    useViewMode(settings.workspaceViewMode, onUpdate, previewScrollRef, monacoEditorRef);
  const quickActions = useQuickActions({
    settings,
    viewMode,
    previewInverted: zoom.previewInverted,
    onUpdate,
    monacoEditorRef,
  });
  const [confirm, confirmElement] = useConfirm();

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
  const opening = useDocumentOpening(onUpdate, documentTabs.activateDocumentTab, documentTabs.addDocumentTab);
  // A note or a page opened from a drawer (narrow window) takes the drawer's place.
  const drawers = useOverlayPanels(panels);
  const closeDrawer = drawers.close;
  const { handleOpenWorkspaceFile, handleSelectRecent } = opening;
  const openDocumentFile = useCallback(
    (path: string) => {
      closeDrawer();
      return handleOpenWorkspaceFile(path);
    },
    [closeDrawer, handleOpenWorkspaceFile],
  );
  const openRecent = useCallback(
    (summary: DocumentSummary) => {
      closeDrawer();
      handleSelectRecent(summary);
    },
    [closeDrawer, handleSelectRecent],
  );
  const tree = useWorkspaceTree({
    documentPath: document?.path,
    lastSavedAt: document?.lastSavedAt,
    openWorkspaceFile: openDocumentFile,
    onOpenCreatedFailed: () => documentTabs.setActiveTabErrorMessage(dict.workspace.workspaceExplorer.openCreatedError),
  });
  const { persistSession } = useSessionRestore({
    initialTabs,
    initialActiveTabId,
    persistedSession: { tabs: settings.sessionTabs, active: settings.activeSessionTabId },
    launcherRef,
    onUpdate,
    dict,
  });
  useDocumentLoader(dict, launcherRef, onUpdate);
  const { saveDocument, saveAll, defaultAppPromptOpen, closeDefaultAppPrompt } = useAutosave({
    document,
    saveState,
    defaultMarkdownAppPrompt: settings.defaultMarkdownAppPrompt,
    dict,
    onUpdate,
    replaceActiveTabWithDocument: documentTabs.replaceActiveTabWithDocument,
    addDocumentTab: documentTabs.addDocumentTab,
    setActiveTabSaveState: documentTabs.setActiveTabSaveState,
    setActiveTabErrorMessage: documentTabs.setActiveTabErrorMessage,
    onSaved: (path, mode) => scriptEvents.current?.noteSaved(path, mode === 'autosave'),
    notify: setNoticeMessage,
  });
  useWindowClosing({
    saveAll,
    persistSession,
    askToLeave: () =>
      confirm({
        title: dict.workspace.leaveUnsavedTitle,
        message: dict.workspace.leaveUnsavedMessage,
        confirmLabel: dict.workspace.leaveUnsavedConfirm,
        cancelLabel: dict.workspace.leaveUnsavedCancel,
        tone: 'danger',
      }),
  });
  useOutsideEdits(vault.vault?.rootPath ?? null);
  const imageDrop = useImageDrop({
    documentPath: document?.path,
    workspaceDict: dict.workspace,
    monacoEditorRef,
    setNoticeMessage,
    setActiveTabErrorMessage: documentTabs.setActiveTabErrorMessage,
    setActiveTabSaveState: documentTabs.setActiveTabSaveState,
  });
  const { immersive, toggleImmersive } = useImmersiveMode();
  // PDFs of the vault open in the viewer (PRD V2.15), every other file in a tab.
  const pdfOpenRef = useRef<((path: string, fragment?: string | null) => void) | null>(null);
  const openHostFile = useCallback(
    (path: string) => {
      const inVault = toVaultPath(path, vault.vault?.rootPath ?? null);
      if (inVault && isPdfPath(inVault) && pdfOpenRef.current) pdfOpenRef.current(inVault);
      else void openDocumentFile(path);
    },
    [openDocumentFile, vault.vault?.rootPath],
  );
  const openPdfLink = useCallback((path: string, fragment: string | null) => {
    if (!pdfOpenRef.current) return false;
    pdfOpenRef.current(path, fragment);
    return true;
  }, []);
  const links = useLinkActions({
    rootPath: vault.vault?.rootPath ?? null,
    documentPath: document?.path,
    revision: document?.lastSavedAt,
    confirm,
    openHostFile: openHostFile,
    notify: setNoticeMessage,
    indexReady,
  });
  // Properties, tags and namespaces live in an open vault, like links: outside
  // one the inspector and the preview stay as they were.
  const propertiesOn = useFeatureFlag('properties');
  const vaultRoot = vault.vault?.rootPath ?? null;
  // A canvas is not a note: the note tools (outline, properties, queries…) leave it alone.
  const canvasOn = useFeatureFlag('canvas');
  const canvasDocument = canvasOn && isCanvasPath(document?.path ?? '');
  const vaultNotePath = canvasDocument ? null : toVaultPath(document?.path, vaultRoot);
  const vaultTools = propertiesOn && vaultRoot !== null;
  const [caret] = useState(createCaretLine);
  const [tagPage, setTagPage] = useState<string | null>(null);
  const catalog = usePropertyCatalog(vaultTools, vault.status.state === 'ready');
  const noteTitles = useNoteTitles(vaultTools);
  const namespace = useNamespace(vaultTools ? vaultNotePath : null);
  const tagCounts = useTagCounts(
    vaultTools,
    `${vault.status.state}:${vault.status.counts.tags}:${vault.status.counts.notes}`,
  );
  useEffect(() => {
    if (!vaultTools) setTagPage(null);
  }, [vaultTools]);
  useEffect(() => caret.set(null), [caret, document?.id]);
  const showTag = useCallback(
    (tag: string) => {
      closeDrawer();
      setTagPage(tag);
    },
    [closeDrawer],
  );
  const openTag = vaultTools ? showTag : undefined;
  // Outline mode (PRD V2.6): vault notes only, like the other vault tools.
  const outlineOn = useFeatureFlag('outline');
  const outline = useOutlineMode({
    enabled: outlineOn && vaultRoot !== null,
    notePath: vaultNotePath,
    documentKey: document?.id ?? null,
    content: document?.content ?? '',
    configRevision: `${vaultRoot}:${vault.status.state}`,
    bulletLabel: dict.outline.bullet,
  });
  // Stable, so the canvas cards do not draw again on every render of the shell.
  const openWorkspaceFile = useRef(openHostFile);
  openWorkspaceFile.current = openHostFile;
  const openVaultNote = useCallback(
    (path: string) => {
      if (vaultRoot) void openWorkspaceFile.current(toHostPath(path, vaultRoot));
    },
    [vaultRoot],
  );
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
  const documentContent = document?.content ?? '';
  const linkContent = useMemo(
    () => (canvasDocument ? canvasLinkText(documentContent) : documentContent),
    [canvasDocument, documentContent],
  );
  const layout = panels.layout;
  const inspectorLinks = useInspectorLinks({
    root: vaultRoot,
    notePath: links.notePath,
    backlinks: links.references.backlinks,
    showPanel: () => {
      if (immersive) toggleImmersive();
      if (!drawers.rightVisible) drawers.toggleRight();
    },
  });
  const previewLinks = usePreviewLinks({
    indexReady,
    vaultRoot,
    notePath: links.notePath,
    content: linkContent,
    openNote: links.openNote,
    createNote: links.createNote,
    notify: setNoticeMessage,
    openPdf: openPdfLink,
    openBeside: inspectorLinks.openBeside,
    blockReferences: inspectorLinks.blockReferences,
  });

  const openAtLine = useOpenAtLine({
    root: vaultRoot,
    documentPath: document?.path,
    content: document?.content ?? '',
    viewMode,
    openNote: openVaultNote,
    editorRef: monacoEditorRef,
    previewRef: previewScrollRef,
  });
  // The note already open only moves to the line: the drawer gives way here too.
  const openAt = useCallback(
    (path: string, line?: number) => {
      closeDrawer();
      openAtLine(path, line);
    },
    [closeDrawer, openAtLine],
  );
  const copyBlockReference = async () => {
    const line = monacoEditorRef.current?.caretLine() ?? null;
    const text = document?.content;
    if (line === null || text === undefined || !vaultNotePath) return;
    const result = await blockReference(text, line, vaultNotePath);
    if (!result) {
      setNoticeMessage(dict.outline.referenceUnavailable);
      return;
    }
    if (result.text !== text) applyContent(result.text);
    await navigator.clipboard.writeText(result.reference).catch(() => undefined);
    setNoticeMessage(dict.outline.referenceCopied.replace('{{reference}}', result.reference));
  };
  const previewProperties: PreviewProperties | undefined = vaultTools
    ? {
        openTag,
        labels: {
          properties: dict.properties.pane,
          openTag: dict.tags.openTag,
          yes: dict.properties.yes,
          no: dict.properties.no,
        },
      }
    : undefined;
  const journal = useJournalTools({
    onJournalCreated: (path, date) => scriptEvents.current?.journalCreated(path, date),
    root: vaultRoot,
    indexKey: `${vaultRoot}:${vault.status.state}`,
    notePath: vaultNotePath,
    content: document?.content ?? '',
    applyContent: (next) => applyContent(next),
    openAt,
    openHostFile: openHostFile,
    openNote: links.openNote,
    createNote: links.createNote,
    notify: setNoticeMessage,
    editorRef: monacoEditorRef,
    properties: previewProperties,
    onShowView: () => {
      closeDrawer();
      setTagPage(null);
      graph.closeView();
      pdf.closeView();
      history.closeView();
    },
  });
  const graph = useGraphTools({
    root: vaultRoot,
    indexKey: `${vaultRoot}:${vault.status.state}`,
    notePath: vaultNotePath,
    openNote: links.openNote,
    notify: setNoticeMessage,
    onShowView: () => {
      closeDrawer();
      setTagPage(null);
      journal.closeView();
      pdf.closeView();
      history.closeView();
    },
  });
  const pdf = usePdfTools({
    root: vaultRoot,
    openNote: links.openNote,
    notify: setNoticeMessage,
    onShowView: () => {
      closeDrawer();
      setTagPage(null);
      journal.closeView();
      graph.closeView();
      history.closeView();
    },
  });
  pdfOpenRef.current = pdf.enabled ? pdf.open : null;
  const history = useHistoryTools({
    root: vaultRoot,
    notePath: vaultNotePath,
    openHostFile,
    closeTabs: documentTabs.handleCloseTabs,
    confirm,
    autoCommit: vaultRoot !== null && settings.vault.autoCommit.includes(vaultRoot),
    onAutoCommitChange: (allowed) => {
      if (vaultRoot === null) return;
      const others = settings.vault.autoCommit.filter((root) => root !== vaultRoot);
      void onUpdate({ vault: { ...settings.vault, autoCommit: allowed ? [...others, vaultRoot].slice(-64) : others } });
    },
    notify: setNoticeMessage,
    onShowView: () => {
      closeDrawer();
      setTagPage(null);
      journal.closeView();
      graph.closeView();
      pdf.closeView();
    },
  });
  const imports = useImportTools({ openVault: (root) => void vault.openPath(root) });
  const scripts = useScriptTools({
    root: vaultRoot,
    consents: settings.vault.scripts,
    onConsentsChange: (next) => void onUpdate({ vault: { ...settings.vault, scripts: next } }),
    locale: scriptLocale,
    notify: setNoticeMessage,
    openGuide: onOpenGuide,
    openNote: links.openNote,
  });
  scriptEvents.current = scripts;
  const queries = useQueryTools({
    root: vaultRoot,
    indexKey: `${vaultRoot}:${vault.status.state}`,
    notePath: vaultNotePath,
    content: document?.content ?? '',
    applyContent: (next) => applyContent(next),
    openAt,
    openNote: links.openNote,
    openHostFile: openHostFile,
    openDay: journal.openDay,
    notify: setNoticeMessage,
    taskActions: journal.taskActions,
  });
  useEffect(() => {
    onLiveQueries?.(queries.previewQueries);
  }, [onLiveQueries, queries.previewQueries]);
  // Once the workspace is gone, the guide's examples run on nothing.
  useEffect(() => () => onLiveQueries?.(undefined), [onLiveQueries]);
  const cards = useCardTools({
    root: vaultRoot,
    indexKey: `${vaultRoot}:${vault.status.state}`,
    notePath: vaultNotePath,
    content: document?.content ?? '',
    applyContent: (next) => applyContent(next),
    openAt,
    notify: setNoticeMessage,
    indexReady,
  });
  const canvas = useCanvasTools({
    root: vaultRoot,
    document: document ?? null,
    vaultPath: toVaultPath(document?.path, vaultRoot),
    onContentChange: (next) => handleContentChange(next),
    links: previewLinks.links,
    openNote: openVaultNote,
    openHostFile: openHostFile,
    createEntry: vault.createEntry,
    notify: setNoticeMessage,
  });
  const templates = useTemplateTools({
    root: vaultRoot,
    notePath: vaultNotePath,
    noteTitle: document?.title ?? '',
    content: document?.content ?? '',
    editorRef: monacoEditorRef,
    editorVisible: Boolean(document) && viewMode !== 'preview',
    openAt,
    notify: setNoticeMessage,
    snippets: settings.snippets,
    indexReady,
  });
  const { pickDate } = journal;
  const { pickTemplate } = templates;
  const slashMenu = useMemo(
    () =>
      outline.available
        ? { labels: dict.slash, formatting: dict.workspace.quickActions, pickDate, pickTemplate: pickTemplate ?? undefined }
        : null,
    [outline.available, dict, pickDate, pickTemplate],
  );
  const blocksRevision = useVaultRevision(outline.available, true);
  const transclusions = useMemo(
    () => (outline.available && vaultNotePath ? createTransclusionResolver(vaultNotePath) : null),
    // A new resolver (empty cache) for every vault change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [outline.available, vaultNotePath, blocksRevision],
  );
  const canvasLoader = useMemo(
    () => (canvasOn && vaultNotePath ? createCanvasLoader(vaultNotePath) : null),
    // A new loader for every vault change, like the embeds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canvasOn, vaultNotePath, blocksRevision],
  );
  const previewBlocks: PreviewBlocks | undefined =
    transclusions && vaultNotePath
      ? {
          load: transclusions,
          blockText: (id) => previewLinks.editorLinks?.blockText(id),
          revision: blocksRevision,
          trail: [`${vaultNotePath}#`],
          openNote: links.openNote,
          openBeside: inspectorLinks.openBeside,
          ...(canvasLoader ? { loadCanvas: canvasLoader } : {}),
          createNote: links.createNote,
          notify: setNoticeMessage,
          labels: dict.embeds,
        }
      : undefined;
  /** A note as the PDFs print it; `notePath` is null for a file outside the vault. */
  const printableNote = async (written: string, notePath: string | null) => {
    const active = notePath === vaultNotePath;
    const loader = active ? canvasLoader : canvasOn && notePath ? createCanvasLoader(notePath) : null;
    const resolver = active ? transclusions : outline.available && notePath ? createTransclusionResolver(notePath) : null;
    // Embedded canvases print as pictures, drawn by the export preview.
    const content = loader ? await printableCanvases(written, loader) : written;
    // The PDFs print embeds in full, block references as their text, queries as their results and cards as plain blocks.
    const withBlocks = resolver && notePath ? await printableBlocks(content, resolver, dict.embeds, notePath) : content;
    const withCards = cards.printable && notePath ? cards.printable(withBlocks) : withBlocks;
    return queries.printable && notePath ? await queries.printable(withCards) : withCards;
  };
  const book = useBookTools({
    root: vault.vault?.rootPath ?? null,
    vaultName: vault.vault?.name ?? null,
    printable: printableNote,
    onOpenExport,
  });
  const vaultExport = useVaultExportTools({
    root: vault.vault?.rootPath ?? null,
    vaultName: vault.vault?.name ?? null,
    printable: printableNote,
  });
  /** Runs an export of the vault's notes only from a complete index: before, links and embeds would be missing. */
  const whenIndexed = (run: () => void) => () => {
    if (indexReady) run();
    else setNoticeMessage(dict.palette.exportWhileIndexing);
  };
  const handleExport = async () => {
    const printable = await printableNote(document?.content ?? '', vaultNotePath);
    onOpenExport({
      title: resolveDocumentExportTitle(document) ?? '',
      content: await withNotePictures(
        printable,
        document?.path,
        vaultRoot !== null && vaultNotePath !== null ? { root: vaultRoot, notePath: vaultNotePath } : null,
      ),
      path: document?.path,
      noteLinks: links.notePath !== null,
    });
  };
  const exportDocument = vaultNotePath === null ? () => void handleExport() : whenIndexed(() => void handleExport());
  const exports = Object.fromEntries(
    Object.entries({ ...book.handlers, ...vaultExport.handlers }).map(([id, run]) => [id, whenIndexed(run)]),
  );
  const stepTab = (step: number) => {
    const index = tabs.findIndex((tab) => tab.id === activeTabId);
    const next = tabs[(Math.max(0, index) + step + tabs.length) % tabs.length];
    if (next) documentTabs.handleActivateTab(next.id);
  };
  // Every action of the app, by registry id (PLAN K3.1).
  const handlers: CommandHandlers = {
    ...(searchOn
      ? {
          'search.commands': () => openPalette('commands'),
          'search.notes': () => openPalette('notes'),
          'search.text': () => openPalette('search'),
          'search.replace': () => openPalette('search', true),
        }
      : {}),
    'file.new': opening.handleNewDocument,
    'file.open': () => void opening.handleOpenFile(),
    'file.save': () => void saveDocument('save'),
    'file.saveAs': () => void saveDocument('saveAs'),
    ...(canvasDocument ? {} : { 'file.export': exportDocument }),
    'tabs.next': () => stepTab(1),
    'tabs.previous': () => stepTab(-1),
    'tabs.close': () => {
      if (activeTabId) void documentTabs.handleCloseTab(activeTabId);
    },
    'view.write': () => handleViewModeChange('write'),
    'view.split': () => handleViewModeChange('split'),
    'view.preview': () => handleViewModeChange('preview'),
    'view.leftPanel': drawers.toggleLeft,
    'view.rightPanel': drawers.toggleRight,
    'view.quickActions': quickActions.toggleQuickActions,
    'view.immersive': toggleImmersive,
    ...(outline.available
      ? {
          'view.outline': outline.toggle,
          'vault.copyBlockReference': () => void copyBlockReference(),
        }
      : {}),
    ...Object.fromEntries(
      MARKDOWN_ACTION_SPECS.map((action) => [`insert.${action.id}`, () => quickActions.handleMarkdownAction(action.id)]),
    ),
    ...(vault.enabled
      ? {
          'vault.open': () => void vault.openWithDialog(),
          'vault.close': () => void vault.close(),
          'vault.rename': () => {
            if (links.notePath) setRenameTarget({ notePath: links.notePath });
          },
        }
      : {}),
    ...journal.handlers,
    ...graph.handlers,
    ...cards.handlers,
    ...canvas.handlers,
    ...history.handlers,
    ...templates.handlers,
    ...scripts.handlers,
    ...imports.handlers,
    ...exports,
    'app.guide': onOpenGuide,
    'app.settings': onOpenSettings,
    'app.about': onOpenInfo,
  };
  const registryCommands = availableCommands(dict, handlers, {
    document: Boolean(document),
    editor: Boolean(document) && viewMode !== 'preview',
    vault: vault.vault !== null,
    note: links.notePath !== null,
  });
  // The user's snippets sit at the end of the Insert commands.
  const lastInsert = registryCommands.map((command) => command.category).lastIndexOf('insert');
  const commands = [
    ...registryCommands.slice(0, lastInsert + 1),
    ...templates.snippetCommands,
    ...registryCommands.slice(lastInsert + 1),
    // Commands of the vault's scripts come last.
    ...scripts.commands,
  ];
  useCommandShortcuts(commands);
  const recentDocuments = useMemo(
    () =>
      settings.launcher.recentDocuments
        .filter((summary) => summary.id !== document?.id)
        .slice(0, 4),
    [document?.id, settings.launcher.recentDocuments],
  );

  const handleContentChange = (nextValue: string) => {
    // Same text as the open document: nothing was edited, nothing to save.
    documentTabs.editActiveTabDocument((current) =>
      nextValue === current.content
        ? current
        : {
            ...current,
            title: resolveDocumentDisplayTitle(nextValue, current.path, dict.workspace.untitledDocument),
            content: nextValue,
            snippet: canvasDocument ? '' : extractSnippet(nextValue),
            lastOpenedAt: new Date().toISOString(),
          },
    );
  };

  /** Writes an edit made outside the editor (Properties pane) as one undoable change. */
  const applyContent = (next: string) => {
    if (monacoEditorRef.current?.applyText(next)) return;
    handleContentChange(next);
  };
  const openPropertyLink = previewLinks.links
    ? (target: string) => previewLinks.links!.activate({ kind: 'wiki', ...parseWikiInner(target) }, { newPane: false })
    : undefined;

  return (
    <IndexReady.Provider value={indexReady}>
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
            onSelectRecent={openRecent}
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
            noteMenuEntries={history.menuEntries}
            onExport={canvasDocument ? undefined : exportDocument}
            onOpenGuide={onOpenGuide}
            onOpenPalette={searchOn ? () => openPalette('commands') : undefined}
            onOpenSettings={onOpenSettings}
            onOpenInfo={onOpenInfo}
            outlineToggle={
              outline.available ? { on: outline.on, label: dict.outline.toggle, onToggle: outline.toggle } : undefined
            }
          />
        </div>

        <div
          className={drawers.narrow ? 'workspace__body workspace__body--drawers' : 'workspace__body'}
        >
          {drawers.overlay && !immersive && (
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
                  onOpenFile={openHostFile}
                  onCreateFile={tree.handleCreateWorkspaceFile}
                  onCreateFolder={tree.handleCreateWorkspaceFolder}
                  tagsSection={
                    vaultTools ? (
                      <TagsSection tags={tagCounts} activeTag={tagPage} onOpenTag={showTag} />
                    ) : undefined
                  }
                  journalSection={journal.sidebar}
                  cardsSection={cards.sidebar}
                  onCreateCanvas={canvas.create}
                  onOpenPdf={pdf.enabled ? openHostFile : undefined}
                  onTrash={
                    history.trash
                      ? (hostPath) => {
                          const inVault = toVaultPath(hostPath, vaultRoot);
                          return inVault && history.trash ? history.trash(inVault) : Promise.resolve(false);
                        }
                      : undefined
                  }
                  trashSection={history.trashSection}
                  trashCount={history.trashCount}
                  graphLink={graph.sidebar}
                  viewsSection={queries.sidebar}
                  viewsCount={queries.views.length}
                  onOpenNoteAt={openAt}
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
                  onOpenFile={openHostFile}
                  onCreateFile={tree.handleCreateWorkspaceFile}
                  onCreateFolder={tree.handleCreateWorkspaceFolder}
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
            editorOutline={outline.source}
            editorSlash={slashMenu}
            editorBar={
              outline.on ? (
                <OutlineBar
                  zoom={outline.zoom}
                  looseText={outline.looseText}
                  labels={dict.outline}
                  onZoom={(line) => monacoEditorRef.current?.zoomOutline(line)}
                  onConvert={() => applyContent(convertToBlocks(document?.content ?? ''))}
                />
              ) : undefined
            }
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
            onCaretLineChange={vaultTools ? caret.set : undefined}
            previewProperties={previewProperties}
            previewBlocks={previewBlocks}
            editorTasks={journal.editorTasks}
            previewTasks={journal.previewTasks}
            previewQueries={queries.previewQueries}
            previewCards={cards.previewCards}
            previewAfter={journal.previewAfter}
            replacement={canvas.editor}
            overlay={
              // A tag page opened from a journal view is drawn over it; closing it goes back.
              tagPage ? (
                <TagPage
                  tag={tagPage}
                  tags={tagCounts}
                  onClose={() => setTagPage(null)}
                  onOpenTag={setTagPage}
                  onOpenNote={(path, line) => {
                    setTagPage(null);
                    openAt(path, line);
                  }}
                />
              ) : (
                (history.overlay ?? pdf.overlay ?? graph.overlay ?? journal.overlay)
              )
            }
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
                onSelectRecent={openRecent}
                propertiesPane={
                  vaultTools ? (
                    <PropertiesPanel
                      content={document ? document.content : null}
                      caret={caret}
                      catalog={catalog}
                      noteTitles={noteTitles}
                      onChange={applyContent}
                      onOpenLink={openPropertyLink}
                      onOpenTag={openTag}
                      onOpenNote={openVaultNote}
                      namespace={namespace}
                    />
                  ) : undefined
                }
                calendarPane={journal.calendarPane}
                graphPane={graph.graphPane}
                selection={inspectorLinks.selection}
                besidePane={
                  inspectorLinks.beside ? (
                    <NoteBeside
                      target={inspectorLinks.beside}
                      vaultRoot={vaultRoot}
                      openNote={links.openNote}
                      openBeside={inspectorLinks.openBeside}
                      openPdf={openPdfLink}
                      createNote={links.createNote}
                      notify={setNoticeMessage}
                      onClose={inspectorLinks.closeBeside}
                      properties={previewProperties}
                      blocks={previewBlocks}
                    />
                  ) : undefined
                }
                referencesPane={
                  links.enabled ? (
                    <BacklinksPanel
                      notePath={links.notePath}
                      backlinks={links.references.backlinks}
                      unlinked={links.references.unlinked}
                      loading={links.references.loading}
                      onOpenNote={links.openNote}
                      onLinkMention={(hit) => void links.linkMention(hit)}
                      blockId={inspectorLinks.blockId}
                      onShowAll={inspectorLinks.showAll}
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
        {scripts.overlay}
        {imports.overlay}
        {book.overlay}
        {vaultExport.overlay}
        {confirmElement}
        <NameDialog
          open={tree.creating.open}
          copy={
            tree.creating.kind === 'folder'
              ? {
                  title: dict.workspace.workspaceExplorer.newFolder,
                  label: dict.workspace.workspaceExplorer.newFolderPrompt,
                  error: dict.workspace.workspaceExplorer.createFolderError,
                  cancel: dict.workspace.workspaceExplorer.cancel,
                  create: dict.workspace.workspaceExplorer.create,
                }
              : {
                  title: dict.workspace.workspaceExplorer.newFile,
                  label: dict.workspace.workspaceExplorer.newFilePrompt,
                  error: dict.workspace.workspaceExplorer.createFileError,
                  cancel: dict.workspace.workspaceExplorer.cancel,
                  create: dict.workspace.workspaceExplorer.create,
                }
          }
          onClose={tree.closeCreating}
          onCreate={tree.createWorkspaceEntry}
        />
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
        {palette ? (
          <CommandPalette
            mode={palette.mode}
            replace={palette.replace}
            commands={commands}
            vaultOpen={vault.vault !== null}
            indexing={!indexReady}
            onModeChange={(mode) => setPalette((current) => ({ mode, replace: current?.replace ?? false }))}
            onReplaceChange={(replace) => setPalette((current) => (current ? { ...current, replace } : current))}
            onClose={closePalette}
            onOpenVault={() => void vault.openWithDialog()}
            onOpenNote={openAt}
            onCreateNote={links.root ? (name) => void links.createNote(name) : undefined}
            confirm={confirm}
            describeError={links.errorMessage}
          />
        ) : null}
        {journal.popover}
        {templates.dialog}
        {cards.dialog}
        {canvas.dialog}
        <LinkPreviewPopover
          hovered={previewLinks.hovered}
          onClose={() => previewLinks.links?.hover(null, null)}
        />
      </div>
    </IndexReady.Provider>
  );
}
