import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { PDF_HIGHLIGHT_COLORS, type PdfHighlight, type PdfHighlightColor, type PdfRect } from '@doku/domain';
import { Icon, IconButton, Input, Popover, SegmentedControl, usePopover, useTheme } from '@doku/ui';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useOverlayView } from '../journal/useOverlayView.js';
import { clampZoom, countMatches, selectionRects, toPageRect } from './pdfGeometry.js';
import { PdfNoteUnsavedError } from './pdfNotes.js';
import type { PdfOutlineItem, PdfSource } from './pdfSource.js';

export interface PdfTarget {
  page: number | null;
  highlight: string | null;
}

export interface PdfViewerProps {
  /** Vault path of the PDF. */
  path: string;
  /** Opens the PDF's bytes; the viewer closes the source when it goes. */
  open: () => Promise<PdfSource>;
  /** Page and highlight to show first (a link `[[x.pdf#page=3&hl=id]]`). */
  target: PdfTarget | null;
  highlights: {
    list: () => Promise<{ note: string; highlights: PdfHighlight[] }>;
    add: (highlight: Omit<PdfHighlight, 'id'>, areaLabel: string) => Promise<{ id: string; note: string }>;
    remove: (id: string) => Promise<void>;
  };
  /** Changes when the vault changes (the annotations note may have been edited). */
  revision: number;
  openNote: (path: string) => void;
  notify: (message: string | null) => void;
  onClose: () => void;
}

const GAP = 16;
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => String(values[key] ?? match));

/** The zoom the viewer opens at, kept for the session. */
let lastZoom = 1;

/**
 * A PDF of the vault (PRD V2.15), drawn over the editor: pages drawn as they come into view,
 * selectable text, zoom, search, outline, colours inverted for dark themes. Selected text or a
 * drawn area becomes a highlight, written as a block of the annotations note next to the PDF.
 */
