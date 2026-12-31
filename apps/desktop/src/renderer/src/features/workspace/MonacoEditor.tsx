import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import 'monaco-editor/esm/vs/basic-languages/markdown/markdown.contribution';
import { useTheme } from '@doku/ui';
import { bodyRange } from '@doku/domain';
import { attachNoteLinks, type EditorLinkSource } from '../links/monacoLinks.js';
import { rememberViewState, restoreViewState, showViewOf } from './editorViewStates.js';
import { applyLineEdits, applyMinimalEdit } from './monacoTextEdit.js';
import {
  attachOutline,
  type EditorOutlineSource,
  type NoteArrival,
  type OutlineCommand,
  type OutlineHandle,
} from '../outline/monacoOutline.js';
import { attachSlashMenu, type EditorSlashSource } from '../outline/monacoSlash.js';
import { attachTasks, type EditorTaskSource, type TaskHandle } from '../journal/monacoTasks.js';

interface MonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  onScrollChange?: (state: { scrollTop: number; scrollHeight: number; viewportHeight: number }) => void;
  onReady?: () => void;
  onError?: (error: Error) => void;
  /** Note links (PLAN K2.2); absent when the `links` flag is off. */
  links?: EditorLinkSource | null;
  /** 0-based line of the caret, on every change of line (Properties pane). */
  onCaretLineChange?: (line: number) => void;
  /** Outline mode for this note (PRD V2.6); null in document mode. */
  outline?: EditorOutlineSource | null;
  /** The `/` and `<` insert menus; null to leave them off. */
  /** The document shown (its id): texts sent for another one are never echoes. */
  documentKey?: string | null;
  slash?: EditorSlashSource | null;
  /** Task markers: Ctrl/Cmd+Enter and their colours (PRD V2.8.3); null to leave them off. */
  tasks?: EditorTaskSource | null;
}

/** Edits `value` can lag behind, at most (see `pendingEchoesRef`). */
const MAX_PENDING_ECHOES = 32;

export interface MonacoEditorHandle {
  focus: () => void;
  layout: () => void;
  /** Scrolls the text; false when it did not move (already at its end). */
  scrollBy: (deltaY: number) => boolean;
  insertText: (text: string) => void;
  /**
   * The text selected in the note's body, `''` when nothing is: what a
   * template's `{{selection}}` takes (front matter lines stay out).
   */
  selectedText?: () => string;
  replaceSelection: (
    text: string,
    options?: {
      selectionStartOffset?: number;
      selectionEndOffset?: number;
    },
  ) => void;
  surroundSelection: (options: { before: string; after: string; placeholder: string }) => void;
  /** Puts the caret at the start of 0-based `line`, centred in the view. */
  revealLine: (line: number) => void;
  /**
   * Replaces the text with `next` as one undoable edit that touches only the
   * changed range (caret and scroll stay put). False when the editor is not ready.
   */
  applyText: (next: string) => boolean;
  /**
   * Rewrites the text as one undoable edit, built from what the editor holds
   * now: its text, the selection (offsets) and its line ending. The caret
   * goes to `caret`; null from `build` changes nothing. False when not ready.
   */
  editText: (
    build: (text: string, selection: { start: number; end: number }, eol: string) => { text: string; caret: number } | null,
  ) => boolean;
  /** Runs an outline command; false when outline mode is off or it does not apply. */
  runOutline: (command: OutlineCommand) => boolean;
  /** Zooms into the block at 0-based `line`, or back out with null (outline mode). */
  zoomOutline: (line: number | null) => void;
  /** 0-based line of the caret; null when the editor is not ready. */
  caretLine: () => number | null;
  /** Window coordinates under the caret (pop-ups placed at the text); null when hidden. */
  caretPoint: () => { left: number; top: number; bottom: number } | null;
  /** Cycles the task marker under the caret; false when tasks are off or nothing changed. */
  cycleTask: () => boolean;
}

