/**
 * Entry of the index utility process (PRD V2.4.1; PLAN K1.2).
 *
 * Runs the VaultService away from the main process and answers the typed
 * requests of `UtilityVaultHost`; status and change events flow back as
 * messages. Nothing here knows about windows or IPC with the renderer.
 */
import {
  VaultService,
  dispatchVaultRequest,
  errorCodeOf,
  type VaultHostMessage,
  type VaultRequestMessage,
} from '@doku/infrastructure';

const port = process.parentPort;

const post = (message: VaultHostMessage) => port.postMessage(message);

const service = new VaultService({
  onStatus: (status) => post({ type: 'status', status }),
  onChange: (change) => post({ type: 'change', change }),
});

port.on('message', (event: Electron.MessageEvent) => {
  const message = event.data as VaultRequestMessage;
  if (message?.type !== 'request') return;
  dispatchVaultRequest(service, message.method, message.args).then(
    (result) => post({ type: 'response', id: message.id, ok: true, result }),
    (error: unknown) => post({ type: 'response', id: message.id, ok: false, code: errorCodeOf(error) }),
  );
});
