import { commandShortcut } from '@doku/application';
import { Icon, IconButton, Menu, SegmentedControl, type MenuEntry, type SegmentedOption } from '@doku/ui';
import type { DocumentSummary, Settings } from '@doku/application';
import { useDict } from '../../i18n/I18nProvider.js';
import { DocumentTabs } from './DocumentTabs.js';
import { FileMenu, type FileMenuVaultSection } from './FileMenu.js';
import type { SaveState, ViewMode, WorkspaceDocumentTab } from './workspaceTypes.js';
import { statusLabel } from './workspaceDocuments.js';
import { useMediaQuery } from './hooks/useMediaQuery.js';
import {
  ExportIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PreviewModeIcon,
  QuickActionsIcon,
  SaveStateIcon,
  SplitModeIcon,
  WriteModeIcon,
} from './WorkspaceIcons.js';

/** Below this width the open tab would have no room for its name. */
const COMPACT_HEADER_QUERY = '(max-width: 860px)';

interface WorkspaceHeaderProps {
  recents: DocumentSummary[];
  /** Vault entries of the File menu; undefined while the `vault` flag is off. */
  vaultMenu?: FileMenuVaultSection;
  tabs: WorkspaceDocumentTab[];
  activeTabId: string | null;
  layout: Settings['workspace'];
  quickActionsVisible: boolean;
  viewMode: ViewMode;
  saveState: SaveState;
  onNewDocument: () => void;
  onOpenFile: () => void;
  onSelectRecent: (summary: DocumentSummary) => void;
  onActivateTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onReorderTabs: (fromId: string, toId: string) => void;
  onReopenTabFromDisk: (tabId: string) => void;
  onToggleLeft: () => void;
  onToggleQuickActions: () => void;
  onToggleRight: () => void;
  onViewModeChange: (mode: ViewMode) => void;
  onSave: () => void;
  onSaveAs: () => void;
  /** Extra entries for the open note (history, trash), after Save as. */
  noteMenuEntries?: MenuEntry[];
  /** PDF export; absent for a canvas, which saves itself as an image from its own toolbar. */
  onExport?: () => void;
  onOpenGuide: () => void;
  /** Opens the command palette; absent while the `search` feature is off. */
  onOpenPalette?: () => void;
  onOpenSettings: () => void;
  onOpenInfo: () => void;
  /** Outline mode switch of the open note; absent outside a vault note. */
  outlineToggle?: { on: boolean; label: string; onToggle: () => void };
}

/**
 * Top bar in three zones: [File][tabs] · [panels][view][export] ·
 * [save state][More: save, save as, guide, preferences, about]. In a narrow
 * window quick actions, outline and export move into More.
 */
