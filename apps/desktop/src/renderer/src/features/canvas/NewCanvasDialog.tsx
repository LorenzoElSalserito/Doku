import { useDict } from '../../i18n/I18nProvider.js';
import { NameDialog } from '../vault/NameDialog.js';

/** Asks the name of a new canvas, created at the top of the vault. */
export function NewCanvasDialog({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  /** Creates the canvas; a rejection keeps the dialog open with the error. */
  onCreate: (name: string) => Promise<void>;
}) {
  const copy = useDict().canvas;
  return (
    <NameDialog
      open={open}
      copy={{
        title: copy.newCanvas,
        label: copy.newCanvasPrompt,
        error: copy.createError,
        cancel: copy.cancel,
        create: copy.create,
      }}
      onClose={onClose}
      onCreate={onCreate}
    />
  );
}
