import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Button, Icon, ListRow, ProgressBar, Rail, RailHeader, RailSection } from '@doku/ui';
import type { DocumentSession, IndexStatus, WorkspaceNode } from '@doku/application';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import type { Dictionary } from '../../i18n/keys.js';
import { WorkspaceExplorer } from '../workspace/WorkspaceExplorer.js';
import { ExplorerSections } from '../workspace/WorkspaceSidePanels.js';
import type { VaultFailure, VaultState } from './useVault.js';
import { WarningsDialog } from './WarningsDialog.js';
import { NameDialog } from './NameDialog.js';

interface VaultSidebarProps {
  style: CSSProperties | undefined;
  vault: VaultState;
  document: DocumentSession | null;
  /** v1 explorer around the active file, shown while no vault is open. */
  workspaceTree: WorkspaceNode[] | null;
  onOpenFile: (path: string) => void;
  onCreateFile: () => void;
  onCreateFolder: () => void;
  /** Drag of a note onto a folder of the vault (PLAN K2.5); absent when links are off. */
  onMoveNote?: (filePath: string, folderPath: string | null) => void;
  /** "Tags" section under the files; absent when the `properties` flag is off. */
  tagsSection?: ReactNode;
  /** "Journal" section above the files; absent when the `journal` flag is off. */
  journalSection?: ReactNode;
  /** "Graph" row under the vault header; absent when the `graph` flag is off. */
  graphLink?: ReactNode;
  /** "Cards" section (flashcards due today); absent when the `cards` flag is off. */
  cardsSection?: ReactNode;
  /** "New canvas" among the file actions; absent when the `canvas` flag is off. */
  onCreateCanvas?: () => void;
  /** PDFs of the tree open in the viewer (host path); absent when the `pdf` flag is off. */
  onOpenPdf?: (path: string) => void;
  /** Delete on a file or folder of the tree moves it to the trash; absent when the `history` flag is off. */
  onTrash?: (path: string) => Promise<boolean>;
  /** "Trash" section at the bottom; absent when the `history` flag is off. */
  trashSection?: ReactNode;
  trashCount?: number;
  /** "Views" section (notes made of one query); absent when the `queries` flag is off. */
  viewsSection?: ReactNode;
  viewsCount?: number;
  /** Opens a vault note at a 0-based line (the list of notes with warnings). */
  onOpenNoteAt?: (path: string, line: number) => void;
}

const MAX_EMPTY_STATE_RECENTS = 3;
/** Minimum gap between two screen-reader progress announcements. */
const ANNOUNCE_EVERY_MS = 10_000;

/**
 * Left panel with the `vault` flag on (PLAN K1.4, DESIGN_BRIEF §9.1): one
 * rail with the vault header (counts, index status) and the "Files" section,
 * or, with no vault open, an empty state above the v1 explorer sections.
 */
export function VaultSidebar({
  style,
  vault,
  document,
  workspaceTree,
  onOpenFile,
  onCreateFile,
  onCreateFolder,
  onMoveNote,
  tagsSection,
  journalSection,
  graphLink,
  cardsSection,
  onCreateCanvas,
  onOpenPdf,
  onTrash,
  trashSection,
  trashCount,
  viewsSection,
  viewsCount,
  onOpenNoteAt,
}: VaultSidebarProps) {
  const dict = useDict();
  const announcement = useIndexAnnouncement(vault, dict);

  return (
    <aside
      className="workspace__panel workspace__panel--left"
      tabIndex={-1}
      style={style}
      aria-label={dict.workspace.leftPanelLabel}
    >
      {vault.vault ? (
        <VaultRail
          vault={vault}
          document={document}
          onOpenFile={onOpenFile}
          onMoveNote={onMoveNote}
          tagsSection={tagsSection}
          journalSection={journalSection}
          graphLink={graphLink}
          cardsSection={cardsSection}
          onCreateCanvas={onCreateCanvas}
          onOpenPdf={onOpenPdf}
          onTrash={onTrash}
          trashSection={trashSection}
          trashCount={trashCount}
          viewsSection={viewsSection}
          viewsCount={viewsCount}
          onOpenNoteAt={onOpenNoteAt}
        />
      ) : (
        <Rail className="workspace__panel-card--explorer">
          <VaultEmptyState vault={vault} />
          <ExplorerSections
            document={document}
            workspaceTree={workspaceTree}
            onOpenFile={onOpenFile}
            onCreateFile={onCreateFile}
            onCreateFolder={onCreateFolder}
          />
        </Rail>
      )}
      <div className="sr-only" aria-live="polite" data-testid="vault-announcer">
        {announcement}
      </div>
    </aside>
  );
}

