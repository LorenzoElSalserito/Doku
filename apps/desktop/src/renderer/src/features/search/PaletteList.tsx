/**
 * Virtualized list of the palette (PLAN K3.3): only the rows in view (plus a
 * few above and below) are in the DOM, so ten thousand notes scroll smoothly.
 * Rows have fixed heights per kind (`ROW_HEIGHT`).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon, Kbd, formatShortcut } from '@doku/ui';
import type { Dictionary } from '../../i18n/keys.js';
import { ROW_HEIGHT, isSelectable, type PaletteRow } from './paletteRows.js';

const OVERSCAN = 6;

interface PaletteListProps {
  id: string;
  label: string;
  rows: PaletteRow[];
  /** Changes only when the rows do: the list scrolls back to the top. */
  rowsKey: string;
  activeIndex: number;
  optionId: (index: number) => string;
  copy: Dictionary['palette'];
  onHover: (index: number) => void;
  onChoose: (index: number) => void;
}

/** `text` with the characters at `indices` emphasized. */
function Fuzzy({ text, indices }: { text: string; indices: number[] }) {
  if (indices.length === 0) return <>{text}</>;
  const marked = new Set(indices);
  const parts: ReactNode[] = [];
  let run = '';
  let runMarked = false;
  const flush = (key: number) => {
    if (!run) return;
    parts.push(runMarked ? <mark key={key}>{run}</mark> : run);
    run = '';
  };
  [...text].forEach((char, index) => {
    const isMarked = marked.has(index);
    if (isMarked !== runMarked) {
      flush(index);
      runMarked = isMarked;
    }
    run += char;
  });
  flush(text.length);
  return <>{parts}</>;
}

/** `text` with the `[start, end)` ranges highlighted. */
function Ranges({ text, ranges }: { text: string; ranges: [number, number][] }) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(<mark key={start}>{text.slice(start, end)}</mark>);
    cursor = end;
  }
  parts.push(text.slice(cursor));
  return <>{parts}</>;
}

function folderOf(path: string): string {
  const slash = path.lastIndexOf('/');
  return slash < 0 ? '' : path.slice(0, slash);
}

function RowContent({ row, copy }: { row: PaletteRow; copy: Dictionary['palette'] }) {
  switch (row.kind) {
    case 'header':
      return <span className="palette__header-label">{row.label}</span>;
    case 'command':
      return (
        <>
          <span className="palette__primary">
            <Fuzzy text={row.command.label} indices={row.indices} />
          </span>
          {row.showCategory ? <span className="palette__secondary">{row.command.categoryLabel}</span> : null}
          {row.command.shortcut ? <Kbd>{formatShortcut(row.command.shortcut)}</Kbd> : null}
        </>
      );
    case 'note':
      return (
        <>
          <Icon name="file-earmark-text" size={16} className="palette__icon" />
          <span className="palette__stack">
            <span className="palette__primary">
              <Fuzzy text={row.label} indices={row.indices} />
              {row.label !== row.note.title ? (
                <span className="palette__alias-of"> · {row.note.title}</span>
              ) : null}
            </span>
            <span className="palette__secondary">{folderOf(row.note.path) || '/'}</span>
          </span>
        </>
      );
    case 'create':
      return (
        <>
          <Icon name="plus-lg" size={16} className="palette__icon" />
          <span className="palette__primary">{copy.createNote.replace('{{name}}', row.name)}</span>
        </>
      );
    case 'result':
      return (
        <>
          <Icon name="file-earmark-text" size={16} className="palette__icon" />
          <span className="palette__stack">
            <span className="palette__primary">{row.result.title}</span>
            <span className="palette__secondary">{row.result.path}</span>
          </span>
          {row.result.matchCount > 0 ? (
            <span className="palette__count">{row.result.matchCount}</span>
          ) : null}
        </>
      );
    case 'match':
      return (
        <>
          <span className="palette__line" aria-hidden="true">
            {row.match.line + 1}
          </span>
          <span className="palette__match">
            <Ranges text={row.match.text} ranges={row.match.ranges} />
          </span>
        </>
      );
    case 'more':
      return (
        <span className="palette__secondary">
          {copy.moreLines.replace('{{count}}', String(row.count))}
        </span>
      );
  }
}

/** Accessible name of an option: what a screen reader says when it is active. */
function optionLabel(row: PaletteRow, copy: Dictionary['palette']): string | undefined {
  if (row.kind === 'match')
    return `${copy.line.replace('{{line}}', String(row.match.line + 1))}: ${row.match.text}`;
  if (row.kind === 'command' && row.command.shortcut)
    return `${row.command.label}, ${formatShortcut(row.command.shortcut)}`;
  return undefined;
}

export function PaletteList({
  id,
  label,
  rows,
  rowsKey,
  activeIndex,
  optionId,
  copy,
  onHover,
  onChoose,
}: PaletteListProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(400);

  const offsets = useMemo(() => {
    const result = [0];
    for (const row of rows) result.push(result[result.length - 1]! + ROW_HEIGHT[row.kind]);
    return result;
  }, [rows]);
  const total = offsets[offsets.length - 1]!;

  useLayoutEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    setViewport(node.clientHeight || 400);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setViewport(node.clientHeight || 400));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // New rows (another query or mode) start from the top.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    setScrollTop(0);
  }, [rowsKey]);

  // Keep the active row in view.
  useEffect(() => {
    const node = scrollRef.current;
    if (!node || activeIndex < 0) return;
    const top = offsets[activeIndex]!;
    const bottom = offsets[activeIndex + 1]!;
    // The header above the first option of a group comes into view with it.
    const previous = rows[activeIndex - 1];
    const reveal = previous?.kind === 'header' ? offsets[activeIndex - 1]! : top;
    if (reveal < node.scrollTop) node.scrollTop = reveal;
    else if (bottom > node.scrollTop + node.clientHeight)
      node.scrollTop = bottom - node.clientHeight;
    // Not on every render: a scroll by wheel stays where the user put it.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on rowsKey
  }, [activeIndex, rowsKey]);

  let first = 0;
  while (first < rows.length && offsets[first + 1]! <= scrollTop) first += 1;
  let last = first;
  while (last < rows.length && offsets[last]! < scrollTop + viewport) last += 1;
  const start = Math.max(0, first - OVERSCAN);
  const end = Math.min(rows.length, last + OVERSCAN);

  return (
    <div
      ref={scrollRef}
      className="palette__scroll"
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      <div
        id={id}
        role="listbox"
        aria-label={label}
        className="palette__list"
        style={{ height: total }}
      >
        {rows.slice(start, end).map((row, offset) => {
          const index = start + offset;
          const style = { top: offsets[index], height: ROW_HEIGHT[row.kind] };
          if (!isSelectable(row)) {
            return (
              <div
                key={row.key}
                role="presentation"
                className={`palette__row palette__row--${row.kind}`}
                style={style}
              >
                <RowContent row={row} copy={copy} />
              </div>
            );
          }
          return (
            <div
              key={row.key}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              aria-label={optionLabel(row, copy)}
              className={`palette__row palette__row--${row.kind}${index === activeIndex ? ' palette__row--active' : ''}`}
              style={style}
              onMouseMove={() => {
                if (index !== activeIndex) onHover(index);
              }}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onChoose(index)}
            >
              <RowContent row={row} copy={copy} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