export const MonacoEditor = forwardRef<MonacoEditorHandle, MonacoEditorProps>(function MonacoEditor(
  { value, onChange, onScrollChange, onReady, onError, links = null, onCaretLineChange, outline = null, slash = null, tasks = null, documentKey = null },
  ref,
) {
  const { resolved, themeKey } = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const changeSubscriptionRef = useRef<monaco.IDisposable | null>(null);
  const scrollSubscriptionRef = useRef<monaco.IDisposable | null>(null);
  const horizontalScrollSubscriptionRef = useRef<monaco.IDisposable | null>(null);
  const onChangeRef = useRef(onChange);
  // True while `value` is pushed into the editor (document switch, external
  // reload): that is not a user edit and must not mark the tab as modified.
  const applyingValueRef = useRef(false);
  // Texts sent through `onChange` that `value` has not caught up with yet. A
  // render may still bring one of them back (React commits urgent updates
  // first): it is older than the editor, and applying it would undo typing.
  const pendingEchoesRef = useRef(new Set<string>());
  const documentKeyRef = useRef(documentKey);
  const onScrollChangeRef = useRef(onScrollChange);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  const onCaretLineRef = useRef(onCaretLineChange);
  const linksRef = useRef(links);
  const linksHandleRef = useRef<ReturnType<typeof attachNoteLinks> | null>(null);
  const outlineRef = useRef(outline);
  const outlineHandleRef = useRef<OutlineHandle | null>(null);
  const arrivalRef = useRef<NoteArrival>('new');
  const slashRef = useRef(slash);
  const slashHandleRef = useRef<ReturnType<typeof attachSlashMenu> | null>(null);
  const tasksRef = useRef(tasks);
  const tasksHandleRef = useRef<TaskHandle | null>(null);
  const initialValueRef = useRef(value);
  const resolvedThemeRef = useRef(resolved);
  const rememberView = (key: string | null, editor: monaco.editor.ICodeEditor) => {
    rememberViewState(key, editor, outlineHandleRef.current?.settled() ?? false);
  };
  const applyReplacement = useCallback(
    (
      text: string,
      options?: {
        selectionStartOffset?: number;
        selectionEndOffset?: number;
      },
    ) => {
      const editor = editorRef.current;
      const model = editor?.getModel();
      const selection = editor?.getSelection();
      if (!editor || !model || !selection) {
        return;
      }

      const startOffset = model.getOffsetAt(selection.getStartPosition());
      editor.executeEdits('doku-quick-action', [
        {
          range: selection,
          text,
          forceMoveMarkers: true,
        },
      ]);

      const selectionStartOffset = options?.selectionStartOffset ?? text.length;
      const selectionEndOffset = options?.selectionEndOffset ?? selectionStartOffset;
      const nextStart = model.getPositionAt(startOffset + selectionStartOffset);
      const nextEnd = model.getPositionAt(startOffset + selectionEndOffset);
      editor.setSelection(
        new monaco.Selection(
          nextStart.lineNumber,
          nextStart.column,
          nextEnd.lineNumber,
          nextEnd.column,
        ),
      );
      editor.revealPositionInCenterIfOutsideViewport(nextEnd);
      editor.focus();
    },
    [],
  );

  useImperativeHandle(
    ref,
    () => ({
      focus: () => {
        editorRef.current?.focus();
      },
      revealLine: (line: number) => {
        const editor = editorRef.current;
        if (!editor) return;
        const lineNumber = Math.min(line + 1, editor.getModel()?.getLineCount() ?? line + 1);
        editor.setPosition({ lineNumber, column: 1 });
        editor.revealLineInCenter(lineNumber);
        editor.focus();
      },
      layout: () => {
        editorRef.current?.layout();
      },
      caretLine: () => {
        const position = editorRef.current?.getPosition();
        return position ? position.lineNumber - 1 : null;
      },
      caretPoint: () => {
        const editor = editorRef.current;
        const position = editor?.getPosition();
        const node = editor?.getDomNode();
        const visible = position ? editor?.getScrolledVisiblePosition(position) : null;
        if (!node || !visible) return null;
        const box = node.getBoundingClientRect();
        const top = box.top + visible.top;
        return { left: box.left + visible.left, top, bottom: top + visible.height };
      },
      cycleTask: () => tasksHandleRef.current?.cycle() ?? false,
      runOutline: (command) => outlineHandleRef.current?.run(command) ?? false,
      zoomOutline: (line) => outlineHandleRef.current?.zoomTo(line),
      applyText: (next: string) => {
        const editor = editorRef.current;
        return editor ? applyMinimalEdit(editor, next, 'doku-properties') : false;
      },
      editText: (build) => {
        const editor = editorRef.current;
        const model = editor?.getModel();
        const selection = editor?.getSelection();
        if (!editor || !model || !selection) return false;
        const result = build(
          model.getValue(),
          { start: model.getOffsetAt(selection.getStartPosition()), end: model.getOffsetAt(selection.getEndPosition()) },
          model.getEOL(),
        );
        if (!result) return false;
        applyMinimalEdit(editor, result.text, 'doku-template');
        const caret = model.getPositionAt(result.caret);
        editor.setPosition(caret);
        editor.revealPositionInCenterIfOutsideViewport(caret);
        editor.focus();
        return true;
      },
      scrollBy: (deltaY) => {
        const editor = editorRef.current;
        if (!editor) return false;
        const before = editor.getScrollTop();
        editor.setScrollTop(before + deltaY);
        return editor.getScrollTop() !== before;
      },
      insertText: (text: string) => {
        applyReplacement(text);
      },
      selectedText: () => {
        const model = editorRef.current?.getModel();
        const selection = editorRef.current?.getSelection();
        if (!model || !selection) return '';
        const text = model.getValue();
        const range = bodyRange(
          text,
          model.getOffsetAt(selection.getStartPosition()),
          model.getOffsetAt(selection.getEndPosition()),
        );
        return text.slice(range.start, range.end);
      },
      replaceSelection: (text, options) => {
        applyReplacement(text, options);
      },
      surroundSelection: ({ before, after, placeholder }) => {
        const editor = editorRef.current;
        const model = editor?.getModel();
        const selection = editor?.getSelection();
        if (!editor || !model || !selection) {
          return;
        }

        const selectedText = model.getValueInRange(selection);
        const innerText = selectedText || placeholder;
        const replacement = `${before}${innerText}${after}`;
        const startOffset = before.length;
        const endOffset = before.length + innerText.length;
        applyReplacement(replacement, {
          selectionStartOffset: startOffset,
          selectionEndOffset: endOffset,
        });
      },
    }),
    [applyReplacement],
  );

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onScrollChangeRef.current = onScrollChange;
  }, [onScrollChange]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    onCaretLineRef.current = onCaretLineChange;
  }, [onCaretLineChange]);

  // Note links attach on first use only: with the `links` flag off the editor
  // is exactly the v1 one.
  useEffect(() => {
    linksRef.current = links;
    if (linksHandleRef.current) linksHandleRef.current.refresh();
    else if (links && editorRef.current) {
      linksHandleRef.current = attachNoteLinks(editorRef.current, () => linksRef.current);
    }
  }, [links]);

  useEffect(() => {
    slashRef.current = slash;
    if (slashHandleRef.current) slashHandleRef.current.refresh();
    else if (slash && editorRef.current) {
      slashHandleRef.current = attachSlashMenu(editorRef.current, () => slashRef.current);
    }
  }, [slash]);

  useEffect(() => {
    tasksRef.current = tasks;
    if (tasksHandleRef.current) tasksHandleRef.current.refresh();
    else if (tasks && editorRef.current) {
      tasksHandleRef.current = attachTasks(editorRef.current, () => tasksRef.current);
    }
  }, [tasks]);

  useEffect(() => {
    initialValueRef.current = value;
  }, [value]);

  useEffect(() => {
    resolvedThemeRef.current = resolved;
  }, [resolved]);

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    monaco.editor.defineTheme('doku-light', editorTheme(styles, 'vs', LIGHT_FALLBACKS));
    monaco.editor.defineTheme('doku-dark', editorTheme(styles, 'vs-dark', DARK_FALLBACKS));

    monaco.editor.setTheme(resolved === 'dark' ? 'doku-dark' : 'doku-light');
  }, [resolved, themeKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    try {
      editorRef.current = monaco.editor.create(container, {
        value: initialValueRef.current,
        language: 'markdown',
        theme: resolvedThemeRef.current === 'dark' ? 'doku-dark' : 'doku-light',
        minimap: { enabled: false },
        lineNumbers: 'on',
        wordWrap: 'on',
        wordWrapOverride1: 'on',
        wordWrapOverride2: 'on',
        wrappingIndent: 'none',
        wrappingStrategy: 'advanced',
        scrollPredominantAxis: true,
        scrollBeyondLastLine: false,
        automaticLayout: true,
        padding: getEditorPadding(),
        ...getEditorTypography(),
        smoothScrolling: true,
        experimentalGpuAcceleration: 'off',
        tabSize: 2,
        insertSpaces: true,
        // Prose, not code: no list of the note's own words while writing, where
        // Enter would take a word instead of starting a new line. Doku's own
        // menus ([[, ((, / and <) still open.
        wordBasedSuggestions: 'off',
        guides: {
          indentation: false,
        },
        overviewRulerBorder: false,
        overviewRulerLanes: 0,
        hideCursorInOverviewRuler: true,
        glyphMargin: false,
        folding: false,
        renderLineHighlight: 'gutter',
        scrollbar: {
          alwaysConsumeMouseWheel: false,
          horizontal: 'hidden',
          horizontalScrollbarSize: 0,
          horizontalSliderSize: 0,
          handleMouseWheel: true,
        },
      });
    } catch (error: unknown) {
      onErrorRef.current?.(error instanceof Error ? error : new Error(String(error)));
      return;
    }

    showViewOf(documentKeyRef.current);
    const back = restoreViewState(documentKeyRef.current, editorRef.current);
    lockHorizontalScroll(editorRef.current);
    if (outlineRef.current) {
      outlineHandleRef.current = attachOutline(editorRef.current, () => outlineRef.current, back ? 'back' : 'new');
    }
    if (slashRef.current) {
      slashHandleRef.current = attachSlashMenu(editorRef.current, () => slashRef.current);
    }
    if (tasksRef.current) {
      tasksHandleRef.current = attachTasks(editorRef.current, () => tasksRef.current);
    }
    if (linksRef.current) {
      linksHandleRef.current = attachNoteLinks(editorRef.current, () => linksRef.current);
    }

    changeSubscriptionRef.current = editorRef.current.onDidChangeModelContent(() => {
      if (applyingValueRef.current) return;
      const text = editorRef.current?.getValue() ?? '';
      const echoes = pendingEchoesRef.current;
      echoes.add(text);
      // A parent that never takes the text (read-only) must not pile them up.
      if (echoes.size > MAX_PENDING_ECHOES) echoes.delete(echoes.values().next().value!);
      onChangeRef.current(text);
    });

    const emitScrollSnapshot = () => {
      const editor = editorRef.current;
      const domNode = editor?.getDomNode();
      if (!editor || !domNode) {
        return;
      }

      onScrollChangeRef.current?.({
        scrollTop: editor.getScrollTop(),
        scrollHeight: editor.getScrollHeight(),
        viewportHeight: domNode.clientHeight,
      });
    };

    scrollSubscriptionRef.current = editorRef.current.onDidScrollChange(() => {
      emitScrollSnapshot();
    });
    horizontalScrollSubscriptionRef.current = editorRef.current.onDidScrollChange(() => {
      lockHorizontalScroll(editorRef.current);
    });

    const scheduleWheelSync = () => {
      window.requestAnimationFrame(() => {
        lockHorizontalScroll(editorRef.current);
        emitScrollSnapshot();
      });
    };

    container.addEventListener('wheel', scheduleWheelSync, { passive: true });
    container.addEventListener('touchmove', scheduleWheelSync, { passive: true });
    emitScrollSnapshot();
    scheduleAnimationFrame(() => {
      scheduleAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.layout();
          onReadyRef.current?.();
        }
      });
    });

    return () => {
      container.removeEventListener('wheel', scheduleWheelSync);
      container.removeEventListener('touchmove', scheduleWheelSync);
      changeSubscriptionRef.current?.dispose();
      scrollSubscriptionRef.current?.dispose();
      horizontalScrollSubscriptionRef.current?.dispose();
      linksHandleRef.current?.dispose();
      linksHandleRef.current = null;
      if (editorRef.current) rememberView(documentKeyRef.current, editorRef.current);
      outlineHandleRef.current?.dispose();
      outlineHandleRef.current = null;
      slashHandleRef.current?.dispose();
      slashHandleRef.current = null;
      tasksHandleRef.current?.dispose();
      tasksHandleRef.current = null;
      showViewOf(null);
      editorRef.current?.dispose();
      changeSubscriptionRef.current = null;
      scrollSubscriptionRef.current = null;
      horizontalScrollSubscriptionRef.current = null;
      editorRef.current = null;
    };
  }, []);

  // Caret line for the Properties pane: listened to only while someone asks.
  const tracksCaret = Boolean(onCaretLineChange);
  useEffect(() => {
    const editor = editorRef.current;
    if (!tracksCaret || !editor) return undefined;
    let caretLine = -1;
    const subscription = editor.onDidChangeCursorPosition((event) => {
      const line = event.position.lineNumber - 1;
      if (line === caretLine) return;
      caretLine = line;
      onCaretLineRef.current?.(line);
    });
    return () => subscription.dispose();
  }, [tracksCaret]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }

    updateEditorTypography(editor);
  }, [themeKey]);

  useEffect(() => {
    const fontSet = document.fonts;
    if (!fontSet) {
      return undefined;
    }

    let cancelled = false;
    const refreshEditorFonts = () => {
      if (cancelled) {
        return;
      }

      const editor = editorRef.current;
      if (!editor) {
        return;
      }

      updateEditorTypography(editor);
    };

    void fontSet.ready.then(refreshEditorFonts);
    fontSet.addEventListener('loadingdone', refreshEditorFonts);
    fontSet.addEventListener('loadingerror', refreshEditorFonts);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshEditorFonts();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      fontSet.removeEventListener('loadingdone', refreshEditorFonts);
      fontSet.removeEventListener('loadingerror', refreshEditorFonts);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }

    const echoes = pendingEchoesRef.current;
    const previousKey = documentKeyRef.current;
    const renamed = previousKey !== documentKey && showViewOf(documentKey);
    const switched = previousKey !== documentKey && !renamed;
    if (renamed) arrivalRef.current = 'renamed';
    if (switched) rememberView(previousKey, editor);
    documentKeyRef.current = documentKey;
    if (switched) echoes.clear();
    // Another note takes its text even when it is the same: `setValue` also
    // drops the undo history, which belongs to the note before.
    if (!switched && editor.getValue() === value) {
      echoes.clear();
      return;
    }
    if (echoes.has(value)) {
      return;
    }
    echoes.clear();
    // `setValue` puts the caret on the first line and leaves the scroll as it
    // was: a new text for the same document (a reload) keeps both where they
    // were, another document finds them where it left them, or starts at its top.
    const sameDocumentView = switched ? null : editor.saveViewState?.();
    applyingValueRef.current = true;
    try {
      if (!switched && applyLineEdits(editor, value, 'doku-outside-edit')) return;
      const write = () => editor.setValue(value);
      if (outlineHandleRef.current) outlineHandleRef.current.replaceText(write);
      else write();
    } finally {
      applyingValueRef.current = false;
    }
    if (sameDocumentView) editor.restoreViewState?.(sameDocumentView);
    else if (switched) {
      editor.setScrollTop?.(0);
      if (restoreViewState(documentKey, editor)) arrivalRef.current = 'back';
    }
    lockHorizontalScroll(editor);
  }, [documentKey, value]);

  // Outline mode attaches on first use too, and stays attached (inactive)
  // when the note goes back to document mode. After the text: it folds the
  // blocks written as closed in the note the editor shows.
  useEffect(() => {
    outlineRef.current = outline;
    if (outlineHandleRef.current) outlineHandleRef.current.refresh(arrivalRef.current);
    else if (outline && editorRef.current) {
      outlineHandleRef.current = attachOutline(editorRef.current, () => outlineRef.current, arrivalRef.current);
    }
  }, [outline]);

  // An arrival lasts one commit: outline mode turned on later closes the written blocks again.
  useEffect(() => {
    arrivalRef.current = 'new';
  });

  return <div ref={containerRef} className="monaco-editor-host" />;
});

