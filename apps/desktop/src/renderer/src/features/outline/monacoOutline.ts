import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import {
  ancestorsOf,
  blockAtLine,
  blockTitle,
  collapsedBlockLines,
  indentBlock,
  moveBlock,
  moveBlockTo,
  outdentBlock,
  parseOutline,
  splitBlock,
  type BlockEdit,
  type Caret,
  type Outline,
} from '@doku/domain';
import { restoreViewState } from '../workspace/editorViewStates.js';
import { applyMinimalEdit } from '../workspace/monacoTextEdit.js';

/**
 * Outline mode in Monaco (PRD V2.6.1–V2.6.2). The file stays a Markdown
 * list; the editor only presents it as blocks:
 * - the `-` of each item drawn as a bullet: click to zoom into the block,
 *   drag to move it with its children;
 * - folding by block (triangles on hover), blocks written `collapsed:: true`
 *   start folded, unless the caret is in them;
 * - zoom: everything outside the block is hidden, a breadcrumb leads back;
 * - keys: Enter new block, Tab / Shift+Tab indent with children, Alt+↑/↓
 *   move, Ctrl/Cmd+↑/↓ fold and unfold, Alt+→/← zoom in and out, Esc
 *   selects the block and ↑/↓ then move the selection.
 * Every edit is one undoable change.
 */

export interface OutlineZoom {
  /** 0-based first line of the zoomed block. */
  line: number;
  title: string;
  crumbs: Array<{ line: number; title: string }>;
}

export interface EditorOutlineSource {
  /** Identity of the open document: a new key resets zoom and folds. */
  documentKey: string;
  labels: { bullet: string };
  onZoomChange: (zoom: OutlineZoom | null) => void;
}

export type OutlineCommand =
  | 'indent'
  | 'outdent'
  | 'moveUp'
  | 'moveDown'
  | 'collapse'
  | 'expand'
  | 'zoomIn'
  | 'zoomOut'
  | 'selectBlock';

/**
 * How the note reached the editor. Blocks written as closed are closed when it
 * is `new`; one that comes `back` has the folds it was left with, and a
 * `renamed` one keeps those on screen: closing a block again would move the
 * caret out of it, and what is typed next into its title.
 */
export type NoteArrival = 'new' | 'back' | 'renamed';

export interface OutlineHandle {
  refresh: (arrival: NoteArrival) => void;
  /** False while the blocks written as closed are still to be closed: the view is not the note's own yet. */
  settled: () => boolean;
  /**
   * Runs `write`, which replaces the whole text. Monaco keeps the hidden lines
   * of the text before: a fold on the same lines would then look open.
   */
  replaceText: (write: () => void) => void;
  zoomTo: (line: number | null) => void;
  run: (command: OutlineCommand) => boolean;
  dispose: () => void;
}

const outlineModels = new WeakSet<monaco.editor.ITextModel>();
let foldingRegistered = false;

function registerFolding(): void {
  if (foldingRegistered) return;
  foldingRegistered = true;
  monaco.languages.registerFoldingRangeProvider('markdown', {
    provideFoldingRanges: (model) => {
      if (!outlineModels.has(model)) return [];
      return parseOutline(model.getValue())
        .blocks.filter((block) => block.subtreeEnd > block.startLine)
        .map((block) => ({ start: block.startLine + 1, end: block.subtreeEnd + 1 }));
    },
  });
}

interface FoldingRegions {
  length: number;
  getStartLineNumber(index: number): number;
  isCollapsed(index: number): boolean;
}
interface FoldingModelLike {
  regions: FoldingRegions;
  onDidChange: (listener: () => void) => monaco.IDisposable;
}
interface FoldingContribution {
  getFoldingModel(): Promise<FoldingModelLike | null> | null;
}

