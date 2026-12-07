import { Button, IconButton, Input, Popover, Toolbar, usePopover } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { ContentColorsControl } from './ContentColorsControl.js';
import { MARKDOWN_ACTION_SPECS } from './markdownActions.js';
import type { QuickActionsControls } from './hooks/useQuickActions.js';
import type { ViewMode } from './workspaceTypes.js';
import { MarkdownActionIcon, TableIcon } from './WorkspaceIcons.js';

interface QuickActionsBarProps {
  viewMode: ViewMode;
  controls: QuickActionsControls;
}

/**
 * Formatting toolbar at the top of the editor card (one tab stop, arrows move
 * between tools). In Preview only the content colours stay: there is no text
 * to format, but the colours still apply to the page.
 */
export function QuickActionsBar({ viewMode, controls }: QuickActionsBarProps) {
  const dict = useDict();
  const labels = dict.workspace.quickActions;
  const writable = viewMode !== 'preview';

  return (
    <Toolbar label={labels.barLabel} className="workspace__quick-actions">
      {writable &&
        MARKDOWN_ACTION_SPECS.map((action) => (
          <IconButton
            key={action.id}
            size="sm"
            label={action.label(labels)}
            onClick={() => controls.handleMarkdownAction(action.id)}
          >
            <MarkdownActionIcon actionId={action.id} />
          </IconButton>
        ))}
      {writable && <TableInserter controls={controls} />}
      <span className="workspace__quick-actions-spacer" aria-hidden="true" />
      <ContentColorsControl
        labels={dict.workspace.contentColors}
        colors={controls.contentColors}
        onChange={controls.handleContentColorsChange}
      />
    </Toolbar>
  );
}

function TableInserter({ controls }: { controls: QuickActionsControls }) {
  const labels = useDict().workspace.quickActions;
  const popover = usePopover();

  return (
    <div className="workspace__table-inserter" ref={popover.containerRef}>
      <IconButton
        ref={popover.triggerRef}
        size="sm"
        label={labels.tableButton}
        aria-haspopup="dialog"
        aria-expanded={popover.open}
        aria-controls={popover.open ? popover.panelId : undefined}
        onClick={popover.toggle}
      >
        <TableIcon />
      </IconButton>
      <Popover controller={popover} label={labels.tableButton} className="workspace__table-popover">
        <form
          className="workspace__table-form"
          onSubmit={(event) => {
            event.preventDefault();
            controls.handleInsertTable();
            popover.close({ restoreFocus: true });
          }}
        >
          <label className="workspace__table-field">
            <span>{labels.tableRows}</span>
            <Input
              type="number"
              min={1}
              max={12}
              value={controls.tableRows}
              data-dialog-autofocus
              onChange={(event) => controls.setTableRows(event.target.value)}
            />
          </label>
          <label className="workspace__table-field">
            <span>{labels.tableColumns}</span>
            <Input
              type="number"
              min={1}
              max={8}
              value={controls.tableColumns}
              onChange={(event) => controls.setTableColumns(event.target.value)}
            />
          </label>
          <Button type="submit" variant="primary" size="sm">
            {labels.tableInsert}
          </Button>
        </form>
      </Popover>
    </div>
  );
}