function updateEditorTypography(editor: monaco.editor.IStandaloneCodeEditor): void {
  editor.updateOptions({
    padding: getEditorPadding(),
    ...getEditorTypography(),
    wordWrap: 'on',
    wordWrapOverride1: 'on',
    wordWrapOverride2: 'on',
    wrappingIndent: 'none',
    wrappingStrategy: 'advanced',
    scrollPredominantAxis: true,
    scrollbar: {
      alwaysConsumeMouseWheel: false,
      horizontal: 'hidden',
      horizontalScrollbarSize: 0,
      horizontalSliderSize: 0,
      handleMouseWheel: true,
    },
  });
  lockHorizontalScroll(editor);
  editor.layout();
}

/** Token fallbacks for environments without the CSS (tests). */
const LIGHT_FALLBACKS = {
  surface: '#ffffff',
  primary: '#1a1816',
  secondary: '#5c5753',
  muted: '#726d68',
  accentStrong: '#0070a4',
  subtle: '#e8e0d8',
};
const DARK_FALLBACKS = {
  surface: '#1a1a1e',
  primary: '#e8e6e2',
  secondary: '#b7b4b0',
  muted: '#9d9792',
  accentStrong: '#66cfff',
  subtle: '#232328',
};

/**
 * Monaco theme from the design tokens: Markdown marks in the accent text
 * colour (never the `vs` pure blue), code in secondary text, no box around the
 * current line. Every foreground keeps >= 4.5:1 on the editor surface.
 */
