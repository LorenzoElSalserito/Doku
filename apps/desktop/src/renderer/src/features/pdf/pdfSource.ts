import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { loadPdfJs, openPdfDocument } from './pdfjs.js';

/** One entry of a PDF's outline: its title, the page it goes to (null when unknown) and its children. */
export interface PdfOutlineItem {
  title: string;
  page: number | null;
  items: PdfOutlineItem[];
}

/** What the viewer needs from a page; drawn at `scale` CSS pixels per PDF point. */
export interface PdfPageHandle {
  /** Size in CSS pixels at scale 1. */
  width: number;
  height: number;
  render(canvas: HTMLCanvasElement, scale: number): { promise: Promise<void>; cancel: () => void };
  /** Fills `container` with the selectable text of the page (pdf.js text layer). */
  renderText(container: HTMLElement, scale: number): { promise: Promise<void>; cancel: () => void };
  /** The text of the page, for the search: one text run per line, as the text layer draws them. */
  text(): Promise<string>;
}

/** An open PDF, as the viewer sees it (tests give their own). */
export interface PdfSource {
  pages: number;
  page(number: number): Promise<PdfPageHandle>;
  outline(): Promise<PdfOutlineItem[]>;
  destroy(): void;
}

/** Opens the bytes of a PDF with pdf.js. */
export async function openPdfSource(data: Uint8Array): Promise<PdfSource> {
  const document = await openPdfDocument(data);
  const pages = new Map<number, Promise<PdfPageHandle>>();
  return {
    pages: document.numPages,
    page(number) {
      let page = pages.get(number);
      if (!page) {
        page = document.getPage(number).then(pageHandle);
        pages.set(number, page);
      }
      return page;
    },
    outline: () => outlineOf(document),
    destroy: () => void document.loadingTask.destroy(),
  };
}

/** About 64 MB of pixels for one page, however large the zoom. */
const MAX_CANVAS_PIXELS = 16 * 1024 * 1024;

function pageHandle(page: PDFPageProxy): PdfPageHandle {
  const base = page.getViewport({ scale: 1 });
  return {
    width: base.width,
    height: base.height,
    render(canvas, scale) {
      const viewport = page.getViewport({ scale });
      // Sharp on high-density screens, but never more than MAX_CANVAS_PIXELS (the CSS size scales it up).
      const ratio = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(MAX_CANVAS_PIXELS / (viewport.width * viewport.height)));
      canvas.width = Math.floor(viewport.width * ratio);
      canvas.height = Math.floor(viewport.height * ratio);
      const task = page.render({
        canvas,
        viewport,
        transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
      });
      return { promise: task.promise, cancel: () => task.cancel() };
    },
    renderText(container, scale) {
      const viewport = page.getViewport({ scale });
      let cancelled = false;
      let cancel = () => {
        cancelled = true;
      };
      const promise = loadPdfJs().then((pdfjs) => {
        if (cancelled) return;
        container.replaceChildren();
        const layer = new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container, viewport });
        cancel = () => layer.cancel();
        return layer.render().then(() => undefined);
      });
      return { promise, cancel: () => cancel() };
    },
    async text() {
      const content = await page.getTextContent();
      return content.items.map((item) => ('str' in item ? item.str : '')).join('\n');
    },
  };
}

async function outlineOf(document: PDFDocumentProxy): Promise<PdfOutlineItem[]> {
  const outline = (await document.getOutline()) ?? [];
  type Raw = (typeof outline)[number];
  const pageOf = async (dest: Raw['dest']): Promise<number | null> => {
    try {
      const explicit = typeof dest === 'string' ? await document.getDestination(dest) : dest;
      const ref = explicit?.[0];
      if (ref === undefined || ref === null) return null;
      return typeof ref === 'number' ? ref + 1 : (await document.getPageIndex(ref)) + 1;
    } catch {
      return null;
    }
  };
  const walk = async (items: Raw[], depth: number): Promise<PdfOutlineItem[]> =>
    Promise.all(
      items.slice(0, 2000).map(async (item) => ({
        title: item.title,
        page: await pageOf(item.dest),
        items: depth < 6 ? await walk(item.items ?? [], depth + 1) : [],
      })),
    );
  return walk(outline, 0);
}
