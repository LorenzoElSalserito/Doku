import { app, ipcMain, type BrowserWindow, type IpcMainEvent } from 'electron';
import { IPC_CHANNELS } from '../../../../packages/infrastructure/src/ipc/channels.js';

/** A window that gives no answer in this time closes anyway: a stuck page must not keep Doku open. */
const ANSWER_TIMEOUT_MS = 10_000;

let quitting = false;
app.on('before-quit', () => {
  quitting = true;
});

/** Lets the page save the last words typed before its window closes. If they cannot be saved the window stays open. */
export function saveTextBeforeClose(window: BrowserWindow): void {
  const contents = window.webContents;
  let asking = false;
  let mayClose = false;
  // A page can hold text, and answer, as soon as its document is there: its pictures and fonts may still be on their way.
  let answers = false;
  contents.on('did-navigate', () => {
    answers = false;
  });
  contents.on('dom-ready', () => {
    answers = true;
  });

  window.on('close', (event) => {
    // A page not there yet has no text, and nobody to answer.
    if (mayClose || !answers || contents.isDestroyed() || contents.isCrashed()) return;
    event.preventDefault();
    if (asking) return;
    asking = true;

    const finish = (saved: boolean): void => {
      clearTimeout(timer);
      ipcMain.removeListener(IPC_CHANNELS.systemWindowClosingAnswer, onAnswer);
      asking = false;
      if (!saved) {
        quitting = false;
        return;
      }
      mayClose = true;
      // Stopping the window from closing also stopped the quit it was part of.
      if (quitting) app.quit();
      else window.close();
    };
    const onAnswer = (answer: IpcMainEvent, saved: unknown): void => {
      if (answer.sender === contents) finish(saved === true);
    };
    const timer = setTimeout(() => finish(true), ANSWER_TIMEOUT_MS);
    ipcMain.on(IPC_CHANNELS.systemWindowClosingAnswer, onAnswer);
    contents.send(IPC_CHANNELS.systemWindowClosing);
  });
}
