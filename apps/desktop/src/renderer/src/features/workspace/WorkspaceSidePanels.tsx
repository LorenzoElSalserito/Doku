import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { ListRow, RailHeader, RailSection, Rail } from '@doku/ui';
import type { DocumentSession, DocumentSummary, WorkspaceNode } from '@doku/application';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { WorkspaceExplorer } from './WorkspaceExplorer.js';
import type { SaveState, ViewMode } from './workspaceTypes.js';
import {
  basenameOf,
  countWords,
  dirnameOf,
  formatTimestamp,
  statusLabel,
  stripMarkdown,
  viewModeLabel,
} from './workspaceDocuments.js';
import { SaveStateIcon } from './WorkspaceIcons.js';
import { Inspector, type InspectorSelection } from './Inspector.js';

interface ExplorerPanelProps {
  style: CSSProperties | undefined;
  document: DocumentSession | null;
  workspaceTree: WorkspaceNode[] | null;
  onOpenFile: (path: string) => void;
  onCreateFile: () => void;
  onCreateFolder: () => void;
}

/** Left panel: the folder of the active file, or a hint for unsaved drafts. */
export function ExplorerPanel({ style, ...sections }: ExplorerPanelProps) {
  const dict = useDict();

  return (
    <aside
      className="workspace__panel workspace__panel--left"
      tabIndex={-1}
      style={style}
      aria-label={dict.workspace.leftPanelLabel}
    >
      <Rail className="workspace__panel-card--explorer">
        <ExplorerSections {...sections} />
      </Rail>
    </aside>
  );
}

/** The v1 explorer: folder header and "Files" section, also under the vault empty state (K1). */
export function ExplorerSections({
  document,
  workspaceTree,
  onOpenFile,
  onCreateFile,
  onCreateFolder,
}: Omit<ExplorerPanelProps, 'style'>) {
  const dict = useDict();
  const folder = document?.path ? dirnameOf(document.path) : null;

  return (
    <>
      <RailHeader
        icon="folder2-open"
        title={(folder && basenameOf(folder)) || dict.workspace.workspaceExplorer.title}
        titleHint={folder ?? undefined}
      />
      <RailSection id="explorer-files" title={dict.vault.sections.files} grow>
        {document?.path ? (
          <WorkspaceExplorer
            nodes={workspaceTree ?? []}
            unreadable={workspaceTree === null}
            activePath={document.path}
            onOpenFile={onOpenFile}
            onCreateFile={onCreateFile}
            onCreateFolder={onCreateFolder}
          />
        ) : (
          <p className="workspace__panel-meta">{dict.workspace.workspaceExplorer.draftHint}</p>
        )}
      </RailSection>
    </>
  );
}

interface DocumentInfoPanelProps {
  style: CSSProperties | undefined;
  document: DocumentSession | null;
  recentDocuments: DocumentSummary[];
  saveState: SaveState;
  errorMessage: string | null;
  viewMode: ViewMode;
  onSelectRecent: (summary: DocumentSummary) => void;
  /** Properties pane, present when the `properties` flag is on. */
  propertiesPane?: ReactNode;
  /** References pane (PLAN K2.4), present when the `links` flag is on and a vault is open. */
  referencesPane?: ReactNode;
  /** Calendar pane (journal), present when the `journal` flag is on and a vault is open. */
  calendarPane?: ReactNode;
  /** Local graph of the note (`graph` flag, open vault). */
  graphPane?: ReactNode;
  /** The note read beside this one, while there is one. */
  besidePane?: ReactNode;
  /** Which pane shows, when something outside the Inspector can open one. */
  selection?: InspectorSelection;
}

/**
 * Right panel, the Inspector: facts about the open document and recent
 * documents, plus the Properties and References panes behind their flags;
 * `Inspector` shows the pane switcher once there are two.
 */