export function WorkspaceHeader({
  recents,
  vaultMenu,
  tabs,
  activeTabId,
  layout,
  quickActionsVisible,
  viewMode,
  saveState,
  onNewDocument,
  onOpenFile,
  onSelectRecent,
  onActivateTab,
  onCloseTab,
  onReorderTabs,
  onReopenTabFromDisk,
  onToggleLeft,
  onToggleQuickActions,
  onToggleRight,
  onViewModeChange,
  onSave,
  onSaveAs,
  noteMenuEntries = [],
  onExport,
  onOpenGuide,
  onOpenPalette,
  onOpenSettings,
  onOpenInfo,
  outlineToggle,
}: WorkspaceHeaderProps) {
  const dict = useDict();
  // The open tab stays readable: what the menu can hold leaves the bar.
  const compact = useMediaQuery(COMPACT_HEADER_QUERY);
  const quickActionsLabel = quickActionsVisible
    ? dict.workspace.quickActions.toggleHide
    : dict.workspace.quickActions.toggleShow;
  const compactEntries: MenuEntry[] = [
    { kind: 'item', key: 'quick-actions', label: quickActionsLabel, icon: 'magic', onSelect: onToggleQuickActions },
    ...(outlineToggle
      ? [{
          kind: 'item' as const,
          key: 'outline',
          label: outlineToggle.label,
          icon: 'list-nested' as const,
          shortcut: commandShortcut('view.outline'),
          checked: outlineToggle.on,
          onSelect: outlineToggle.onToggle,
        }]
      : []),
    ...(onExport
      ? [{ kind: 'item' as const, key: 'export', label: dict.workspace.export, icon: 'file-earmark-pdf' as const, onSelect: onExport }]
      : []),
    { kind: 'separator', key: 'sep-compact' },
  ];

  const viewOptions: SegmentedOption<ViewMode>[] = [
    {
      value: 'write',
      label: <WriteModeIcon />,
      ariaLabel: dict.workspace.writeMode,
      title: dict.workspace.writeMode,
    },
    {
      value: 'preview',
      label: <PreviewModeIcon />,
      ariaLabel: dict.workspace.previewMode,
      title: dict.workspace.previewMode,
    },
    {
      value: 'split',
      label: <SplitModeIcon />,
      ariaLabel: dict.workspace.splitMode,
      title: dict.workspace.splitMode,
    },
  ];

  return (
    <header className="workspace__header">
      <FileMenu
        labels={dict.workspace.fileMenu}
        recents={recents}
        onNew={onNewDocument}
        onOpen={onOpenFile}
        onSelectRecent={onSelectRecent}
        vault={vaultMenu}
      />

      <div className="workspace__header-tabs">
        <DocumentTabs
          tabs={tabs}
          activeTabId={activeTabId}
          labels={dict.workspace.tabs}
          onActivate={onActivateTab}
          onClose={onCloseTab}
          onReorder={onReorderTabs}
          onReopenFromDisk={onReopenTabFromDisk}
        />
      </div>

      <div className="workspace__header-side">
        <div className="workspace__header-actions">
          <div className="workspace__action-group workspace__action-group--panels">
            <IconButton
              label={
                layout.leftPanelCollapsed
                  ? dict.workspace.leftPanelToggleExpand
                  : dict.workspace.leftPanelToggleCollapse
              }
              aria-expanded={!layout.leftPanelCollapsed}
              onClick={onToggleLeft}
            >
              <PanelLeftIcon />
            </IconButton>
            {compact ? null : (
              <IconButton
                label={quickActionsLabel}
                aria-pressed={quickActionsVisible}
                onClick={onToggleQuickActions}
              >
                <QuickActionsIcon />
              </IconButton>
            )}
            <IconButton
              label={
                layout.rightPanelCollapsed
                  ? dict.workspace.rightPanelToggleExpand
                  : dict.workspace.rightPanelToggleCollapse
              }
              aria-expanded={!layout.rightPanelCollapsed}
              onClick={onToggleRight}
            >
              <PanelRightIcon />
            </IconButton>
          </div>

          <div className="workspace__action-group workspace__action-group--view">
            <SegmentedControl
              value={viewMode}
              options={viewOptions}
              onChange={onViewModeChange}
              ariaLabel={dict.workspace.previewEyebrow}
              idPrefix="workspace-mode"
            />
            {outlineToggle && !compact ? (
              <IconButton
                label={outlineToggle.label}
                shortcut={commandShortcut('view.outline')}
                aria-pressed={outlineToggle.on}
                className="workspace__outline-toggle"
                onClick={outlineToggle.onToggle}
              >
                <Icon name="list-nested" size={16} />
              </IconButton>
            ) : null}
          </div>

          <div className="workspace__action-group workspace__action-group--primary">
            {onOpenPalette ? (
              <IconButton
                label={dict.commands.labels['search.commands']}
                shortcut={commandShortcut('search.commands')}
                onClick={onOpenPalette}
              >
                <Icon name="search" size={16} />
              </IconButton>
            ) : null}
            {onExport && !compact ? (
              <IconButton label={dict.workspace.export} onClick={onExport}>
                <ExportIcon />
              </IconButton>
            ) : null}
          </div>
        </div>

        <span
          className={`workspace__save-indicator workspace__save-indicator--${saveState}`}
          role="status"
          aria-live="polite"
          aria-label={statusLabel(saveState, dict.workspace)}
          title={statusLabel(saveState, dict.workspace)}
        >
          <SaveStateIcon state={saveState} />
        </span>
        <Menu
          label={dict.workspace.moreActions}
          trigger={<Icon name="three-dots" size={17} />}
          iconOnly
          align="end"
          className="workspace__more"
          entries={[
            ...(compact ? compactEntries : []),
            { kind: 'item', key: 'save', label: dict.workspace.save, icon: 'floppy', shortcut: commandShortcut('file.save'), onSelect: onSave },
            {
              kind: 'item',
              key: 'save-as',
              label: dict.workspace.saveAs,
              icon: 'copy',
              shortcut: commandShortcut('file.saveAs'),
              onSelect: onSaveAs,
            },
            ...(noteMenuEntries.length > 0 ? [{ kind: 'separator' as const, key: 'sep-note' }, ...noteMenuEntries] : []),
            { kind: 'separator', key: 'sep' },
            { kind: 'item', key: 'guide', label: dict.workspace.guide, icon: 'book', shortcut: commandShortcut('app.guide'), onSelect: onOpenGuide },
            {
              kind: 'item',
              key: 'settings',
              label: dict.workspace.settings,
              icon: 'gear',
              shortcut: commandShortcut('app.settings'),
              onSelect: onOpenSettings,
            },
            { kind: 'item', key: 'info', label: dict.workspace.info, icon: 'info-circle', onSelect: onOpenInfo },
          ]}
        />
      </div>
    </header>
  );
}