/** Monaco's hidden areas (used by its own folding); not in the public typings. */
function setHiddenAreas(editor: monaco.editor.ICodeEditor, ranges: monaco.IRange[]): void {
  (editor as unknown as { setHiddenAreas: (r: monaco.IRange[]) => void }).setHiddenAreas(ranges);
}

const BULLET_MARKERS = new Set(['-', '*', '+']);

/** Monaco's `lineDecorationsWidth`, and what it adds to it for the folding controls. */
const LINE_DECORATIONS_WIDTH = 10;
const FOLDING_CONTROLS_WIDTH = 16;

export function attachOutline(
  editor: monaco.editor.IStandaloneCodeEditor,
  getSource: () => EditorOutlineSource | null,
  arrival: NoteArrival,
): OutlineHandle {
  registerFolding();
  const active = editor.createContextKey<boolean>('dokuOutline', false);
  const blockSelected = editor.createContextKey<boolean>('dokuBlockSelected', false);
  const bullets = editor.createDecorationsCollection();
  const dropMarker = editor.createDecorationsCollection();
  const zoomAnchor = editor.createDecorationsCollection();
  let outline: Outline | null = null;
  let documentKey: string | null = null;
  let collapsedLines = new Set<number>();
  let selectingBlock = false;
  let drag: { from: number; moved: boolean; x: number; y: number } | null = null;
  const disposables: monaco.IDisposable[] = [];

  const isActive = () => getSource() !== null && editor.getModel() !== null;

  const currentOutline = (): Outline => {
    const model = editor.getModel()!;
    outline = parseOutline(model.getValue());
    return outline;
  };

  const drawBullets = () => {
    const current = getSource();
    if (!current) {
      bullets.clear();
      return;
    }
    const tree = currentOutline();
    bullets.set(
      tree.blocks.map((block) => {
        const column = block.indent.length + 1;
        const bullet = BULLET_MARKERS.has(block.marker);
        const classes = [
          bullet ? 'doku-outline-bullet' : 'doku-outline-number',
          block.children.length > 0 ? 'doku-outline-bullet--parent' : '',
          collapsedLines.has(block.startLine + 1) ? 'doku-outline-bullet--collapsed' : '',
        ];
        return {
          range: new monaco.Range(block.startLine + 1, column, block.startLine + 1, column + block.marker.length),
          options: {
            inlineClassName: classes.filter(Boolean).join(' '),
            hoverMessage: { value: current.labels.bullet },
            stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
          },
        };
      }),
    );
  };

  // Folding state, mirrored so Enter knows whether children are hidden.
  const folding = () => editor.getContribution('editor.contrib.folding') as unknown as FoldingContribution | null;
  let foldingListener: monaco.IDisposable | null = null;
  const watchFolding = () => {
    void folding()
      ?.getFoldingModel()
      ?.then((model) => {
        if (!model || foldingListener) return;
        const sync = () => {
          const next = new Set<number>();
          for (let i = 0; i < model.regions.length; i += 1) {
            if (model.regions.isCollapsed(i)) next.add(model.regions.getStartLineNumber(i));
          }
          collapsedLines = next;
          drawBullets();
        };
        foldingListener = model.onDidChange(sync);
        sync();
      });
  };

  const startFolding = () => {
    editor.updateOptions({
      folding: true,
      showFoldingControls: 'mouseover',
      foldingHighlight: false,
      lineDecorationsWidth: LINE_DECORATIONS_WIDTH,
    });
    watchFolding();
  };
  const stopFolding = (lineDecorationsWidth = LINE_DECORATIONS_WIDTH) => {
    foldingListener?.dispose();
    foldingListener = null;
    collapsedLines = new Set();
    editor.updateOptions({ folding: false, lineDecorationsWidth });
  };

  let foldingWritten = false;
  const foldWritten = () => {
    const key = documentKey;
    const reading = folding()?.getFoldingModel();
    foldingWritten = Boolean(reading);
    void reading?.then((folds) => {
      const model = editor.getModel();
      // Another note may have taken the editor while the blocks were being read.
      if (!folds || !model || documentKey !== key) return;
      foldingWritten = false;
      const caret = (editor.getPosition()?.lineNumber ?? 1) - 1;
      const tree = currentOutline();
      const lines = collapsedBlockLines(model.getValue()).filter((line) => {
        const block = blockAtLine(tree, line);
        return !block || caret <= line || caret > block.subtreeEnd;
      });
      if (lines.length === 0) return;
      editor.trigger('doku-outline', 'editor.fold', { levels: 1, direction: 'down', selectionLines: lines });
    });
  };

  /* ---------------------------------------------------------------- zoom */

  const zoomLine = (): number | null => {
    const range = zoomAnchor.getRanges()[0];
    return range ? range.startLineNumber - 1 : null;
  };

  const showWholeNote = () => {
    setHiddenAreas(editor, []);
    getSource()?.onZoomChange(null);
  };

  const applyZoom = () => {
    const line = zoomLine();
    const model = editor.getModel();
    if (line === null || !model) {
      showWholeNote();
      return;
    }
    const tree = currentOutline();
    const block = blockAtLine(tree, line);
    if (!block || block.startLine !== line) {
      // The zoomed block is gone (deleted or merged): back to the whole note.
      zoomAnchor.clear();
      showWholeNote();
      return;
    }
    const last = model.getLineCount();
    const hidden: monaco.IRange[] = [];
    if (block.startLine > 0) hidden.push(new monaco.Range(1, 1, block.startLine, 1));
    if (block.subtreeEnd + 2 <= last) hidden.push(new monaco.Range(block.subtreeEnd + 2, 1, last, 1));
    setHiddenAreas(editor, hidden);
    getSource()?.onZoomChange({
      line: block.startLine,
      title: blockTitle(tree, block),
      crumbs: ancestorsOf(tree, block).map((item) => ({ line: item.startLine, title: blockTitle(tree, item) })),
    });
  };

  const zoomTo = (line: number | null) => {
    if (line === null) {
      zoomAnchor.clear();
      applyZoom();
      return;
    }
    const tree = currentOutline();
    const block = blockAtLine(tree, line);
    if (!block) return;
    zoomAnchor.set([
      {
        range: new monaco.Range(block.startLine + 1, 1, block.startLine + 1, 1),
        options: { stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges },
      },
    ]);
    applyZoom();
    const position = { lineNumber: block.startLine + 1, column: block.contentStart + 1 };
    editor.setPosition(position);
    editor.revealPositionInCenterIfOutsideViewport(position);
    editor.focus();
  };

  /* ----------------------------------------------------------- commands */

  const caret = () => {
    const position = editor.getPosition();
    return position ? { line: position.lineNumber - 1, column: position.column - 1 } : null;
  };

  /** The list item under the caret, or null. */
  const caretBlock = () => {
    const at = caret();
    return at ? blockAtLine(currentOutline(), at.line) : null;
  };

  const apply = (result: BlockEdit | null): boolean => {
    if (!result) return false;
    applyMinimalEdit(editor, result.text, 'doku-outline', result.caret);
    if (selectingBlock) selectLines(result.startLine, result.endLine);
    return true;
  };

  const withText = <T>(fn: (text: string, at: Caret) => T): T | null => {
    const model = editor.getModel();
    const at = caret();
    if (!model || !at) return null;
    return fn(model.getValue(), at);
  };

  const selectLines = (start: number, end: number) => {
    const model = editor.getModel();
    if (!model) return;
    selectingBlock = true;
    blockSelected.set(true);
    editor.setSelection(new monaco.Selection(start + 1, 1, end + 1, model.getLineMaxColumn(end + 1)));
    editor.revealLinesInCenterIfOutsideViewport(start + 1, end + 1);
  };

  const clearBlockSelection = () => {
    if (!selectingBlock) return;
    selectingBlock = false;
    blockSelected.set(false);
  };

  const selectedBlockLine = (): number | null => {
    const selection = editor.getSelection();
    return selection ? selection.startLineNumber - 1 : null;
  };

  const moveSelection = (direction: 'up' | 'down'): boolean => {
    const tree = currentOutline();
    const line = selectedBlockLine();
    if (line === null) return false;
    const block = blockAtLine(tree, line);
    if (!block) return false;
    const hidden = (start: number) => {
      for (const folded of collapsedLines) {
        const owner = blockAtLine(tree, folded - 1);
        if (owner && start > owner.startLine && start <= owner.subtreeEnd) return true;
      }
      return false;
    };
    const zoom = zoomLine();
    const zoomBlock = zoom === null ? null : blockAtLine(tree, zoom);
    const inZoom = (start: number) => !zoomBlock || (start >= zoomBlock.startLine && start <= zoomBlock.subtreeEnd);
    const candidates = tree.blocks.filter((b) => !hidden(b.startLine) && inZoom(b.startLine));
    const index = candidates.findIndex((b) => b.index === block.index);
    const next = candidates[direction === 'up' ? index - 1 : index + 1];
    const target = next ?? block;
    selectLines(target.startLine, target.subtreeEnd);
    return true;
  };

  const run = (command: OutlineCommand): boolean => {
    if (!isActive()) return false;
    switch (command) {
      case 'indent':
        return apply(withText(indentBlock));
      case 'outdent':
        return apply(withText(outdentBlock));
      case 'moveUp':
        return apply(withText((text, at) => moveBlock(text, at, 'up')));
      case 'moveDown':
        return apply(withText((text, at) => moveBlock(text, at, 'down')));
      case 'collapse':
      case 'expand': {
        const block = caretBlock();
        if (!block || block.subtreeEnd === block.startLine) return false;
        editor.trigger('doku-outline', command === 'collapse' ? 'editor.fold' : 'editor.unfold', {
          levels: 1,
          direction: 'down',
          selectionLines: [block.startLine],
        });
        return true;
      }
      case 'zoomIn': {
        const block = caretBlock();
        if (!block) return false;
        zoomTo(block.startLine);
        return true;
      }
      case 'zoomOut': {
        const line = zoomLine();
        if (line === null) return false;
        const tree = currentOutline();
        const block = blockAtLine(tree, line);
        zoomTo(block?.parent != null ? tree.blocks[block.parent]!.startLine : null);
        return true;
      }
      case 'selectBlock': {
        const block = caretBlock();
        if (!block) return false;
        selectLines(block.startLine, block.subtreeEnd);
        return true;
      }
    }
  };

  const addAction = (
    id: string,
    keybindings: number[],
    precondition: string,
    handler: () => boolean,
    fallback?: () => void,
  ) => {
    disposables.push(
      editor.addAction({
        id: `doku.outline.${id}`,
        label: id,
        keybindings,
        precondition,
        run: () => {
          if (!handler()) fallback?.();
        },
      }),
    );
  };

  const typing = 'dokuOutline && editorTextFocus && !suggestWidgetVisible && !inSnippetMode && !editorReadonly';
  const { KeyCode, KeyMod } = monaco;
  addAction('enter', [KeyCode.Enter], `${typing} && !editorHasMultipleSelections && !dokuBlockSelected`, () =>
    apply(
      withText((text, at) => {
        const tree = parseOutline(text);
        const block = blockAtLine(tree, at.line);
        const hidden = block ? collapsedLines.has(block.startLine + 1) : false;
        // Home puts the caret before the marker: that is the start of the text too.
        const column = block && at.line === block.startLine ? Math.max(at.column, block.contentStart) : at.column;
        return splitBlock(text, { line: at.line, column }, { childrenHidden: hidden });
      }),
    ),
  () => editor.trigger('keyboard', 'type', { text: '\n' }));
  addAction('indent', [KeyCode.Tab], `${typing} && !editorTabMovesFocus`, () => run('indent') || isOnItem(), () =>
    editor.trigger('keyboard', 'tab', null),
  );
  addAction('outdent', [KeyMod.Shift | KeyCode.Tab], `${typing} && !editorTabMovesFocus`, () => run('outdent') || isOnItem(), () =>
    editor.trigger('keyboard', 'outdent', null),
  );
  addAction('moveUp', [KeyMod.Alt | KeyCode.UpArrow], typing, () => run('moveUp') || isOnItem(), () =>
    editor.trigger('keyboard', 'editor.action.moveLinesUpAction', null),
  );
  addAction('moveDown', [KeyMod.Alt | KeyCode.DownArrow], typing, () => run('moveDown') || isOnItem(), () =>
    editor.trigger('keyboard', 'editor.action.moveLinesDownAction', null),
  );
  addAction('collapse', [KeyMod.CtrlCmd | KeyCode.UpArrow], typing, () => run('collapse'));
  addAction('expand', [KeyMod.CtrlCmd | KeyCode.DownArrow], typing, () => run('expand'));
  addAction('zoomIn', [KeyMod.Alt | KeyCode.RightArrow], typing, () => run('zoomIn'));
  addAction('zoomOut', [KeyMod.Alt | KeyCode.LeftArrow], typing, () => run('zoomOut'));
  addAction(
    'select',
    [KeyCode.Escape],
    `${typing} && !editorHasSelection && !findWidgetVisible && !dokuBlockSelected`,
    () => run('selectBlock'),
  );
  addAction('selectUp', [KeyCode.UpArrow], 'dokuOutline && dokuBlockSelected', () => moveSelection('up'));
  addAction('selectDown', [KeyCode.DownArrow], 'dokuOutline && dokuBlockSelected', () => moveSelection('down'));
  addAction('selectExit', [KeyCode.Escape], 'dokuOutline && dokuBlockSelected', () => {
    const line = selectedBlockLine();
    clearBlockSelection();
    if (line !== null) {
      const block = blockAtLine(currentOutline(), line);
      editor.setPosition({ lineNumber: line + 1, column: (block?.contentStart ?? 0) + 1 });
    }
    return true;
  });

  function isOnItem(): boolean {
    // On a list item the key is consumed even when the move is impossible
    // (first block, top level), as in Logseq; elsewhere it keeps its default.
    return caretBlock() !== null;
  }

  /* -------------------------------------------------------------- mouse */

  const bulletAt = (position: monaco.IPosition | null) => {
    if (!position || !isActive()) return null;
    const tree = currentOutline();
    const block = blockAtLine(tree, position.lineNumber - 1);
    if (!block || block.startLine !== position.lineNumber - 1) return null;
    const markerStart = block.indent.length + 1;
    const markerEnd = markerStart + block.marker.length;
    return position.column >= markerStart && position.column <= markerEnd ? block : null;
  };

  // Capture phase on the editor's DOM: a press on a bullet never starts a
  // text selection. Moving more than a few pixels turns the press into a drag.
  const domNode = editor.getDomNode();
  const targetLine = (event: MouseEvent) => {
    const target = editor.getTargetAtClientPoint(event.clientX, event.clientY);
    return target?.position ? target.position.lineNumber - 1 : null;
  };
  const onDragMove = (event: MouseEvent) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return;
    drag.moved = true;
    domNode?.classList.add('doku-outline-dragging');
    const line = targetLine(event);
    const tree = outline ?? currentOutline();
    const target = line === null ? null : blockAtLine(tree, line);
    const from = blockAtLine(tree, drag.from);
    if (!target || !from || (target.startLine >= from.startLine && target.startLine <= from.subtreeEnd)) {
      dropMarker.clear();
      return;
    }
    const before = target.startLine < from.startLine;
    const markerLine = before ? target.startLine : target.subtreeEnd;
    dropMarker.set([
      {
        range: new monaco.Range(markerLine + 1, 1, markerLine + 1, 1),
        options: { isWholeLine: true, className: before ? 'doku-outline-drop--before' : 'doku-outline-drop--after' },
      },
    ]);
  };
  const endDrag = () => {
    window.removeEventListener('mousemove', onDragMove);
    window.removeEventListener('mouseup', onDragEnd);
    domNode?.classList.remove('doku-outline-dragging');
    dropMarker.clear();
    const current = drag;
    drag = null;
    return current;
  };
  const onDragEnd = (event: MouseEvent) => {
    const current = endDrag();
    if (!current) return;
    if (!current.moved) {
      zoomTo(current.from);
      return;
    }
    const line = targetLine(event);
    const model = editor.getModel();
    if (line === null || !model) return;
    apply(moveBlockTo(model.getValue(), current.from, line, line < current.from ? 'before' : 'after'));
  };
  const onBulletDown = (event: MouseEvent) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element) || !event.target.closest('.doku-outline-bullet, .doku-outline-number')) return;
    const target = editor.getTargetAtClientPoint(event.clientX, event.clientY);
    const block = bulletAt(target?.position ?? null);
    if (!block) return;
    event.preventDefault();
    event.stopPropagation();
    endDrag();
    drag = { from: block.startLine, moved: false, x: event.clientX, y: event.clientY };
    window.addEventListener('mousemove', onDragMove);
    window.addEventListener('mouseup', onDragEnd);
  };
  domNode?.addEventListener('mousedown', onBulletDown, true);

  /* ------------------------------------------------------------ refresh */

  let timer = 0;
  disposables.push(
    editor.onDidChangeModelContent(() => {
      if (!isActive()) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        drawBullets();
        if (zoomLine() !== null) applyZoom();
      }, 80);
    }),
    editor.onDidChangeCursorSelection((event) => {
      if (selectingBlock && event.source !== 'api') clearBlockSelection();
    }),
  );

  const refresh = (arrival: NoteArrival) => {
    const current = getSource();
    const model = editor.getModel();
    if (!current || !model) {
      if (active.get()) {
        active.set(false);
        clearBlockSelection();
        zoomAnchor.clear();
        setHiddenAreas(editor, []);
        bullets.clear();
        if (model) outlineModels.delete(model);
        stopFolding();
        foldingWritten = false;
        documentKey = null;
      }
      return;
    }
    const switched = current.documentKey !== documentKey;
    documentKey = current.documentKey;
    if (!active.get()) {
      active.set(true);
      outlineModels.add(model);
      startFolding();
    }
    if (switched) {
      zoomAnchor.clear();
      applyZoom();
      if (arrival === 'back') {
        foldingWritten = false;
        restoreViewState(documentKey, editor);
      } else if (arrival === 'new' || foldingWritten) foldWritten();
    }
    drawBullets();
  };

  refresh(arrival);

  return {
    refresh,
    settled: () => Boolean(active.get()) && !foldingWritten,
    replaceText: (write) => {
      if (!active.get()) {
        write();
        return;
      }
      const zoomed = zoomLine() !== null;
      // The lines keep their width meanwhile: a long note is not wrapped twice.
      stopFolding(LINE_DECORATIONS_WIDTH + FOLDING_CONTROLS_WIDTH);
      write();
      startFolding();
      if (foldingWritten) foldWritten();
      if (zoomed) applyZoom();
    },
    zoomTo: (line) => {
      if (isActive()) zoomTo(line);
    },
    run,
    dispose: () => {
      window.clearTimeout(timer);
      endDrag();
      domNode?.removeEventListener('mousedown', onBulletDown, true);
      for (const disposable of disposables) disposable.dispose();
      foldingListener?.dispose();
      bullets.clear();
      dropMarker.clear();
      zoomAnchor.clear();
      const model = editor.getModel();
      if (model) outlineModels.delete(model);
    },
  };
}
