// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/dictionaries/en.js';
import { DocumentTabs } from './DocumentTabs.js';
import type { WorkspaceDocumentTab } from './workspaceTypes.js';

const tab = (id: string) => ({ id, summary: { title: id } }) as WorkspaceDocumentTab;

/** jsdom has no layout: the strip shows 400 px of its content, scrolled to the end. */
function mountStrip(titles: string[], activeTabId: string | null = null) {
  const observers = new Set<FakeResizeObserver>();
  class FakeResizeObserver {
    readonly elements = new Set<Element>();
    constructor(readonly notify: () => void) {
      observers.add(this);
    }
    /** A browser reports the size of an element as soon as it is watched. */
    observe(element: Element) {
      this.elements.add(element);
      queueMicrotask(() => observers.has(this) && act(() => this.notify()));
    }
    disconnect() {
      observers.delete(this);
    }
  }
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  const width = { content: 1000 };
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(400);
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => width.content);
  vi.spyOn(Element.prototype, 'scrollLeft', 'get').mockReturnValue(600);

  const strip = (names: string[]) => (
    <DocumentTabs
      tabs={names.map(tab)}
      activeTabId={activeTabId}
      labels={en.workspace.tabs}
      onActivate={vi.fn()}
      onClose={vi.fn()}
      onReorder={vi.fn()}
      onReopenFromDisk={vi.fn()}
    />
  );
  const view = render(strip(titles));
  return {
    show: (names: string[]) => view.rerender(strip(names)),
    /** The tab called `title` grows and the browser tells whoever watches it. */
    grow(title: string) {
      const element = view.getByRole('tab', { name: title }).closest('.workspace-tabs__item');
      width.content += 200;
      act(() => observers.forEach((observer) => observer.elements.has(element as Element) && observer.notify()));
    },
    next: () => view.container.querySelector('.workspace-tabs__nav--next'),
  };
}

describe('DocumentTabs', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('offers the next arrow when a tab grows past the end of the strip', () => {
    const strip = mountStrip(['One', 'Two']);
    expect(strip.next()).toHaveAttribute('data-inactive', 'true');
    strip.grow('Two');
    expect(strip.next()).not.toHaveAttribute('data-inactive');
  });

  it('keeps watching when a tab takes the place of another', () => {
    const strip = mountStrip(['One', 'Two']);
    strip.show(['One', 'Three']);
    strip.grow('Three');
    expect(strip.next()).not.toHaveAttribute('data-inactive');
  });

  it('stays where it was scrolled when tabs change order or width', async () => {
    const strip = mountStrip(['One', 'Two', 'Three'], 'One');
    await act(async () => {});
    // The active tab is now out of sight, on the left.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return new DOMRect(this.querySelector('[aria-selected="true"]') && !this.matches('.workspace-tabs') ? -500 : 0, 0, 100, 30);
    });
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    strip.show(['One', 'Three', 'Two']);
    strip.grow('Two');
    await act(async () => {});
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