function VaultEmptyState({ vault }: { vault: VaultState }) {
  const dict = useDict();
  const recents = vault.recents.slice(0, MAX_EMPTY_STATE_RECENTS);

  return (
    <section className="vault-empty" data-testid="vault-empty">
      <span className="vault-empty__icon" aria-hidden>
        <Icon name="journals" size={20} />
      </span>
      <h2 className="vault-empty__title">{dict.vault.empty.title}</h2>
      <p className="vault-empty__body">{dict.vault.empty.body}</p>
      {vault.failure && <VaultErrorBlock failure={vault.failure} vault={vault} />}
      <Button
        variant="primary"
        className="vault-empty__action"
        disabled={vault.opening}
        onClick={() => void vault.openWithDialog()}
      >
        {dict.vault.empty.action}
      </Button>
      {recents.length > 0 && (
        <div className="vault-empty__recents">
          <h3 className="vault-empty__recents-title">
            {dict.workspace.fileMenu.recentVaultsHeading}
          </h3>
          <ul className="vault-recent-list">
            {recents.map((item) => (
              <li key={item.rootPath}>
                <ListRow
                  icon="journals"
                  label={item.name}
                  title={item.rootPath}
                  disabled={vault.opening}
                  onClick={() => void vault.openPath(item.rootPath)}
                />
              </li>
            ))}
          </ul>
          {vault.recents.length > MAX_EMPTY_STATE_RECENTS && (
            <p className="workspace__panel-meta">{dict.vault.empty.moreRecent}</p>
          )}
        </div>
      )}
    </section>
  );
}

function VaultRail({
  vault,
  document,
  onOpenFile,
  onMoveNote,
  tagsSection,
  journalSection,
  graphLink,
  cardsSection,
  onCreateCanvas,
  onOpenPdf,
  onTrash,
  trashSection,
  trashCount,
  viewsSection,
  viewsCount,
  onOpenNoteAt,
}: {
  vault: VaultState;
  document: DocumentSession | null;
  onOpenFile: (path: string) => void;
  onMoveNote?: (filePath: string, folderPath: string | null) => void;
  tagsSection?: ReactNode;
  journalSection?: ReactNode;
  graphLink?: ReactNode;
  cardsSection?: ReactNode;
  onCreateCanvas?: () => void;
  onOpenPdf?: (path: string) => void;
  /** Delete on a file or folder of the tree moves it to the trash; absent when the `history` flag is off. */
  onTrash?: (path: string) => Promise<boolean>;
  /** "Trash" section at the bottom; absent when the `history` flag is off. */
  trashSection?: ReactNode;
  trashCount?: number;
  viewsSection?: ReactNode;
  viewsCount?: number;
  onOpenNoteAt?: (path: string, line: number) => void;
}) {
  const dict = useDict();
  const [warningsOpen, setWarningsOpen] = useState(false);
  const { language } = useI18n();
  const format = new Intl.NumberFormat(language);
  const { counts } = vault.status;
  const info = vault.vault!;

  // New file / New folder ask the name in a dialog (Electron has no window.prompt).
  // The kind stays while the dialog closes, so its title does not change on the way out.
  const [creating, setCreating] = useState(false);
  const [createKind, setCreateKind] = useState<'markdown' | 'directory'>('markdown');
  const startCreating = (kind: 'markdown' | 'directory') => {
    setCreateKind(kind);
    setCreating(true);
  };
  const explorerLabels = dict.workspace.workspaceExplorer;
  const folder = createKind === 'directory';
  const createEntry = async (name: string) => {
    const path = await vault.createEntry(name, createKind);
    setCreating(false);
    if (!folder) onOpenFile(path);
  };

  return (
    <Rail className="workspace__panel-card--explorer vault-card" data-testid="vault-card">
      <RailHeader icon="journals" title={info.name} titleHint={info.rootPath}>
        <dl className="vault-card__counts" aria-label={dict.vault.counts.label}>
          <div>
            <dt>{dict.vault.counts.notes}</dt>
            <dd data-testid="vault-count-notes">{format.format(counts.notes)}</dd>
          </div>
          <div>
            <dt>{dict.vault.counts.tags}</dt>
            <dd data-testid="vault-count-tags">{format.format(counts.tags)}</dd>
          </div>
          <div>
            <dt>{dict.vault.counts.openTasks}</dt>
            <dd data-testid="vault-count-tasks">{format.format(counts.openTasks)}</dd>
          </div>
          {counts.warnings > 0 && (
            <div className="vault-card__count--warning" title={dict.vault.counts.warningsHint}>
              <dt>
                <Icon name="exclamation-triangle" size={12} />
                {dict.vault.counts.warnings}
              </dt>
              <dd data-testid="vault-count-warnings">
                {onOpenNoteAt ? (
                  <button
                    type="button"
                    className="vault-card__warnings-button"
                    aria-label={dict.vault.warnings.open.replace('{{count}}', format.format(counts.warnings))}
                    onClick={() => setWarningsOpen(true)}
                  >
                    {format.format(counts.warnings)}
                  </button>
                ) : (
                  format.format(counts.warnings)
                )}
              </dd>
            </div>
          )}
        </dl>
        <IndexStatusRow status={vault.status} />
        {vault.failure && <VaultErrorBlock failure={vault.failure} vault={vault} />}
      </RailHeader>

      {graphLink ? <div className="vault-card__graph">{graphLink}</div> : null}

      {journalSection ? (
        <RailSection id="vault-journal" title={dict.journal.section} className="vault-journal">
          {journalSection}
        </RailSection>
      ) : null}

      {cardsSection ? (
        <RailSection id="vault-cards" title={dict.cards.section} className="vault-cards-section">
          {cardsSection}
        </RailSection>
      ) : null}

      {viewsSection ? (
        <RailSection id="vault-views" title={dict.queries.viewsTitle} count={viewsCount} className="vault-views">
          {viewsSection}
        </RailSection>
      ) : null}

      <RailSection id="vault-files" title={dict.vault.sections.files} grow>
        <WorkspaceExplorer
          nodes={vault.tree}
          activePath={document?.path}
          onOpenFile={onOpenFile}
          onCreateFile={() => startCreating('markdown')}
          onCreateFolder={() => startCreating('directory')}
          onMoveNote={onMoveNote}
          onCreateCanvas={onCreateCanvas}
          onOpenPdf={onOpenPdf}
          onTrash={onTrash}
        />
      </RailSection>

      {tagsSection ? (
        <RailSection id="vault-tags" title={dict.tags.section} count={counts.tags} className="vault-tags">
          {tagsSection}
        </RailSection>
      ) : null}
      {trashSection ? (
        <RailSection id="vault-trash" title={dict.trash.title} count={trashCount} className="vault-trash-section">
          {trashSection}
        </RailSection>
      ) : null}
      {onOpenNoteAt ? (
        <WarningsDialog open={warningsOpen} onClose={() => setWarningsOpen(false)} onOpenNote={onOpenNoteAt} />
      ) : null}
      <NameDialog
        open={creating}
        copy={{
          title: folder ? explorerLabels.newFolder : explorerLabels.newFile,
          label: folder ? explorerLabels.newFolderPrompt : explorerLabels.newFilePrompt,
          error: folder ? explorerLabels.createFolderError : explorerLabels.createFileError,
          cancel: explorerLabels.cancel,
          create: explorerLabels.create,
        }}
        onClose={() => setCreating(false)}
        onCreate={createEntry}
      />
    </Rail>
  );
}

