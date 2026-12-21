import { useEffect, useState } from 'react';
import { Button, Dialog, Icon } from '@doku/ui';
import type { NoteWarning } from '@doku/application';
import { useDict } from '../../i18n/I18nProvider.js';

interface WarningsDialogProps {
  open: boolean;
  onClose: () => void;
  /** Opens the note at the 0-based line of the warning. */
  onOpenNote: (path: string, line: number) => void;
}

/**
 * Notes indexed with a warning (malformed front matter), one row per
 * problem, each opening the note at the line to fix.
 */
export function WarningsDialog({ open, onClose, onOpenNote }: WarningsDialogProps) {
  const copy = useDict().vault.warnings;
  const [warnings, setWarnings] = useState<NoteWarning[] | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setWarnings(null);
    window.doku.index
      .warnings()
      .then((next) => {
        if (!cancelled) setWarnings(next);
      })
      .catch(() => {
        if (!cancelled) setWarnings([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={copy.title}
      subtitle={copy.body}
      className="warnings-dialog"
      footer={
        <Button variant="secondary" onClick={onClose}>
          {copy.close}
        </Button>
      }
    >
      {warnings === null ? (
        <p className="workspace__panel-meta">{copy.loading}</p>
      ) : warnings.length === 0 ? (
        <p className="workspace__panel-meta">{copy.empty}</p>
      ) : (
        <ul className="warnings-dialog__list">
          {warnings.map((warning) => (
            <li key={`${warning.path}:${warning.line}`}>
              <button
                type="button"
                className="warnings-dialog__row"
                onClick={() => {
                  onClose();
                  onOpenNote(warning.path, warning.line);
                }}
              >
                <Icon name="exclamation-triangle" size={14} />
                <span className="warnings-dialog__title">{warning.title}</span>
                <span className="warnings-dialog__meta">
                  {(copy.codes[warning.code as keyof typeof copy.codes] ?? copy.codes['frontmatter-malformed']) +
                    ' · ' +
                    copy.line.replace('{{line}}', String(warning.line + 1))}
                </span>
                <span className="warnings-dialog__path">{warning.path}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
