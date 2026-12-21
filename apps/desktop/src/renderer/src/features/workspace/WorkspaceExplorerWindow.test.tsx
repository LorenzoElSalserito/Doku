// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@doku/ui';
import type { WorkspaceNode } from '@doku/application';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { WorkspaceExplorer } from './WorkspaceExplorer.js';

/** jsdom lays nothing out: give the tree a 300 px view, 30 px rows and a working scroll. */
function fakeLayout() {
  const scrolls = new WeakMap<Element, number>();
  const originals = {
    clientHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight'),
    offsetHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight'),
    scrollTop: Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop'),
  };
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this.getAttribute('role') === 'tree' ? 300 : 0;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this.getAttribute('role') === 'treeitem' ? 30 : 0;
    },
  });
  Object.defineProperty(Element.prototype, 'scrollTop', {
    configurable: true,
    get(this: Element) {
      return scrolls.get(this) ?? 0;
    },
    set(this: Element, value: number) {
      scrolls.set(this, value);
      this.dispatchEvent(new Event('scroll'));
    },
  });
  return () => {
    for (const [name, descriptor] of Object.entries(originals)) {
      const owner = name === 'scrollTop' ? Element.prototype : HTMLElement.prototype;
      if (descriptor) Object.defineProperty(owner, name, descriptor);
    }
  };
}

const folder = (name: string, count: number): WorkspaceNode => ({
  name,
  path: `/v/${name}`,
  kind: 'directory',
  children: Array.from({ length: count }, (_, index) => ({
    name: `Note ${index}.md`,
    path: `/v/${name}/Note ${index}.md`,
    kind: 'markdown' as const,
  })),
});

function renderTree(nodes: WorkspaceNode[], onOpenFile = vi.fn()) {
  render(
    <I18nProvider language="en">
      <ThemeProvider preference="light">
        <WorkspaceExplorer nodes={nodes} onOpenFile={onOpenFile} onCreateFile={vi.fn()} onCreateFolder={vi.fn()} />
      </ThemeProvider>
    </I18nProvider>,
  );
  return screen.getByRole('tree');
}

describe('a long file tree', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = fakeLayout();
  });
  afterEach(() => {
    cleanup();
    restore();
  });

  // Rows are found by path: naming thousands of tree items through the accessibility tree is slow in jsdom.
  const row = (path: string) => document.querySelector<HTMLElement>(`[role="treeitem"][data-path="${path}"]`);
  const rowCount = () => document.querySelectorAll('[role="treeitem"]').length;

  it('draws only the rows in view, and says how many there are', async () => {
    const tree = renderTree([folder('n', 5_000)]);
    await waitFor(() => expect(row('/v/n/Note 0.md')).not.toBeNull());
    expect(rowCount()).toBeLessThan(80);
    const first = row('/v/n/Note 0.md')!;
    expect(first).toHaveAttribute('aria-level', '2');
    expect(first).toHaveAttribute('aria-setsize', '5000');
    expect(first).toHaveAttribute('aria-posinset', '1');
    expect(row('/v/n')).toHaveAttribute('aria-level', '1');

    // Scrolling halfway draws the rows there instead.
    tree.scrollTop = 2_500 * 30;
    await waitFor(() => expect(row('/v/n/Note 2499.md')).not.toBeNull());
    expect(row('/v/n/Note 0.md')).toBeNull();
    expect(rowCount()).toBeLessThan(80);
  });

  it('keeps the Tab stop, and the focused row, drawn when they scroll away', async () => {
    const tree = renderTree([folder('n', 5_000)]);
    await waitFor(() => expect(row('/v/n/Note 3.md')).not.toBeNull());
    // Scrolled far down with the mouse: Tab still lands on the folder at the top.
    tree.scrollTop = 2_500 * 30;
    await waitFor(() => expect(row('/v/n/Note 2499.md')).not.toBeNull());
    expect(document.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1);
    expect(row('/v/n')).toHaveAttribute('tabindex', '0');

    // A focused row keeps its focus while the window moves on.
    const focused = row('/v/n/Note 2499.md')!;
    focused.focus();
    fireEvent.focus(focused);
    tree.scrollTop = 0;
    await waitFor(() => expect(row('/v/n/Note 0.md')).not.toBeNull());
    expect(row('/v/n/Note 2499.md')).toBe(focused);
    expect(focused).toHaveFocus();
    expect(focused).toHaveAttribute('tabindex', '0');
    // Its place is kept: the rows around it are spacers, not rows.
    expect(document.querySelectorAll('[role="treeitem"]').length).toBeLessThan(80);
  });

  it('keeps the keyboard working past the drawn rows', async () => {
    const onOpenFile = vi.fn();
    renderTree([folder('n', 1_000)], onOpenFile);
    await waitFor(() => expect(row('/v/n/Note 0.md')).not.toBeNull());
    const top = row('/v/n/Note 0.md')!;
    top.focus();
    fireEvent.keyDown(top, { key: 'End' });
    await waitFor(() => expect(row('/v/n/Note 999.md')).toHaveFocus());
    const last = row('/v/n/Note 999.md')!;
    expect(last).toHaveAttribute('tabindex', '0');

    // ← goes from a note to its folder, far above.
    fireEvent.keyDown(last, { key: 'ArrowLeft' });
    await waitFor(() => expect(row('/v/n')).toHaveFocus());
    fireEvent.keyDown(row('/v/n')!, { key: 'ArrowLeft' });
    await waitFor(() => expect(rowCount()).toBe(1));
  });
});

describe('a long file tree before it is measured', () => {
  afterEach(cleanup);

  it('never draws every row, even while the panel has no height', () => {
    // No layout at all (a hidden panel): the tree reports a height of 0.
    renderTree([folder('n', 5_000)]);
    expect(document.querySelectorAll('[role="treeitem"]').length).toBeLessThan(100);
  });
});