function IndexStatusRow({ status }: { status: IndexStatus }) {
  const dict = useDict();
  const text = statusText(status, dict);
  if (!text) return null;
  const indexing = status.state === 'indexing';
  const icon =
    status.state === 'ready'
      ? 'check-circle'
      : status.state === 'error'
        ? 'exclamation-circle'
        : 'arrow-repeat';

  return (
    <div className={`vault-status vault-status--${status.state}`} data-testid="vault-index-status">
      <Icon name={icon} size={14} className="vault-status__icon" />
      <span className="vault-status__text">{text}</span>
      {indexing && (
        <ProgressBar
          className="vault-progress"
          value={status.indexedNotes}
          max={status.totalNotes}
          valueText={text}
        />
      )}
    </div>
  );
}

function VaultErrorBlock({ failure, vault }: { failure: VaultFailure; vault: VaultState }) {
  const dict = useDict();
  const message = dict.vault.errors[failure.code].replace('{{name}}', failure.name ?? '');
  const rootPath = failure.rootPath;

  return (
    <div className="vault-error" role="alert" data-testid="vault-error">
      <p className="vault-error__title">{dict.vault.errors.title}</p>
      <p className="vault-error__body">{message}</p>
      {rootPath && (
        <div className="vault-error__actions">
          <Button size="sm" variant="secondary" onClick={() => void vault.openPath(rootPath)}>
            {dict.vault.errors.retry}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => vault.removeRecent(rootPath)}>
            {dict.vault.errors.removeRecent}
          </Button>
        </div>
      )}
    </div>
  );
}

function statusText(status: IndexStatus, dict: Dictionary): string | null {
  switch (status.state) {
    case 'loading-cache':
      return dict.vault.index.reconciling;
    case 'indexing':
      return status.totalNotes > 0
        ? dict.vault.index.indexing
            .replace('{{indexed}}', String(status.indexedNotes))
            .replace('{{total}}', String(status.totalNotes))
        : dict.vault.index.indexingUnknown;
    case 'ready':
      return dict.vault.index.ready;
    case 'error':
      return dict.vault.errors[status.error ?? 'index-failed'];
    default:
      return null;
  }
}

/** Polite announcements: start, at most one every 10 s, and completion. */
function useIndexAnnouncement(vault: VaultState, dict: Dictionary): string {
  const [text, setText] = useState('');
  const lastAt = useRef(0);
  const previousState = useRef(vault.status.state);
  const openedName = vault.vault?.name;

  useEffect(() => {
    if (openedName) setText(dict.vault.announce.opened.replace('{{name}}', openedName));
  }, [openedName, dict]);

  useEffect(() => {
    const { state } = vault.status;
    const now = Date.now();
    if (state === 'ready' && previousState.current !== 'ready') {
      setText(
        dict.vault.index.readyAnnouncement.replace('{{count}}', String(vault.status.counts.notes)),
      );
    } else if (state === 'indexing' && now - lastAt.current >= ANNOUNCE_EVERY_MS) {
      lastAt.current = now;
      setText(statusText(vault.status, dict) ?? '');
    }
    previousState.current = state;
  }, [vault.status, dict]);

  return text;
}
