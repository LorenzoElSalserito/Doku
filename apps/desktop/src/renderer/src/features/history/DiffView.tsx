import { Fragment, useMemo, useState, type ReactNode } from 'react';
import type { DiffRow, DiffSegment, TextDiff } from '@doku/domain';
import { Icon } from '@doku/ui';

/** Unchanged lines shown around each change; longer unchanged stretches fold. */
const CONTEXT = 3;
/** Fewer hidden lines than this are not worth a fold. */
const MIN_FOLD = 4;
/** Rows drawn at first, and added by each "show more": a rewritten long note stays responsive. */
const PAGE = 1500;

interface DiffViewProps {
  diff: TextDiff;
  leftLabel: string;
  rightLabel: string;
  /** "Show {{count}} unchanged lines". */
  unchangedLabel: string;
  /** "Show {{count}} more lines". */
  moreLabel: string;
}

type Block = { kind: 'rows'; rows: DiffRow[] } | { kind: 'fold'; id: number; rows: DiffRow[] };

/** Rows in blocks: the changes with a little context, and folds for long unchanged stretches. */
function blocksOf(rows: readonly DiffRow[]): Block[] {
  const blocks: Block[] = [];
  let index = 0;
  while (index < rows.length) {
    if (rows[index]!.kind !== 'same') {
      const start = index;
      while (index < rows.length && rows[index]!.kind !== 'same') index += 1;
      blocks.push({ kind: 'rows', rows: rows.slice(start, index) });
      continue;
    }
    const start = index;
    while (index < rows.length && rows[index]!.kind === 'same') index += 1;
    const run = rows.slice(start, index);
    const keepBefore = start === 0 ? 0 : CONTEXT;
    const keepAfter = index === rows.length ? 0 : CONTEXT;
    if (run.length - keepBefore - keepAfter < MIN_FOLD) {
      blocks.push({ kind: 'rows', rows: run });
      continue;
    }
    if (keepBefore) blocks.push({ kind: 'rows', rows: run.slice(0, keepBefore) });
    blocks.push({ kind: 'fold', id: start, rows: run.slice(keepBefore, run.length - keepAfter) });
    if (keepAfter) blocks.push({ kind: 'rows', rows: run.slice(run.length - keepAfter) });
  }
  return blocks;
}

function Side({ segments, line }: { segments: DiffSegment[] | null; line: number | null }) {
  if (!segments) return <div className="history-diff__cell history-diff__cell--empty" role="cell" />;
  return (
    <div className="history-diff__cell" role="cell">
      <span className="history-diff__line" aria-hidden="true">
        {line}
      </span>
      <span className="history-diff__text">
        {segments.map((segment, index) =>
          segment.changed ? (
            <mark key={index} className="history-diff__word">
              {segment.text}
            </mark>
          ) : (
            <Fragment key={index}>{segment.text}</Fragment>
          ),
        )}
        {/* an empty line keeps its height */}
        {segments.every((segment) => segment.text === '') ? '\u200B' : null}
      </span>
    </div>
  );
}

/** Two versions of a note side by side, the changed words marked (PRD V2.16). */
export function DiffView({ diff, leftLabel, rightLabel, unchangedLabel, moreLabel }: DiffViewProps) {
  const blocks = useMemo(() => blocksOf(diff.rows), [diff]);
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const [limit, setLimit] = useState(PAGE);
  const row = (item: DiffRow, key: string) => (
    <div key={key} className={`history-diff__row history-diff__row--${item.kind}`} role="row">
      <Side segments={item.left} line={item.leftLine} />
      <Side segments={item.right} line={item.rightLine} />
    </div>
  );

  // The rows and folds to draw, up to `limit` rows; `hidden` counts the rows after them.
  const visible = { nodes: [] as ReactNode[], hidden: 0 };
  let drawn = 0;
  blocks.forEach((block, blockIndex) => {
    const shown = block.kind === 'rows' || open.has(block.id);
    if (drawn >= limit) {
      // A fold still to come is one line (its button), not the lines it hides.
      visible.hidden += shown ? block.rows.length : 1;
      return;
    }
    if (!shown) {
      drawn += 1;
      visible.nodes.push(
        <div key={`fold:${block.id}`} className="history-diff__fold" role="row">
          <div role="cell">
            <button type="button" className="history-diff__fold-button" onClick={() => setOpen((current) => new Set(current).add(block.id))}>
              <Icon name="arrows-expand" size={12} />
              {unchangedLabel.replace('{{count}}', String(block.rows.length))}
            </button>
          </div>
        </div>,
      );
      return;
    }
    const room = Math.min(block.rows.length, limit - drawn);
    block.rows.slice(0, room).forEach((item, index) => visible.nodes.push(row(item, `${blockIndex}:${index}`)));
    drawn += room;
    visible.hidden += block.rows.length - room;
  });

  return (
    <div className="history-diff" role="table" aria-label={`${leftLabel} · ${rightLabel}`}>
      <div className="history-diff__head" role="row">
        <span role="columnheader">{leftLabel}</span>
        <span role="columnheader">{rightLabel}</span>
      </div>
      {visible.nodes}
      {visible.hidden > 0 ? (
        <div className="history-diff__fold" role="row">
          <div role="cell">
            <button type="button" className="history-diff__fold-button" onClick={() => setLimit((current) => current + PAGE)}>
              <Icon name="arrows-expand" size={12} />
              {moreLabel.replace('{{count}}', String(visible.hidden))}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
