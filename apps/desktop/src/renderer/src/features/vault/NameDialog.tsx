import { useId, useState } from 'react';
import { Button, Dialog, Input } from '@doku/ui';

export interface NameDialogCopy {
  title: string;
  /** The label of the name field. */
  label: string;
  /** Shown under the field when `onCreate` rejects. */
  error: string;
  cancel: string;
  create: string;
}

/**
 * Asks the name of something to create (a note, a folder, a canvas), in place
 * of `window.prompt`, which Electron does not have.
 */
export function NameDialog({
  open,
  copy,
  onClose,
  onCreate,
}: {
  open: boolean;
  copy: NameDialogCopy;
  onClose: () => void;
  /** Creates the entry; a rejection keeps the dialog open with the error. */
  onCreate: (name: string) => Promise<void>;
}) {
  const nameId = useId();
  const errorId = useId();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  // Opening starts afresh in the same render, not one frame later: a name typed
  // and confirmed at once never meets the state of the previous creation.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName('');
      setFailed(false);
      setBusy(false);
    }
  }

  const trimmed = name.trim();
  const confirm = async () => {
    if (!trimmed || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await onCreate(trimmed);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={copy.title}
      className="name-dialog"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button variant="primary" onClick={() => void confirm()} disabled={!trimmed} loading={busy}>
            {copy.create}
          </Button>
        </>
      }
    >
      <form
        className="name-dialog__form"
        onSubmit={(event) => {
          event.preventDefault();
          void confirm();
        }}
      >
        <label className="name-dialog__field" htmlFor={nameId}>
          <span className="settings-field__label">{copy.label}</span>
          <Input
            id={nameId}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setFailed(false);
            }}
            data-dialog-autofocus
            spellCheck={false}
            aria-invalid={failed ? true : undefined}
            aria-describedby={failed ? errorId : undefined}
          />
        </label>
        {failed ? (
          <p id={errorId} className="name-dialog__error" role="alert">
            {copy.error}
          </p>
        ) : null}
      </form>
    </Dialog>
  );
}
