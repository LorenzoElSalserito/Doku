import { useEffect, useState } from 'react';
import { Button, Dialog } from '@doku/ui';
import { useDict } from '../../i18n/I18nProvider.js';
import { fill } from './fill.js';

/** How long Allow stays off after the question appears: a click meant for something else does not allow. */
export const SCRIPT_WRITE_ARM_MS = 600;

export interface ScriptWriteRequest {
  id: number;
  file: string;
  path: string;
  creates: boolean;
}

/**
 * A script asks to write a note. A dialog of its own (never the app's shared confirm, which a
 * script must not replace under the person's cursor); the focus starts on Don't allow, and
 * Allow answers only after a moment.
 */
export function ScriptWriteDialog({ request, onAnswer }: { request: ScriptWriteRequest | null; onAnswer: (id: number, allowed: boolean) => void }) {
  const copy = useDict().scripts;
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    setArmed(false);
    if (!request) return undefined;
    const timer = window.setTimeout(() => setArmed(true), SCRIPT_WRITE_ARM_MS);
    return () => window.clearTimeout(timer);
  }, [request]);

  const values = { script: request?.file ?? '', note: request?.path ?? '' };
  return (
    <Dialog
      open={request !== null}
      onClose={() => request && onAnswer(request.id, false)}
      title={copy.writeTitle}
      className="script-write-dialog"
      footer={
        <>
          <Button variant="ghost" data-dialog-autofocus onClick={() => request && onAnswer(request.id, false)}>
            {copy.writeDeny}
          </Button>
          <Button variant="primary" disabled={!armed} onClick={() => request && armed && onAnswer(request.id, true)}>
            {copy.writeAllow}
          </Button>
        </>
      }
    >
      <p className="script-write-dialog__message">{fill(request?.creates ? copy.createMessage : copy.writeMessage, values)}</p>
    </Dialog>
  );
}