export function PdfViewer({ path, open, target, highlights, revision, openNote, notify, onClose }: PdfViewerProps) {
  const copy = useDict().pdf;
  const { language } = useI18n();
  const { resolved } = useTheme();
  const headingId = useId();
  const searchId = useId();
  const pageFieldId = useId();
  const { viewRef, headingRef } = useOverlayView(onClose);
  const scrollRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<PdfSource | null>(null);
  const [failed, setFailed] = useState(false);
  const [sizes, setSizes] = useState<{ width: number; height: number }[]>([]);
  const [zoom, setZoom] = useState(lastZoom);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageText, setPageText] = useState('1');
  const [inverted, setInverted] = useState(resolved === 'dark');
  const [sidebar, setSidebar] = useState<'outline' | 'highlights' | null>(null);
  const [outline, setOutline] = useState<PdfOutlineItem[] | null>(null);
  const [saved, setSaved] = useState<{ note: string; highlights: PdfHighlight[] }>({ note: '', highlights: [] });
  const [listed, setListed] = useState(false);
  const [selectedHighlight, setSelectedHighlight] = useState<string | null>(target?.highlight ?? null);
  const [color, setColor] = useState<PdfHighlightColor>('yellow');
  const [areaMode, setAreaMode] = useState(false);
  const [pendingText, setPendingText] = useState<{ page: number; rects: PdfRect[]; text: string; at: { x: number; y: number; below: boolean } } | null>(null);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<{ query: string; counts: number[]; current: number; page: number; ordinal: number } | null>(null);
  const searchLive = useRef(search);
  searchLive.current = search;
  const matchRetry = useRef<number | null>(null);
  useEffect(() => () => window.clearTimeout(matchRetry.current ?? undefined), []);
  const texts = useRef(new Map<number, Promise<string>>());
  const format = useMemo(() => new Intl.NumberFormat(language), [language]);

  // Open the PDF and read the size of every page (pages are laid out before they are drawn).
  useEffect(() => {
    let cancelled = false;
    let opened: PdfSource | null = null;
    open()
      .then(async (pdf) => {
        opened = pdf;
        if (cancelled) return pdf.destroy();
        const pages = await Promise.all(Array.from({ length: pdf.pages }, (_, index) => pdf.page(index + 1)));
        if (cancelled) return undefined;
        setSizes(pages.map((page) => ({ width: page.width, height: page.height })));
        setSource(pdf);
        return undefined;
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      opened?.destroy();
    };
  }, [open]);

  useEffect(() => {
    let cancelled = false;
    highlights
      .list()
      .then((list) => {
        if (!cancelled) setSaved(list);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setListed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [highlights, revision]);

  useEffect(() => {
    if (sidebar !== 'outline' || !source || outline) return;
    source
      .outline()
      .then(setOutline)
      .catch(() => setOutline([]));
  }, [outline, sidebar, source]);

  /** Where each page starts in the scrolled column. */
  const offsets = useMemo(() => {
    let top = GAP;
    return sizes.map((size) => {
      const start = top;
      top += size.height * zoom + GAP;
      return start;
    });
  }, [sizes, zoom]);
  const pageTop = useCallback((page: number) => offsets[page - 1] ?? GAP, [offsets]);

  const goTo = useCallback(
    (page: number, smooth = false) => {
      const scroller = scrollRef.current;
      if (!scroller || sizes.length === 0) return;
      const wanted = Math.min(Math.max(1, Math.round(page)), sizes.length);
      const motion = smooth && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      scroller.scrollTo({ top: pageTop(wanted) - GAP, behavior: motion ? 'smooth' : 'auto' });
      setCurrentPage(wanted);
      setPageText(String(wanted));
    },
    [pageTop, sizes.length],
  );

  // First view: the page of the link, or the page of its highlight.
  const shownTarget = useRef(false);
  useEffect(() => {
    if (shownTarget.current || sizes.length === 0) return;
    const fromHighlight = target?.highlight ? saved.highlights.find((item) => item.id === target.highlight)?.page : undefined;
    if (target?.highlight && !fromHighlight && !listed) return; // wait for the highlights
    shownTarget.current = true;
    const page = fromHighlight ?? target?.page ?? 1;
    if (page > 1) window.requestAnimationFrame(() => goTo(page));
  }, [goTo, listed, saved, sizes.length, target]);

  const onScroll = () => {
    const scroller = scrollRef.current;
    if (!scroller || sizes.length === 0) return;
    if (pendingText) setPendingText(null);
    const middle = scroller.scrollTop + scroller.clientHeight / 3;
    let low = 0;
    let high = offsets.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (offsets[mid]! <= middle) low = mid;
      else high = mid - 1;
    }
    const page = low + 1;
    if (page !== currentPage) {
      setCurrentPage(page);
      setPageText(String(page));
    }
  };

  const changeZoom = (next: number) => {
    const scroller = scrollRef.current;
    const value = clampZoom(next);
    // Keep the same place of the document in view.
    const ratio = scroller && scroller.scrollHeight > 0 ? scroller.scrollTop / scroller.scrollHeight : 0;
    lastZoom = value;
    setZoom(value);
    setPendingText(null);
    window.requestAnimationFrame(() => {
      if (scroller) scroller.scrollTop = ratio * scroller.scrollHeight;
    });
  };
  const fitWidth = () => {
    const scroller = scrollRef.current;
    const widest = Math.max(...sizes.map((size) => size.width), 1);
    if (scroller) changeZoom((scroller.clientWidth - GAP * 2) / widest);
  };

  // ------------------------------------------------------------------ search

  const pageTextOf = useCallback(
    (page: number) => {
      let text = texts.current.get(page);
      if (!text && source) {
        text = source
          .page(page)
          .then((handle) => handle.text())
          .catch(() => '');
        texts.current.set(page, text);
      }
      return text ?? Promise.resolve('');
    },
    [source],
  );

  const runSearch = async (step: 1 | -1 = 1) => {
    const wanted = query.trim();
    if (!source || !wanted) {
      setSearch(null);
      return;
    }
    let state = search;
    if (!state || state.query !== wanted) {
      const counts = await Promise.all(
        Array.from({ length: source.pages }, (_, index) => pageTextOf(index + 1).then((text) => countMatches(text, wanted))),
      );
      state = { query: wanted, counts, current: 0, page: 0, ordinal: 0 };
    }
    const total = state.counts.reduce((sum, count) => sum + count, 0);
    if (total === 0) {
      setSearch({ ...state, current: 0 });
      return;
    }
    const current = search && search.query === wanted ? ((state.current - 1 + step + total) % total) + 1 : 1;
    let before = 0;
    for (let page = 1; page <= state.counts.length; page += 1) {
      const count = state.counts[page - 1]!;
      if (before + count >= current) {
        setSearch({ ...state, current, page, ordinal: current - before });
        goTo(page, true);
        break;
      }
      before += count;
    }
  };

  const searchTotal = search ? search.counts.reduce((sum, count) => sum + count, 0) : 0;
  const searchStatus = !search
    ? ''
    : searchTotal === 0
      ? fill(copy.notFound, { query: search.query })
      : fill(copy.found, { current: format.format(search.current), count: format.format(searchTotal) });

  // ------------------------------------------------------------------ highlights

  const addHighlight = async (highlight: Omit<PdfHighlight, 'id'>) => {
    try {
      const { id, note } = await highlights.add(highlight, fill(copy.areaLabel, { page: highlight.page }));
      // Writing the note changes the vault, and the list read again may already have it.
      setSaved((current) => ({
        note,
        highlights: current.highlights.some((item) => item.id === id) ? current.highlights : [...current.highlights, { ...highlight, id }],
      }));
      setSelectedHighlight(id);
      notify(fill(copy.added, { note: note.split('/').pop()! }));
    } catch (error) {
      notify(error instanceof PdfNoteUnsavedError ? error.message : copy.failedHighlight);
    }
  };

  /** A range of the text layer as a highlight of its page (clipped to the page it starts on). */
  const pickRange = (source: Range) => {
    const start = (source.startContainer instanceof Element ? source.startContainer : source.startContainer.parentElement)?.closest<HTMLElement>(
      '[data-pdf-page]',
    );
    if (!start || !scrollRef.current?.contains(start)) return null;
    const range = source.cloneRange();
    const layer = start.querySelector('.textLayer');
    if (!start.contains(range.endContainer) && layer?.lastChild) range.setEndAfter(layer.lastChild);
    const page = Number(start.dataset.pdfPage);
    const box = start.getBoundingClientRect();
    const rects = selectionRects([...range.getClientRects()], box);
    const text = range.toString().replace(/\s+/g, ' ').trim();
    if (rects.length === 0 || !text) return null;
    const last = range.getBoundingClientRect();
    const view = viewRef.current?.getBoundingClientRect();
    const scroller = scrollRef.current.getBoundingClientRect();
    // The Highlight button sits above the selection, centred on it; below it when the toolbar is too close.
    const below = last.top - scroller.top < 48;
    return {
      page,
      rects,
      text,
      at: { x: (last.left + last.right) / 2 - (view?.left ?? 0), y: (below ? last.bottom : last.top) - (view?.top ?? 0), below },
    };
  };

  const readSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
    return pickRange(selection.getRangeAt(0));
  };

  /** The current search match as a highlight (how the keyboard highlights text). */
  const readSearchMatch = () => {
    const search = searchLive.current;
    if (!search || search.current === 0) return null;
    const span = scrollRef.current?.querySelector<HTMLElement>(`[data-pdf-page="${search.page}"] .pdf-page__match--current`);
    const node = span?.firstChild;
    if (!span || !node || node.nodeType !== Node.TEXT_NODE) return null;
    const at = Number(span.dataset.matchAt ?? -1);
    if (at < 0) return null;
    const range = document.createRange();
    range.setStart(node, at);
    range.setEnd(node, Math.min(at + search.query.length, node.textContent?.length ?? 0));
    return pickRange(range);
  };

  /**
   * Highlights the current search match, once its page is drawn (it may still be on its way). One
   * attempt at a time; it gives up when the search moves on, and says so when the page never comes.
   */
  const highlightSearchMatch = () => {
    const wanted = searchLive.current;
    if (!wanted || wanted.current === 0 || matchRetry.current !== null) return;
    const attempt = (tries: number) => {
      matchRetry.current = null;
      const now = searchLive.current;
      if (!now || now.query !== wanted.query || now.current !== wanted.current) return;
      const picked = readSearchMatch();
      if (picked) highlightSelection(picked);
      else if (tries === 0) notify(copy.failedHighlight);
      else {
        if (tries === 20) goTo(wanted.page);
        matchRetry.current = window.setTimeout(() => attempt(tries - 1), 100);
      }
    };
    attempt(20);
  };

  const highlightSelection = (picked = readSelection()) => {
    if (!picked) return;
    window.getSelection()?.removeAllRanges();
    setPendingText(null);
    scrollRef.current?.focus({ preventScroll: true });
    void addHighlight({ page: picked.page, kind: 'text', color, rects: picked.rects, text: picked.text });
  };

  /** Removes a highlight; focus goes to `focusNext` (or the pages) instead of falling to the page body. */
  const removeHighlight = async (id: string, focusNext?: () => HTMLElement | null) => {
    try {
      await highlights.remove(id);
      setSaved((current) => ({ ...current, highlights: current.highlights.filter((item) => item.id !== id) }));
      setSelectedHighlight(null);
      window.requestAnimationFrame(() => (focusNext?.() ?? scrollRef.current)?.focus({ preventScroll: true }));
    } catch (error) {
      notify(error instanceof PdfNoteUnsavedError ? error.message : copy.failedRemove);
    }
  };

  const [area, setArea] = useState<{ page: number; start: { x: number; y: number }; end: { x: number; y: number } } | null>(null);
  const onPagePointerDown = (event: PointerEvent<HTMLDivElement>, page: number) => {
    if (!areaMode || event.button !== 0) return;
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    const point = { x: event.clientX - box.left, y: event.clientY - box.top };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setArea({ page, start: point, end: point });
  };
  const onPagePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!area) return;
    const box = event.currentTarget.getBoundingClientRect();
    setArea({ ...area, end: { x: event.clientX - box.left, y: event.clientY - box.top } });
  };
  const onPagePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!area) return;
    const box = event.currentTarget.getBoundingClientRect();
    const left = Math.min(area.start.x, area.end.x);
    const top = Math.min(area.start.y, area.end.y);
    const rect = toPageRect(
      { left: box.left + left, top: box.top + top, width: Math.abs(area.end.x - area.start.x), height: Math.abs(area.end.y - area.start.y) },
      box,
    );
    setArea(null);
    if (rect && rect[2] > 0.01 && rect[3] > 0.01) {
      setAreaMode(false);
      void addHighlight({ page: area.page, kind: 'area', color, rects: [rect], text: '' });
    }
  };

  // ------------------------------------------------------------------ keyboard

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    const typing = target.closest('input, textarea, [role="menu"], .doku-popover');
    const mod = event.ctrlKey || event.metaKey;
    // Escape first leaves area mode, drops the Highlight button or clears the search; then it closes the PDF.
    if (event.key === 'Escape' && !target.closest('.doku-popover, [aria-expanded="true"]')) {
      if (areaMode || area) {
        event.preventDefault();
        setAreaMode(false);
        setArea(null);
      } else if (pendingText) {
        event.preventDefault();
        setPendingText(null);
        window.getSelection()?.removeAllRanges();
      } else if (target === searchRef.current && query !== '') {
        event.preventDefault();
        setQuery('');
        setSearch(null);
      }
      return;
    }
    if (mod && event.key.toLowerCase() === 'f') {
      event.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
      return;
    }
    if (mod) return;
    if (typing) return;
    if (event.key === 'h' || event.key === 'H') {
      const picked = readSelection();
      if (picked) {
        event.preventDefault();
        highlightSelection(picked);
      } else if (search && search.current > 0) {
        event.preventDefault();
        highlightSearchMatch();
      }
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      changeZoom(zoom * 1.2);
    } else if (event.key === '-') {
      event.preventDefault();
      changeZoom(zoom / 1.2);
    } else if (event.key === 'Delete' && selectedHighlight && target.closest('[data-highlight-id]')) {
      event.preventDefault();
      void removeHighlight(selectedHighlight);
    } else if (event.key === 'PageDown' && !target.closest('[data-pdf-scroll]')) {
      event.preventDefault();
      goTo(currentPage + 1);
    } else if (event.key === 'PageUp' && !target.closest('[data-pdf-scroll]')) {
      event.preventDefault();
      goTo(currentPage - 1);
    }
  };

  const onMouseUp = (event: React.MouseEvent<HTMLDivElement>) => {
    if (areaMode) return;
    const { clientX, clientY } = event;
    const sheet = (event.target as HTMLElement).closest<HTMLElement>('[data-pdf-page]');
    window.setTimeout(() => {
      const picked = readSelection();
      setPendingText(picked);
      if (picked || !sheet) return;
      // A click on highlighted text selects that highlight.
      const box = sheet.getBoundingClientRect();
      const x = (clientX - box.left) / box.width;
      const y = (clientY - box.top) / box.height;
      const hit = (byPage.get(Number(sheet.dataset.pdfPage)) ?? []).find((highlight) =>
        highlight.rects.some(([left, top, width, height]) => x >= left && x <= left + width && y >= top && y <= top + height),
      );
      if (!hit) return;
      setSelectedHighlight(hit.id);
      sheet.querySelector<HTMLElement>(`[data-highlight-id="${hit.id}"]`)?.focus({ preventScroll: true });
    }, 0);
  };

  const byPage = useMemo(() => {
    const map = new Map<number, PdfHighlight[]>();
    for (const highlight of saved.highlights) map.set(highlight.page, [...(map.get(highlight.page) ?? []), highlight]);
    return map;
  }, [saved.highlights]);

  const title = path.split('/').pop() ?? path;
  const pages = sizes.length;

  return (
    <section
      className={`overlay-page pdf-viewer${inverted ? ' pdf-viewer--inverted' : ''}`}
      aria-labelledby={headingId}
      data-testid="pdf-viewer"
      ref={viewRef}
      onKeyDown={onKeyDown}
    >
      <header className="overlay-page__header">
        <div className="overlay-page__title-row">
          <span className="overlay-page__icon" aria-hidden="true">
            <Icon name="file-earmark-pdf" size={20} />
          </span>
          <h2 id={headingId} ref={headingRef} className="overlay-page__title pdf-viewer__title" tabIndex={-1} title={path}>
            {title}
          </h2>
          <div className="pdf-viewer__actions">
            <IconButton label={copy.zoomOut} size="sm" shortcut="-" disabled={!source} onClick={() => changeZoom(zoom / 1.2)}>
              <Icon name="zoom-out" size={16} />
            </IconButton>
            <span className="pdf-viewer__zoom" aria-live="polite">
              {fill(copy.zoomValue, { value: format.format(Math.round(zoom * 100)) })}
            </span>
            <IconButton label={copy.zoomIn} size="sm" shortcut="+" disabled={!source} onClick={() => changeZoom(zoom * 1.2)}>
              <Icon name="zoom-in" size={16} />
            </IconButton>
            <IconButton label={copy.fitWidth} size="sm" disabled={!source} onClick={fitWidth}>
              <Icon name="arrows-expand-vertical" size={16} />
            </IconButton>
            <IconButton label={copy.invert} size="sm" aria-pressed={inverted} onClick={() => setInverted((value) => !value)}>
              <Icon name="circle-half" size={16} />
            </IconButton>
            <IconButton
              label={copy.sidebar}
              size="sm"
              aria-pressed={sidebar !== null}
              onClick={() => setSidebar((value) => (value ? null : 'highlights'))}
            >
              <Icon name="layout-sidebar" size={16} />
            </IconButton>
          </div>
          <IconButton label={copy.close} onClick={onClose}>
            <Icon name="x-lg" size={16} />
          </IconButton>
        </div>
        <div className="overlay-page__toolbar pdf-viewer__toolbar">
          <div className="pdf-viewer__pages">
            <IconButton label={copy.previousPage} size="sm" disabled={!source || currentPage <= 1} onClick={() => goTo(currentPage - 1)}>
              <Icon name="chevron-up" size={16} />
            </IconButton>
            <label htmlFor={pageFieldId} className="pdf-viewer__page-label">
              {copy.page}
            </label>
            <Input
              id={pageFieldId}
              className="pdf-viewer__page-field"
              inputMode="numeric"
              value={pageText}
              disabled={!source}
              onChange={(event) => setPageText(event.target.value.replace(/\D/g, ''))}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                goTo(Number(pageText) || currentPage);
              }}
              onBlur={() => setPageText(String(currentPage))}
            />
            <span className="pdf-viewer__page-count">{fill(copy.pageOf, { count: format.format(pages) })}</span>
            <IconButton label={copy.nextPage} size="sm" disabled={!source || currentPage >= pages} onClick={() => goTo(currentPage + 1)}>
              <Icon name="chevron-down" size={16} />
            </IconButton>
          </div>
          <div className="pdf-viewer__search">
            <label htmlFor={searchId} className="sr-only">
              {copy.searchLabel}
            </label>
            <Icon name="search" size={14} className="pdf-viewer__search-icon" />
            <Input
              ref={searchRef}
              id={searchId}
              type="search"
              className="pdf-viewer__search-input"
              placeholder={copy.searchLabel}
              value={query}
              disabled={!source}
              onChange={(event) => {
                setQuery(event.target.value);
                if (event.target.value.trim() === '') setSearch(null);
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                void runSearch(event.shiftKey ? -1 : 1);
              }}
            />
            <IconButton label={copy.searchPrevious} size="sm" disabled={!search || searchTotal === 0} onClick={() => void runSearch(-1)}>
              <Icon name="chevron-up" size={14} />
            </IconButton>
            <IconButton label={copy.searchNext} size="sm" disabled={!search || searchTotal === 0} onClick={() => void runSearch(1)}>
              <Icon name="chevron-down" size={14} />
            </IconButton>
            <IconButton
              label={copy.highlightMatch}
              size="sm"
              shortcut="H"
              disabled={!search || search.current === 0}
              onClick={() => highlightSearchMatch()}
            >
              <Icon name="highlighter" size={14} />
            </IconButton>
            <span className="pdf-viewer__search-status" role="status">
              {searchStatus}
            </span>
          </div>
          <div className="pdf-viewer__annotate">
            <ColorChoice value={color} onChange={setColor} />
            <IconButton
              label={copy.highlightArea}
              size="sm"
              aria-pressed={areaMode}
              disabled={!source}
              onClick={() => setAreaMode((value) => !value)}
            >
              <Icon name="bounding-box" size={16} />
            </IconButton>
          </div>
        </div>
      </header>
      <div className="pdf-viewer__body">
        {sidebar ? (
          <aside className="pdf-viewer__sidebar" aria-label={copy.sidebar}>
            <SegmentedControl<'outline' | 'highlights'>
              ariaLabel={copy.sidebar}
              fullWidth
              value={sidebar}
              onChange={setSidebar}
              options={[
                { value: 'highlights', label: copy.highlights },
                { value: 'outline', label: copy.outline },
              ]}
            />
            {sidebar === 'outline' ? (
              outline && outline.length === 0 ? (
                <p className="pdf-viewer__empty">{copy.noOutline}</p>
              ) : (
                <OutlineList items={outline ?? []} onGo={(page) => goTo(page)} />
              )
            ) : saved.highlights.length === 0 ? (
              <p className="pdf-viewer__empty">{copy.noHighlights}</p>
            ) : (
              <ul className="pdf-viewer__highlight-list">
                {[...saved.highlights]
                  .sort((a, b) => a.page - b.page || a.rects[0]![1] - b.rects[0]![1])
                  .map((highlight) => (
                    <li key={highlight.id} className="pdf-viewer__highlight-item" data-pdf-color={highlight.color}>
                      <button
                        type="button"
                        className="pdf-viewer__highlight-go"
                        aria-current={selectedHighlight === highlight.id ? 'true' : undefined}
                        onClick={() => {
                          setSelectedHighlight(highlight.id);
                          goTo(highlight.page, true);
                        }}
                      >
                        <span className="pdf-viewer__highlight-page">{fill(copy.pageAria, { page: format.format(highlight.page) })}</span>
                        <span className="pdf-viewer__highlight-text">{highlight.text || fill(copy.areaLabel, { page: highlight.page })}</span>
                      </button>
                      <IconButton label={copy.openBlock} size="sm" onClick={() => openNote(saved.note)}>
                        <Icon name="box-arrow-up-right" size={14} />
                      </IconButton>
                      <IconButton
                        label={copy.remove}
                        size="sm"
                        onClick={(event) => {
                          const item = event.currentTarget.closest('li');
                          const next = item?.nextElementSibling ?? item?.previousElementSibling;
                          void removeHighlight(highlight.id, () =>
                            next?.isConnected ? next.querySelector<HTMLElement>('.pdf-viewer__highlight-go') : null,
                          );
                        }}
                      >
                        <Icon name="trash" size={14} />
                      </IconButton>
                    </li>
                  ))}
              </ul>
            )}
          </aside>
        ) : null}
        <div
          className={`pdf-viewer__scroll${areaMode ? ' pdf-viewer__scroll--area' : ''}`}
          ref={scrollRef}
          onScroll={onScroll}
          onMouseUp={onMouseUp}
          tabIndex={0}
          data-pdf-scroll=""
          aria-label={title}
          aria-describedby={`${headingId}-keys`}
        >
          <p id={`${headingId}-keys`} className="sr-only">
            {copy.keys}
          </p>
          {failed ? (
            <p className="pdf-viewer__state pdf-viewer__state--error" role="alert">
              <Icon name="exclamation-triangle" size={16} />
              {copy.failed}
            </p>
          ) : !source ? (
            <p className="pdf-viewer__state" role="status">
              {copy.opening}
            </p>
          ) : (
            sizes.map((size, index) => (
              <PdfPage
                key={index + 1}
                source={source}
                number={index + 1}
                width={size.width * zoom}
                height={size.height * zoom}
                zoom={zoom}
                scroller={scrollRef}
                label={fill(copy.pageAria, { page: format.format(index + 1) })}
                highlights={byPage.get(index + 1) ?? []}
                selected={selectedHighlight}
                highlightLabel={(highlight) =>
                  fill(copy.highlightAria, {
                    page: format.format(highlight.page),
                    text: highlight.text || fill(copy.areaLabel, { page: highlight.page }),
                  })
                }
                onSelectHighlight={setSelectedHighlight}
                searchQuery={search?.query ?? ''}
                currentMatch={search && search.page === index + 1 ? search.ordinal : 0}
                area={area?.page === index + 1 ? area : null}
                onPointerDown={(event) => onPagePointerDown(event, index + 1)}
                onPointerMove={onPagePointerMove}
                onPointerUp={onPagePointerUp}
              />
            ))
          )}
        </div>
      </div>
      {pendingText ? (
        <div
          className={`pdf-viewer__selection-action${pendingText.at.below ? ' pdf-viewer__selection-action--below' : ''}`}
          style={{ left: pendingText.at.x, top: pendingText.at.y }}
        >
          <button
            type="button"
            className="pdf-viewer__highlight-button"
            data-pdf-color={color}
            aria-keyshortcuts="H"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => highlightSelection(pendingText)}
          >
            <Icon name="highlighter" size={14} />
            {copy.highlight}
            <kbd aria-hidden="true">H</kbd>
          </button>
        </div>
      ) : null}
    </section>
  );
}

