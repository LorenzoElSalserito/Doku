import { useEffect, useId, useState } from 'react';
import { Button, Dialog, Input } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { fill } from './fill.js';

/** `doku.ui.prompt(label)` of a script: the label, a text field, OK or Cancel (null). */
export function ScriptPromptDialog({
  request,
  onAnswer,
}: {
  request: { id: number; file: string; label: string } | null;
  onAnswer: (id: number, value: string | null) => void;
}) {
  const copy = useDict().scripts;
  const fieldId = useId();
  const [value, setValue] = useState('');

  useEffect(() => setValue(''), [request?.id]);

  return (
    <Dialog
      open={request !== null}
      onClose={() => request && onAnswer(request.id, null)}
      title={fill(copy.promptTitle, { script: request?.file ?? '' })}
      className="script-prompt-dialog"
      footer={
        <>
          <Button variant="ghost" onClick={() => request && onAnswer(request.id, null)}>
            {copy.promptCancel}
          </Button>
          <Button variant="primary" type="submit" form={`${fieldId}-form`}>
            {copy.promptOk}
          </Button>
        </>
      }
    >
      <form
        id={`${fieldId}-form`}
        className="script-prompt-dialog__form"
        onSubmit={(event) => {
          event.preventDefault();
          if (request) onAnswer(request.id, value);
        }}
      >
        <label className="script-prompt-dialog__field" htmlFor={fieldId}>
          <span className="settings-field__label">{request?.label}</span>
          <Input id={fieldId} value={value} onChange={(event) => setValue(event.target.value)} data-dialog-autofocus maxLength={10_000} />
        </label>
      </form>
    </Dialog>
  );
}
