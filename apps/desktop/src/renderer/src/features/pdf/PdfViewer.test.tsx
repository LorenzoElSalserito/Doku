// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PdfHighlight } from '@doku/domain';
import { ThemeProvider } from '@doku/ui';
import { I18nProvider } from '../../i18n/I18nProvider.js';
import { writtenLinkLabel } from '../links/linkLabel.js';
import { PdfNoteUnsavedError } from './pdfNotes.js';
import { PdfViewer, type PdfViewerProps } from './PdfViewer.js';
import { clampZoom, countMatches, selectionRects, toPageRect } from './pdfGeometry.js';
import type { PdfPageHandle, PdfSource } from './pdfSource.js';

const TEXTS = ['Introduction MARK_ONE', 'Method MARK_TWO and MARK_TWO again', 'Results MARK_THREE'];

/** A PDF of three 600×800 pages whose text layer is one span per page. */
function fakeSource(): PdfSource & { destroyed: boolean } {
  const source = {
    pages: TEXTS.length,
    destroyed: false,
    page: async (number: number): Promise<PdfPageHandle> => ({
      width: 600,
      height: 800,
      render: () => ({ promise: Promise.resolve(), cancel: () => undefined }),
      renderText: (container: HTMLElement) => {
        container.innerHTML = `<span>${TEXTS[number - 1]}</span>`;
        return { promise: Promise.resolve(), cancel: () => undefined };
      },
      text: async () => TEXTS[number - 1]!,
    }),
    outline: async () => [
      { title: 'Introduction', page: 1, items: [] },
      { title: 'Results', page: 3, items: [{ title: 'Table', page: null, items: [] }] },
    ],
    destroy: () => {
      source.destroyed = true;
    },
  };
  return source;
}

const SAVED: PdfHighlight = { id: 'h1', page: 2, kind: 'text', color: 'green', rects: [[0.1, 0.2, 0.5, 0.05]], text: 'Method' };

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider preference="light">
      <I18nProvider language="en">{children}</I18nProvider>
    </ThemeProvider>
  );
}

let source: ReturnType<typeof fakeSource>;
let props: PdfViewerProps;

beforeEach(() => {
  source = fakeSource();
  props = {
    path: 'Papers/Paper.pdf',
    open: vi.fn(async () => source),
    target: null,
    highlights: {
      list: vi.fn(async () => ({ note: 'Papers/Paper.annotations.md', highlights: [SAVED] })),
      add: vi.fn(async () => ({ id: 'new1', note: 'Papers/Paper.annotations.md' })),
      remove: vi.fn(async () => undefined),
    },
    revision: 0,
    openNote: vi.fn(),
    notify: vi.fn(),
    onClose: vi.fn(),
  };
  Element.prototype.scrollTo = function scrollTo(this: Element, options?: ScrollToOptions | number) {
    if (typeof options === 'object' && options?.top !== undefined) this.scrollTop = options.top;
  } as Element['scrollTo'];
});

afterEach(() => {
  cleanup();
});

async function renderViewer(overrides: Partial<PdfViewerProps> = {}) {
  const view = render(<PdfViewer {...props} {...overrides} />, { wrapper: Wrapper });
  await screen.findAllByRole('group', { name: /^Page \d$/ });
  return view;
}