function ColorChoice({ value, onChange }: { value: PdfHighlightColor; onChange: (color: PdfHighlightColor) => void }) {
  const copy = useDict().pdf;
  const popover = usePopover();
  return (
    <div className="pdf-viewer__control" ref={popover.containerRef}>
      <IconButton
        ref={popover.triggerRef}
        size="sm"
        label={fill(copy.colorValue, { color: copy.colors[value] })}
        aria-haspopup="dialog"
        aria-expanded={popover.open}
        aria-controls={popover.open ? popover.panelId : undefined}
        onClick={popover.toggle}
      >
        <span className="pdf-viewer__color-dot" data-pdf-color={value} aria-hidden="true" />
      </IconButton>
      <Popover controller={popover} label={copy.color} className="pdf-viewer__colors">
        {PDF_HIGHLIGHT_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            className="pdf-viewer__swatch"
            data-pdf-color={color}
            aria-label={copy.colors[color]}
            aria-pressed={color === value}
            title={copy.colors[color]}
            onClick={() => {
              onChange(color);
              popover.close({ restoreFocus: true });
            }}
          />
        ))}
      </Popover>
    </div>
  );
}

function OutlineList({ items, onGo }: { items: PdfOutlineItem[]; onGo: (page: number) => void }) {
  return (
    <ul className="pdf-viewer__outline">
      {items.map((item, index) => (
        <li key={`${index}-${item.title}`}>
          <button type="button" className="pdf-viewer__outline-item" disabled={item.page === null} onClick={() => item.page && onGo(item.page)}>
            {item.title}
          </button>
          {item.items.length > 0 ? <OutlineList items={item.items} onGo={onGo} /> : null}
        </li>
      ))}
    </ul>
  );
}

