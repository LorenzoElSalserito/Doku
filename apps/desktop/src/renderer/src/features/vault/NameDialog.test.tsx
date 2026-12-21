// @vitest-environment jsdom

import { fireEvent } from '@testing-library/react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NameDialog } from './NameDialog.js';

const COPY = { title: 'New file', label: 'Name', error: 'Not created', cancel: 'Cancel', create: 'Create' };

/** Lets React run what it left for later (effects, low-priority renders). */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  // jsdom has no modal dialogs.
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

describe('NameDialog', () => {
  it('is ready for another name after a creation the caller keeps open', async () => {
    const onCreate = vi.fn(async (_name: string) => undefined);
    flushSync(() => root.render(<NameDialog open copy={COPY} onClose={() => {}} onCreate={onCreate} />));
    await settle();
    fireEvent.change(container.querySelector('input')!, { target: { value: 'Idee' } });
    await settle();
    fireEvent.submit(container.querySelector('form')!);
    await settle();
    expect(onCreate).toHaveBeenCalledWith('Idee');
    const create = [...container.querySelectorAll('button')].find((button) => button.textContent?.includes('Create'));
    expect(create).not.toHaveAttribute('aria-busy');
  });
});