function editorTheme(
  styles: CSSStyleDeclaration,
  base: 'vs' | 'vs-dark',
  fallback: typeof LIGHT_FALLBACKS,
): monaco.editor.IStandaloneThemeData {
  const color = (name: string, fb: string) => toMonacoColor(styles.getPropertyValue(name), fb);
  const ink = (name: string, fb: string) => color(name, fb).replace(/^#/, '');
  const accent = ink('--color-accent-strong', fallback.accentStrong);
  const primary = ink('--color-text-primary', fallback.primary);
  const muted = ink('--color-text-muted', fallback.muted);
  const secondary = ink('--color-text-secondary', fallback.secondary);
  return {
    base,
    inherit: true,
    rules: [
      { token: 'comment', foreground: muted },
      { token: 'string', foreground: accent },
      { token: 'string.link', foreground: accent },
      { token: 'keyword', foreground: accent, fontStyle: 'bold' },
      { token: 'keyword.table', foreground: muted, fontStyle: '' },
      { token: 'keyword.table.header', foreground: primary, fontStyle: 'bold' },
      { token: 'variable', foreground: secondary },
      { token: 'variable.source', foreground: secondary },
      { token: 'strong', fontStyle: 'bold' },
      { token: 'emphasis', fontStyle: 'italic' },
    ],
    colors: {
      'editor.background': color('--color-surface', fallback.surface),
      'editor.foreground': color('--color-text-primary', fallback.primary),
      'editorLineNumber.foreground': color('--color-text-muted', fallback.muted),
      'editorLineNumber.activeForeground': color('--color-text-primary', fallback.primary),
      'editorCursor.foreground': color('--color-accent-strong', fallback.accentStrong),
      'editor.lineHighlightBorder': '#00000000',
      'editor.selectionBackground': toMonacoColor(styles.getPropertyValue('--color-accent-soft')),
      'editor.inactiveSelectionBackground': color('--color-border-subtle', fallback.subtle),
    },
  };
}

function toMonacoColor(value: string, fallback = '#00a3ee33'): string {
  const normalized = value.trim().toLowerCase();
  if (!normalized) {
    return fallback;
  }

  const hexMatch = normalized.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hexMatch?.[1]) {
    const hex = hexMatch[1];
    if (hex.length === 3) {
      return `#${hex.split('').map((char) => `${char}${char}`).join('')}`;
    }
    return `#${hex}`;
  }

  const rgbaMatch = normalized.match(/^rgba?\((.+)\)$/);
  if (!rgbaMatch?.[1]) {
    return fallback;
  }

  const parts = rgbaMatch[1].split(',').map((part) => part.trim());
  if (parts.length < 3 || parts.length > 4) {
    return fallback;
  }

  const [red, green, blue] = parts.slice(0, 3).map(parseColorChannel);
  const alpha = parts[3] === undefined ? null : parseAlphaChannel(parts[3]);
  if (red === null || green === null || blue === null || alpha === false) {
    return fallback;
  }

  const rgbHex = [red, green, blue].map((channel) => channel.toString(16).padStart(2, '0')).join('');
  if (alpha === null) {
    return `#${rgbHex}`;
  }

  return `#${rgbHex}${alpha.toString(16).padStart(2, '0')}`;
}

