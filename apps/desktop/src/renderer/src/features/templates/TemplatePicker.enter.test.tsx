// @vitest-environment jsdom

import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { TemplatePicker, type TemplateEntry } from './TemplatePicker.js';

/** Lets React run what it left for later (effects, low-priority renders). */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
/** Only what is already queued as a microtask: React's urgent work, not its later renders. */
const microtasks = async () => {
  for (let index = 0; index < 5; index += 1) await Promise.resolve();
};

const TEMPLATES: TemplateEntry[] = [
  { path: 'templates/Agenda.md', title: 'Agenda' },
  { path: 'templates/Bilancio.md', title: 'Bilancio' },
  { path: 'templates/Cronaca.md', title: 'Cronaca' },
  { path: 'templates/Diario.md', title: 'Diario' },
];

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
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

const keyDown = (target: HTMLElement, key: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

describe('TemplatePicker, filtered and confirmed at once', () => {
  it('takes the first template the filter shows, not the one at the old position', async () => {
    const onChoose = vi.fn(async (_template: TemplateEntry, _name: string) => undefined);
    flushSync(() =>
      root.render(
        <I18nProvider language="en">
          <TemplatePicker
            mode="insert"
            templates={TEMPLATES}
            folder=""
            preview={async () => ''}
            onChoose={onChoose}
            onClose={() => {}}
          />
        </I18nProvider>,
      ),
    );
    await settle();
    const input = container.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    // Down to the third template before filtering.
    keyDown(input, 'ArrowDown');
    await settle();
    keyDown(input, 'ArrowDown');
    await settle();
    expect(container.querySelector('[aria-selected="true"]')?.textContent).toContain('Cronaca');

    // Every title has an "a": the list keeps four templates, in a new order.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'a');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    // The filtered list is on screen; Enter comes before React's next idle moment.
    await microtasks();
    const shown = [...container.querySelectorAll('[role="option"] .palette__primary')].map(
      (title) => title.textContent,
    );
    expect(shown).toHaveLength(4);
    expect(shown[2]).not.toBe(shown[0]);
    keyDown(input, 'Enter');
    await settle();

    expect(onChoose).toHaveBeenCalledOnce();
    expect(onChoose.mock.calls[0]![0].title).toBe(shown[0]);
  });
});
