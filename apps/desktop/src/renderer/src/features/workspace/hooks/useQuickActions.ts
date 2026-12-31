import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type MutableRefObject,
} from 'react';
import type { ContentColors, Settings, SettingsPatch } from '@doku/application';
import { DOCUMENT_PAGES, contentColorVariables, contentPalette, customThemeVariables, useTheme } from '@doku/ui';
import type { MonacoEditorHandle } from '../MonacoEditor.js';
import { MARKDOWN_ACTION_SPECS, buildMarkdownTable } from '../markdownActions.js';
import type { ViewMode } from '../workspaceTypes.js';
import { logWorkspaceEvent } from '../workspaceDocuments.js';

interface QuickActionsOptions {
  settings: Settings;
  viewMode: ViewMode;
  /** The Preview page shows its dark sheet. */
  previewInverted: boolean;
  onUpdate: (patch: SettingsPatch) => Promise<void>;
  monacoEditorRef: MutableRefObject<MonacoEditorHandle | null>;
}

/**
 * Owns: the quick actions bar (visibility, Markdown actions, table size) and
 * the content colours applied to the preview.
 * Exposes: the bar state, its handlers and the preview colour style.
 * Does not: edit text itself; it goes through the editor imperative handle.
 */
export function useQuickActions({
  settings,
  viewMode,
  previewInverted,
  onUpdate,
  monacoEditorRef,
}: QuickActionsOptions) {
  const { resolved: appTheme } = useTheme();
  const [quickActionsVisible, setQuickActionsVisible] = useState(
    settings.workspaceQuickActionsVisible,
  );
  const [contentColors, setContentColors] = useState<ContentColors>(settings.contentColors);
  const [tableRows, setTableRows] = useState('2');
  const [tableColumns, setTableColumns] = useState('3');

  useEffect(() => {
    setQuickActionsVisible(settings.workspaceQuickActionsVisible);
  }, [settings.workspaceQuickActionsVisible]);

  useEffect(() => {
    setContentColors(settings.contentColors);
  }, [settings.contentColors]);

  const toggleQuickActions = useCallback(() => {
    const nextVisible = !quickActionsVisible;
    setQuickActionsVisible(nextVisible);
    logWorkspaceEvent('workspace-quick-actions-toggled', { visible: nextVisible });
    void onUpdate({ workspaceQuickActionsVisible: nextVisible });
  }, [onUpdate, quickActionsVisible]);

  const handleContentColorsChange = useCallback(
    (next: ContentColors) => {
      setContentColors(next);
      logWorkspaceEvent('workspace-content-colors-changed', {
        ...next,
      });
      void onUpdate({ contentColors: next });
    },
    [onUpdate],
  );

  const contentColorStyle = useMemo<CSSProperties>(() => {
    const dark = viewMode === 'preview' ? previewInverted : appTheme === 'dark';
    const page = DOCUMENT_PAGES[dark ? 'dark' : 'light'];
    // Split sits on the surfaces of a custom theme; the Preview sheet never does.
    const custom = settings.theme === 'custom' && viewMode !== 'preview' ? customThemeVariables(settings.customTheme) : null;
    const backgrounds = custom
      ? (['--color-base', '--color-surface', '--color-elevated', '--color-doc-quote', '--color-doc-table-head'] as const).map((name) => custom[name])
      : page.backgrounds;
    return contentColorVariables(contentPalette(contentColors, { ...page, backgrounds })) as CSSProperties;
  }, [appTheme, contentColors, previewInverted, settings.customTheme, settings.theme, viewMode]);

  const handleMarkdownAction = useCallback(
    (actionId: (typeof MARKDOWN_ACTION_SPECS)[number]['id']) => {
      if (viewMode === 'preview') {
        return;
      }

      const action = MARKDOWN_ACTION_SPECS.find((item) => item.id === actionId);
      if (!action) {
        return;
      }

      if (action.kind === 'surround') {
        logWorkspaceEvent('markdown-action-used', { actionId });
        monacoEditorRef.current?.surroundSelection({
          before: action.before ?? '',
          after: action.after ?? '',
          placeholder: action.placeholder ?? '',
        });
        return;
      }

      logWorkspaceEvent('markdown-action-used', { actionId });
      monacoEditorRef.current?.replaceSelection(action.text ?? '', {
        selectionStartOffset: action.selectionStartOffset,
        selectionEndOffset: action.selectionEndOffset,
      });
    },
    [monacoEditorRef, viewMode],
  );

  const handleInsertTable = useCallback(() => {
    if (viewMode === 'preview') {
      return;
    }

    const rows = Number.parseInt(tableRows, 10);
    const columns = Number.parseInt(tableColumns, 10);
    const snippet = buildMarkdownTable(
      Number.isFinite(rows) ? rows : 2,
      Number.isFinite(columns) ? columns : 3,
    );
    logWorkspaceEvent('markdown-table-inserted', { rows, columns });
    monacoEditorRef.current?.replaceSelection(snippet, {
      selectionStartOffset: 2,
      selectionEndOffset: 10,
    });
  }, [monacoEditorRef, tableColumns, tableRows, viewMode]);

  return {
    quickActionsVisible,
    toggleQuickActions,
    contentColors,
    contentColorStyle,
    handleContentColorsChange,
    handleMarkdownAction,
    handleInsertTable,
    tableRows,
    tableColumns,
    setTableRows,
    setTableColumns,
  };
}

export type QuickActionsControls = ReturnType<typeof useQuickActions>;