function parseColorChannel(value: string): number | null {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  return clamp(Math.round(parsed), 0, 255);
}

function parseAlphaChannel(value: string): number | false {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) {
    return false;
  }

  return clamp(Math.round(parsed * 255), 0, 255);
}

function lockHorizontalScroll(editor: monaco.editor.IStandaloneCodeEditor | null): void {
  if (!editor) {
    return;
  }

  // Only when it moved: setting it stops a vertical scroll under way, such as
  // the one that brings the caret back into sight while typing.
  if (editor.getScrollLeft?.() !== 0) editor.setScrollLeft(0);
  const domNode = editor.getDomNode();
  const scrollable = domNode?.querySelector<HTMLElement>('.monaco-scrollable-element');
  if (scrollable) {
    scrollable.scrollLeft = 0;
  }
}

function getEditorTypography(): { fontFamily: string; fontSize: number; lineHeight: number } {
  const rootStyles = getComputedStyle(document.documentElement);
  const rootFontSize = parseCssPx(rootStyles.fontSize, 16);
  const metricScale = Number.parseFloat(rootStyles.getPropertyValue('--font-metric-scale')) || 1;
  const fontSize = clamp(Math.round(rootFontSize * metricScale), 11, 28);

  return {
    fontFamily: rootStyles.getPropertyValue('--font-sans').trim() || 'Inter, sans-serif',
    fontSize,
    lineHeight: Math.round(fontSize * 1.65),
  };
}

function getEditorPadding(): { top: number; bottom: number } {
  const rootFontSize = parseCssPx(getComputedStyle(document.documentElement).fontSize, 16);
  const padding = Math.round(rootFontSize * 1.5);
  return { top: padding, bottom: padding };
}

function parseCssPx(value: string, fallback: number): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function scheduleAnimationFrame(callback: FrameRequestCallback): number {
  if (typeof window.requestAnimationFrame === 'function') {
    return window.requestAnimationFrame(callback);
  }

  return window.setTimeout(() => callback(performance.now()), 0);
}