describe('PdfViewer', () => {
  it('lays out every page, names them, and shows the saved highlights', async () => {
    await renderViewer();
    expect(screen.getByRole('heading', { name: 'Paper.pdf' })).toBeTruthy();
    expect(screen.getAllByRole('group', { name: /^Page \d$/ })).toHaveLength(3);
    expect(screen.getByText('of 3')).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Highlight on page 2: Method' })).toBeTruthy());
    expect(document.querySelector('[data-pdf-page="2"]')?.textContent).toContain('Method MARK_TWO');
  });

  it('zooms with the buttons and the keys, within bounds', async () => {
    await renderViewer();
    expect(screen.getByText('100 %')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByText('120 %')).toBeTruthy();
    fireEvent.keyDown(screen.getByTestId('pdf-viewer'), { key: '-' });
    expect(screen.getByText('100 %')).toBeTruthy();
    for (let step = 0; step < 20; step += 1) fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(screen.getByText('25 %')).toBeTruthy();
    for (let step = 0; step < 20; step += 1) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByText('400 %')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
  });

  it('searches every page, counts the matches, steps through them and says when nothing matches', async () => {
    await renderViewer();
    const field = screen.getByRole('searchbox', { name: 'Search in the PDF' });
    fireEvent.change(field, { target: { value: 'mark_two' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    await waitFor(() => expect(screen.getByRole('status', { name: '' }).textContent).toBe('1 of 2'));
    expect((screen.getByRole('textbox', { name: 'Page' }) as HTMLInputElement).value).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: 'Next match' }));
    await waitFor(() => expect(screen.getByText('2 of 2')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Next match' }));
    await waitFor(() => expect(screen.getByText('1 of 2')).toBeTruthy());
    expect(document.querySelectorAll('[data-pdf-page="2"] .pdf-page__match')).toHaveLength(1);
    fireEvent.change(field, { target: { value: 'absent' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    await waitFor(() => expect(screen.getByText('No match for “absent”')).toBeTruthy());
    fireEvent.change(field, { target: { value: '' } });
    expect(screen.queryByText('No match for “absent”')).toBeNull();
  });

  it('goes to a typed page and to the page of a link target', async () => {
    await renderViewer({ target: { page: 3, highlight: null } });
    const field = screen.getByRole('textbox', { name: 'Page' }) as HTMLInputElement;
    await waitFor(() => expect(field.value).toBe('3'));
    fireEvent.change(field, { target: { value: '1x' } });
    expect(field.value).toBe('1');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(field.value).toBe('1');
    fireEvent.change(field, { target: { value: '99' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(field.value).toBe('3');
  });

  it('opens on the page of a highlight link with the highlight selected', async () => {
    await renderViewer({ target: { page: null, highlight: 'h1' } });
    const field = screen.getByRole('textbox', { name: 'Page' }) as HTMLInputElement;
    await waitFor(() => expect(field.value).toBe('2'));
    expect(screen.getByRole('button', { name: 'Highlight on page 2: Method' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('shows the outline and the highlights in the side panel', async () => {
    await renderViewer();
    fireEvent.click(screen.getByRole('button', { name: 'Outline and highlights' }));
    const side = screen.getByRole('complementary', { name: 'Outline and highlights' });
    await waitFor(() => expect(side.textContent).toContain('Method'));
    fireEvent.click(screen.getByRole('button', { name: 'Open in the annotations note' }));
    expect(props.openNote).toHaveBeenCalledWith('Papers/Paper.annotations.md');
    fireEvent.click(screen.getByRole('radio', { name: 'Outline' }));
    const results = await screen.findByRole('button', { name: 'Results' });
    expect((screen.getByRole('button', { name: 'Table' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(results);
    expect((screen.getByRole('textbox', { name: 'Page' }) as HTMLInputElement).value).toBe('3');
  });

  it('says when a PDF has no outline and when it has no highlights', async () => {
    source.outline = async () => [];
    await renderViewer({ highlights: { ...props.highlights, list: vi.fn(async () => ({ note: 'n.md', highlights: [] })) } });
    fireEvent.click(screen.getByRole('button', { name: 'Outline and highlights' }));
    expect(await screen.findByText(/^No highlights yet\./)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Outline' }));
    expect(await screen.findByText('This PDF has no outline.')).toBeTruthy();
  });

  it('removes a highlight from the side panel and with Delete', async () => {
    await renderViewer();
    const mark = await screen.findByRole('button', { name: 'Highlight on page 2: Method' });
    fireEvent.focus(mark);
    fireEvent.keyDown(mark, { key: 'Delete' });
    await waitFor(() => expect(props.highlights.remove).toHaveBeenCalledWith('h1'));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Highlight on page 2: Method' })).toBeNull());
  });

  it('reports a highlight that could not be saved or removed', async () => {
    await renderViewer({
      highlights: {
        ...props.highlights,
        remove: vi.fn(async () => {
          throw new Error('disk');
        }),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Outline and highlights' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Remove the highlight' }));
    await waitFor(() => expect(props.notify).toHaveBeenCalledWith('The highlight could not be removed.'));
  });

  it('draws an area as a highlight with the chosen colour', async () => {
    await renderViewer();
    fireEvent.click(screen.getByRole('button', { name: 'Highlight color: Yellow' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Blue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Highlight an area' }));
    const sheet = document.querySelector<HTMLElement>('[data-pdf-page="1"]')!;
    sheet.getBoundingClientRect = () => ({ left: 0, top: 0, width: 600, height: 800, right: 600, bottom: 800, x: 0, y: 0, toJSON: () => ({}) });
    fireEvent.pointerDown(sheet, { button: 0, clientX: 60, clientY: 80, pointerId: 1 });
    fireEvent.pointerMove(sheet, { clientX: 360, clientY: 280, pointerId: 1 });
    expect(document.querySelector('.pdf-page__area')).toBeTruthy();
    fireEvent.pointerUp(sheet, { clientX: 360, clientY: 280, pointerId: 1 });
    await waitFor(() =>
      expect(props.highlights.add).toHaveBeenCalledWith(
        { page: 1, kind: 'area', color: 'blue', rects: [[0.1, 0.1, 0.5, 0.25]], text: '' },
        'Area on page 1',
      ),
    );
    await waitFor(() => expect(props.notify).toHaveBeenCalledWith('Highlight added to Paper.annotations.md.'));
    expect(screen.getByRole('button', { name: 'Highlight an area' }).getAttribute('aria-pressed')).toBe('false');
    // A click without a drag adds nothing.
    fireEvent.click(screen.getByRole('button', { name: 'Highlight an area' }));
    fireEvent.pointerDown(sheet, { button: 0, clientX: 60, clientY: 80, pointerId: 1 });
    fireEvent.pointerUp(sheet, { clientX: 61, clientY: 81, pointerId: 1 });
    expect(props.highlights.add).toHaveBeenCalledTimes(1);
  });

  it('inverts the colours on request and closes the PDF when it goes', async () => {
    const { unmount } = await renderViewer();
    const invert = screen.getByRole('button', { name: 'Invert colors' });
    expect(invert.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(invert);
    expect(screen.getByTestId('pdf-viewer').className).toContain('pdf-viewer--inverted');
    fireEvent.click(screen.getByRole('button', { name: 'Close the PDF' }));
    expect(props.onClose).toHaveBeenCalled();
    unmount();
    expect(source.destroyed).toBe(true);
  });

  it('shows an error when the PDF cannot be opened', async () => {
    render(<PdfViewer {...props} open={vi.fn(async () => Promise.reject(new Error('bad')))} />, { wrapper: Wrapper });
    expect((await screen.findByRole('alert')).textContent).toContain('This PDF could not be opened.');
    expect((screen.getByRole('button', { name: 'Zoom in' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('focuses the search field with Ctrl+F', async () => {
    await renderViewer();
    await act(async () => {
      fireEvent.keyDown(screen.getByTestId('pdf-viewer'), { key: 'f', ctrlKey: true });
    });
    expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: 'Search in the PDF' }));
  });
});

describe('PdfViewer, more', () => {
  const box = (left: number, top: number, width: number, height: number) =>
    ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

  it('highlights the current search match with H, from the keyboard alone', async () => {
    Range.prototype.getClientRects = function getClientRects() {
      return [box(60, 80, 120, 20)] as unknown as DOMRectList;
    };
    Range.prototype.getBoundingClientRect = () => box(60, 80, 120, 20);
    await renderViewer();
    for (const sheet of document.querySelectorAll<HTMLElement>('[data-pdf-page]')) sheet.getBoundingClientRect = () => box(0, 0, 600, 800);
    const field = screen.getByRole('searchbox', { name: 'Search in the PDF' });
    fireEvent.change(field, { target: { value: 'MARK_TWO' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    await waitFor(() => expect(screen.getByText('1 of 2')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Next match' }));
    await waitFor(() => expect(screen.getByText('2 of 2')).toBeTruthy());
    const current = document.querySelector<HTMLElement>('[data-pdf-page="2"] .pdf-page__match--current')!;
    expect(current.dataset.matchAt).toBe(String('Method MARK_TWO and '.length));
    // The button next to the search, or H on the pages.
    fireEvent.click(screen.getByRole('button', { name: 'Highlight the match' }));
    await waitFor(() =>
      expect(props.highlights.add).toHaveBeenCalledWith(
        { page: 2, kind: 'text', color: 'yellow', rects: [[0.1, 0.1, 0.2, 0.025]], text: 'MARK_TWO' },
        'Area on page 2',
      ),
    );
    fireEvent.keyDown(document.querySelector('[data-pdf-scroll]')!, { key: 'h' });
    await waitFor(() => expect(props.highlights.add).toHaveBeenCalledTimes(2));
  });

  it('says why a highlight was not written when its note has unsaved changes', async () => {
    await renderViewer({
      highlights: {
        ...props.highlights,
        add: vi.fn(async () => {
          throw new PdfNoteUnsavedError('Save Paper first.');
        }),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Highlight an area' }));
    const sheet = document.querySelector<HTMLElement>('[data-pdf-page="1"]')!;
    sheet.getBoundingClientRect = () => box(0, 0, 600, 800);
    fireEvent.pointerDown(sheet, { button: 0, clientX: 60, clientY: 80, pointerId: 1 });
    fireEvent.pointerMove(sheet, { clientX: 360, clientY: 280, pointerId: 1 });
    fireEvent.pointerUp(sheet, { clientX: 360, clientY: 280, pointerId: 1 });
    await waitFor(() => expect(props.notify).toHaveBeenCalledWith('Save Paper first.'));
  });

  it('leaves area mode with Escape before closing the PDF', async () => {
    await renderViewer();
    const area = screen.getByRole('button', { name: 'Highlight an area' });
    fireEvent.click(area);
    expect(area.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(document.querySelector('[data-pdf-scroll]')!, { key: 'Escape' });
    expect(area.getAttribute('aria-pressed')).toBe('false');
    expect(props.onClose).not.toHaveBeenCalled();
    const field = screen.getByRole('searchbox', { name: 'Search in the PDF' });
    fireEvent.change(field, { target: { value: 'x' } });
    fireEvent.keyDown(field, { key: 'Escape' });
    expect((field as HTMLInputElement).value).toBe('');
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('lists the highlights again when the vault changes', async () => {
    const view = await renderViewer();
    await screen.findByRole('button', { name: 'Highlight on page 2: Method' });
    props.highlights.list = vi.fn(async () => ({ note: 'Papers/Paper.annotations.md', highlights: [] }));
    view.rerender(<PdfViewer {...props} revision={1} />);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Highlight on page 2: Method' })).toBeNull());
  });

  it('draws a new highlight once when the vault lists it before saving it is over', async () => {
    let finish: (value: { id: string; note: string }) => void = () => undefined;
    const add = vi.fn(() => new Promise<{ id: string; note: string }>((resolve) => (finish = resolve)));
    const view = await renderViewer({ highlights: { ...props.highlights, add } });
    fireEvent.click(screen.getByRole('button', { name: 'Highlight an area' }));
    const sheet = document.querySelector<HTMLElement>('[data-pdf-page="1"]')!;
    sheet.getBoundingClientRect = () => box(0, 0, 600, 800);
    fireEvent.pointerDown(sheet, { button: 0, clientX: 60, clientY: 80, pointerId: 1 });
    fireEvent.pointerMove(sheet, { clientX: 360, clientY: 280, pointerId: 1 });
    fireEvent.pointerUp(sheet, { clientX: 360, clientY: 280, pointerId: 1 });
    await waitFor(() => expect(add).toHaveBeenCalledOnce());

    // The note is written: the vault changes and the list already has the new highlight,
    // while the viewer still waits for the end of the save (an open tab of the note reloads).
    const area: PdfHighlight = { id: 'new1', page: 1, kind: 'area', color: 'yellow', rects: [[0.1, 0.1, 0.5, 0.25]], text: '' };
    const highlights = { ...props.highlights, add, list: vi.fn(async () => ({ note: 'Papers/Paper.annotations.md', highlights: [SAVED, area] })) };
    view.rerender(<PdfViewer {...props} highlights={highlights} revision={1} />);
    await waitFor(() => expect(document.querySelectorAll('[data-highlight-id="new1"]')).toHaveLength(1));
    await act(async () => finish({ id: 'new1', note: 'Papers/Paper.annotations.md' }));

    expect(document.querySelectorAll('[data-highlight-id="new1"]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-highlight-id="h1"]')).toHaveLength(1);
  });

  it('selects a highlight by clicking its text, and removes it with Delete but not Backspace', async () => {
    await renderViewer();
    await screen.findByRole('button', { name: 'Highlight on page 2: Method' });
    const sheet = document.querySelector<HTMLElement>('[data-pdf-page="2"]')!;
    sheet.getBoundingClientRect = () => box(0, 0, 600, 800);
    fireEvent.mouseUp(sheet.querySelector('span')!, { clientX: 120, clientY: 170 });
    const mark = screen.getByRole('button', { name: 'Highlight on page 2: Method' });
    await waitFor(() => expect(mark.getAttribute('aria-pressed')).toBe('true'));
    expect(document.activeElement).toBe(mark);
    fireEvent.keyDown(mark, { key: 'Backspace' });
    expect(props.highlights.remove).not.toHaveBeenCalled();
    fireEvent.keyDown(mark, { key: 'Delete' });
    await waitFor(() => expect(props.highlights.remove).toHaveBeenCalledWith('h1'));
  });

  it('gives back the pixels of a page that leaves the view', async () => {
    const observers: ((entries: { isIntersecting: boolean }[]) => void)[] = [];
    const original = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver;
    try {
      await renderViewer();
      const canvas = document.querySelector<HTMLCanvasElement>('[data-pdf-page="1"] canvas')!;
      const layer = document.querySelector<HTMLElement>('[data-pdf-page="1"] .textLayer')!;
      act(() => observers[0]!([{ isIntersecting: true }]));
      await waitFor(() => expect(layer.textContent).toBe('Introduction MARK_ONE'));
      canvas.width = 300;
      act(() => observers[0]!([{ isIntersecting: false }]));
      expect(canvas.width).toBe(0);
      expect(layer.textContent).toBe('');
    } finally {
      globalThis.IntersectionObserver = original;
    }
  });
});

describe('PDF geometry', () => {
  const page = { left: 100, top: 50, width: 500, height: 1000 };

  it('turns a box on the screen into fractions of the page, clipped to it', () => {
    expect(toPageRect({ left: 150, top: 150, width: 100, height: 50 }, page)).toEqual([0.1, 0.1, 0.2, 0.05]);
    expect(toPageRect({ left: 0, top: 0, width: 200, height: 100 }, page)).toEqual([0, 0, 0.2, 0.05]);
    expect(toPageRect({ left: 700, top: 0, width: 10, height: 10 }, page)).toBeNull();
    expect(toPageRect({ left: 150, top: 150, width: 10, height: 10 }, { ...page, width: 0 })).toBeNull();
  });

  it('joins the boxes of one line and keeps lines apart', () => {
    const rects = selectionRects(
      [
        { left: 150, top: 150, width: 100, height: 20 },
        { left: 250, top: 151, width: 100, height: 20 },
        { left: 150, top: 200, width: 50, height: 20 },
        { left: 2000, top: 2000, width: 5, height: 5 },
      ],
      page,
    );
    expect(rects).toEqual([
      [0.1, 0.1, 0.4, 0.021],
      [0.1, 0.15, 0.1, 0.02],
    ]);
  });

  it('counts matches ignoring case, and none for a blank query', () => {
    expect(countMatches('Alpha alpha ALPHA', 'alpha')).toBe(3);
    expect(countMatches('aaaa', 'aa')).toBe(2);
    expect(countMatches('text', '  ')).toBe(0);
  });

  it('keeps the zoom between 25% and 400%', () => {
    expect(clampZoom(0.1)).toBe(0.25);
    expect(clampZoom(9)).toBe(4);
    expect(clampZoom(1.234)).toBe(1.23);
  });
});

describe('link labels', () => {
  it('names a link to a PDF page by its page, and leaves other links as they were', () => {
    expect(writtenLinkLabel({ target: 'Papers/Paper.pdf', heading: 'page=3&hl=x' }, 'Page {{page}}')).toBe('Paper.pdf › Page 3');
    expect(writtenLinkLabel({ target: 'Paper.pdf', heading: 'hl=x' }, 'Page {{page}}')).toBe('Paper.pdf › hl=x');
    expect(writtenLinkLabel({ target: 'Paper.pdf', heading: 'page=3' })).toBe('Paper.pdf › page=3');
    expect(writtenLinkLabel({ target: 'Note', heading: 'Part', alias: 'see' }, 'Page {{page}}')).toBe('see');
    expect(writtenLinkLabel({ target: 'Note', heading: 'Part' }, 'Page {{page}}')).toBe('Note › Part');
    expect(writtenLinkLabel({ target: 'Note', heading: null }, 'Page {{page}}')).toBe('Note');
  });
});
