// @vitest-environment jsdom

import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { en } from '../../i18n/dictionaries/en.js';
import { availableCommands } from '../../commands/registry.js';
import { CommandPalette, type CommandPaletteProps } from './CommandPalette.js';

/** Lets React run what it left for later (effects, low-priority renders). */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
/** The palette runs a command two animation frames after closing. */
const frames = () => new Promise((resolve) => setTimeout(resolve, 100));
/** Only what is already queued as a microtask: React's urgent work, not its later renders. */
const microtasks = async () => {
  for (let index = 0; index < 5; index += 1) await Promise.resolve();
};

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  window.localStorage.clear();
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.open = false;
  });
  // Rendered without act(), like in the app: React keeps its own timing.
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  root.unmount();
  container.remove();
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

describe('CommandPalette, typed and confirmed at once', () => {
  it('runs the command the filter shows first, with recent commands listed above', async () => {
    // A recent command adds a header: the list before typing starts with it.
    window.localStorage.setItem('doku.palette.recent-commands', JSON.stringify(['app.guide']));
    const run = { save: vi.fn(), guide: vi.fn() };
    const onClose = vi.fn();
    const props: CommandPaletteProps = {
      mode: 'commands',
      replace: false,
      commands: availableCommands(
        en,
        { 'file.save': run.save, 'app.guide': run.guide },
        { document: true, editor: true, vault: true, note: true },
      ),
      vaultOpen: true,
      indexing: false,
      onModeChange: vi.fn(),
      onReplaceChange: vi.fn(),
      onClose,
      onOpenVault: vi.fn(),
      onOpenNote: vi.fn(),
      onCreateNote: vi.fn(),
      confirm: vi.fn(async () => true),
      describeError: () => 'error',
    };
    flushSync(() =>
      root.render(
        <I18nProvider language="en">
          <ThemeProvider preference="light">
            <CommandPalette {...props} />
          </ThemeProvider>
        </I18nProvider>,
      ),
    );
    await settle();

    const input = container.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Save');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    // The filtered list is on screen; Enter comes before React's next idle moment.
    await microtasks();
    expect(container.querySelector('[role="option"]')?.textContent).toContain('Save');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await frames();

    expect(onClose).toHaveBeenCalledOnce();
    expect(run.save).toHaveBeenCalledOnce();
    expect(run.guide).not.toHaveBeenCalled();
  });
});