interface PdfPageProps {
  source: PdfSource;
  number: number;
  width: number;
  height: number;
  zoom: number;
  scroller: React.RefObject<HTMLDivElement>;
  label: string;
  highlights: PdfHighlight[];
  selected: string | null;
  highlightLabel: (highlight: PdfHighlight) => string;
  onSelectHighlight: (id: string) => void;
  searchQuery: string;
  /** Which match of the search on this page is the current one (1-based; 0 for none). */
  currentMatch: number;
  area: { start: { x: number; y: number }; end: { x: number; y: number } } | null;
  onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLDivElement>) => void;
}

/** One page: drawn when it comes near the view, again when the zoom changes. */
function PdfPage(props: PdfPageProps) {
  const { source, number, width, height, zoom, scroller, searchQuery, currentMatch } = props;
  const pageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined');
  const [textReady, setTextReady] = useState(0);

  useEffect(() => {
    const element = pageRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), {
      root: scroller.current,
      rootMargin: '100% 0px',
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [scroller]);

  useEffect(() => {
    if (!visible) {
      // A page far from the view gives its pixels back (a long PDF would otherwise keep them all).
      if (canvasRef.current) {
        canvasRef.current.width = 0;
        canvasRef.current.height = 0;
      }
      textRef.current?.replaceChildren();
      return undefined;
    }
    let cancelled = false;
    const tasks: { cancel: () => void }[] = [];
    source
      .page(number)
      .then((page) => {
        if (cancelled || !canvasRef.current || !textRef.current) return;
        const drawing = page.render(canvasRef.current, zoom);
        const text = page.renderText(textRef.current, zoom);
        tasks.push(drawing, text);
        drawing.promise.catch(() => undefined);
        text.promise.then(() => !cancelled && setTextReady((value) => value + 1)).catch(() => undefined);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      for (const task of tasks) task.cancel();
    };
  }, [number, source, visible, zoom]);

  // Search: the text runs of this page that hold the query are marked, the current match apart
  // (`data-match-at` says where it starts in its run, for the keyboard highlight).
  useEffect(() => {
    const layer = textRef.current;
    if (!layer) return;
    const wanted = searchQuery.trim().toLocaleLowerCase();
    let seen = 0;
    for (const span of layer.querySelectorAll<HTMLElement>('span')) {
      const text = (span.textContent ?? '').toLocaleLowerCase();
      let current = -1;
      if (wanted !== '') {
        for (let at = text.indexOf(wanted); at >= 0; at = text.indexOf(wanted, at + wanted.length)) {
          seen += 1;
          if (seen === currentMatch) current = at;
        }
      }
      span.classList.toggle('pdf-page__match', wanted !== '' && text.includes(wanted));
      span.classList.toggle('pdf-page__match--current', current >= 0);
      if (current >= 0) span.dataset.matchAt = String(current);
      else delete span.dataset.matchAt;
    }
  }, [currentMatch, searchQuery, textReady]);

  const box = props.area
    ? {
        left: Math.min(props.area.start.x, props.area.end.x),
        top: Math.min(props.area.start.y, props.area.end.y),
        width: Math.abs(props.area.end.x - props.area.start.x),
        height: Math.abs(props.area.end.y - props.area.start.y),
      }
    : null;

  return (
    <div
      ref={pageRef}
      className="pdf-page"
      data-pdf-page={number}
      role="group"
      aria-label={props.label}
      style={{ width, height, '--scale-factor': zoom, '--total-scale-factor': zoom, '--user-unit': 1 } as React.CSSProperties}
      onPointerDown={props.onPointerDown}
      onPointerMove={props.onPointerMove}
      onPointerUp={props.onPointerUp}
    >
      <canvas ref={canvasRef} className="pdf-page__canvas" aria-hidden="true" />
      <div ref={textRef} className="pdf-page__text textLayer" />
      <div className="pdf-page__highlights">
        {props.highlights.map((highlight) => (
          <div
            key={highlight.id}
            className={`pdf-highlight${props.selected === highlight.id ? ' pdf-highlight--selected' : ''}`}
            data-highlight-id={highlight.id}
            data-pdf-color={highlight.color}
            role="button"
            tabIndex={0}
            aria-label={props.highlightLabel(highlight)}
            aria-pressed={props.selected === highlight.id}
            onFocus={() => props.onSelectHighlight(highlight.id)}
            onClick={() => props.onSelectHighlight(highlight.id)}
          >
            {highlight.rects.map(([x, y, w, h], index) => (
              <span
                key={index}
                className="pdf-highlight__rect"
                style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }}
              />
            ))}
          </div>
        ))}
      </div>
      {box ? <div className="pdf-page__area" style={box} /> : null}
    </div>
  );
}