export function DocumentInfoPanel({
  style,
  document,
  recentDocuments,
  saveState,
  errorMessage,
  viewMode,
  onSelectRecent,
  propertiesPane,
  referencesPane,
  calendarPane,
  graphPane,
  besidePane,
  selection,
}: DocumentInfoPanelProps) {
  const { dict, language } = useI18n();
  const labels = dict.workspace;
  const previewContent = document?.content ?? '';
  const words = useMemo(() => countWords(previewContent), [previewContent]);
  const characters = previewContent.length;
  const timestamp = (value: string | null | undefined) =>
    value ? formatTimestamp(value, language) : labels.autosaveLabel;

  const documentPane = (
    <>
      <RailSection id="inspector-document" title={labels.inspector.document}>
        <dl className="inspector-facts">
          <div className="inspector-facts__row workspace__metric">
            <dt>{labels.wordCountLabel}</dt>
            <dd>{words.toLocaleString(language)}</dd>
          </div>
          <div className="inspector-facts__row workspace__metric">
            <dt>{labels.charCountLabel}</dt>
            <dd>{characters.toLocaleString(language)}</dd>
          </div>
          <div className="inspector-facts__row workspace__session-row">
            <dt>{labels.savedAtLabel}</dt>
            <dd>{timestamp(document?.lastSavedAt)}</dd>
          </div>
          <div className="inspector-facts__row workspace__session-row">
            <dt>{labels.sessionUpdatedLabel}</dt>
            <dd>{timestamp(document?.lastOpenedAt)}</dd>
          </div>
          <div className="inspector-facts__row workspace__session-row">
            <dt>{labels.sessionViewModeLabel}</dt>
            <dd>{viewModeLabel(viewMode, labels)}</dd>
          </div>
          <div className="inspector-facts__row workspace__session-row">
            <dt>{labels.sessionStorageLabel}</dt>
            <dd>
              {document?.kind === 'file' ? labels.sessionStorageFile : labels.sessionStorageDraft}
            </dd>
          </div>
        </dl>
        <p className="inspector-status">
          <span
            className={`workspace__session-status workspace__session-status--${saveState}`}
            aria-hidden="true"
          >
            <SaveStateIcon state={saveState} />
          </span>
          <span
            className={`workspace__session-note${errorMessage ? ' workspace__session-note--error' : ''}`}
          >
            {errorMessage ?? statusLabel(saveState, labels)}
          </span>
        </p>
      </RailSection>
      <RailSection id="inspector-recent" title={labels.recentDocumentsTitle}>
        {recentDocuments.length > 0 ? (
          <ul className="inspector-recent">
            {recentDocuments.map((summary) => (
              <li key={summary.id}>
                <ListRow
                  className="workspace__recent-item"
                  icon="file-earmark-text"
                  label={summary.title}
                  meta={
                    stripMarkdown(summary.snippet) ||
                    formatTimestamp(summary.lastOpenedAt, language)
                  }
                  title={summary.path ?? summary.title}
                  onClick={() => onSelectRecent(summary)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="workspace__panel-meta">{labels.fileMenu.recentEmpty}</p>
        )}
      </RailSection>
    </>
  );

  return (
    <aside
      className="workspace__panel workspace__panel--right"
      tabIndex={-1}
      style={style}
      aria-label={labels.rightPanelLabel}
    >
      <Inspector
        label={labels.inspector.label}
        selection={selection}
        panes={[
          {
            id: 'document',
            label: labels.inspector.document,
            icon: 'file-earmark-text',
            content: documentPane,
          },
          ...(propertiesPane
            ? [
                {
                  id: 'properties',
                  label: dict.properties.pane,
                  icon: 'card-list' as const,
                  content: propertiesPane,
                },
              ]
            : []),
          ...(referencesPane
            ? [
                {
                  id: 'references',
                  label: dict.links.pane,
                  icon: 'link-45deg' as const,
                  content: referencesPane,
                },
              ]
            : []),
          ...(besidePane
            ? [
                {
                  id: 'beside',
                  label: dict.links.beside.pane,
                  icon: 'layout-sidebar-reverse' as const,
                  content: besidePane,
                  transient: true,
                },
              ]
            : []),
          ...(graphPane
            ? [
                {
                  id: 'graph',
                  label: dict.graph.local.pane,
                  icon: 'diagram-3' as const,
                  content: graphPane,
                },
              ]
            : []),
          ...(calendarPane
            ? [
                {
                  id: 'calendar',
                  label: dict.journal.calendar,
                  icon: 'calendar3' as const,
                  content: calendarPane,
                },
              ]
            : []),
        ]}
      />
    </aside>
  );
}
