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
import { attachNoteLinks, type EditorLinkSource } from '../links/monacoLinks.js';

interface MonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  onScrollChange?: (state: { scrollTop: number; scrollHeight: number; viewportHeight: number }) => void;
  onReady?: () => void;
  onError?: (error: Error) => void;
  /** Note links (PLAN K2.2); absent when the `links` flag is off. */
  links?: EditorLinkSource | null;
}

export interface MonacoEditorHandle {
  focus: () => void;
  layout: () => void;
  scrollBy: (deltaY: number) => void;
  insertText: (text: string) => void;
  replaceSelection: (
    text: string,
    options?: {
      selectionStartOffset?: number;
      selectionEndOffset?: number;
    },
  ) => void;
  surroundSelection: (options: { before: string; after: string; placeholder: string }) => void;
}

export const MonacoEditor = forwardRef<MonacoEditorHandle, MonacoEditorProps>(function MonacoEditor(
  { value, onChange, onScrollChange, onReady, onError, links = null },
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
  const onScrollChangeRef = useRef(onScrollChange);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  const linksRef = useRef(links);
  const linksHandleRef = useRef<ReturnType<typeof attachNoteLinks> | null>(null);
  const initialValueRef = useRef(value);
  const resolvedThemeRef = useRef(resolved);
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
      layout: () => {
        editorRef.current?.layout();
      },
      scrollBy: (deltaY) => {
        const editor = editorRef.current;
        if (!editor) {
          return;
        }

        editor.setScrollTop(editor.getScrollTop() + deltaY);
      },
      insertText: (text: string) => {
        applyReplacement(text);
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

    lockHorizontalScroll(editorRef.current);
    if (linksRef.current) {
      linksHandleRef.current = attachNoteLinks(editorRef.current, () => linksRef.current);
    }

    changeSubscriptionRef.current = editorRef.current.onDidChangeModelContent(() => {
      if (applyingValueRef.current) return;
      onChangeRef.current(editorRef.current?.getValue() ?? '');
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
      editorRef.current?.dispose();
      changeSubscriptionRef.current = null;
      scrollSubscriptionRef.current = null;
      horizontalScrollSubscriptionRef.current = null;
      editorRef.current = null;
    };
  }, []);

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

    if (editor.getValue() !== value) {
      applyingValueRef.current = true;
      try {
        editor.setValue(value);
      } finally {
        applyingValueRef.current = false;
      }
      lockHorizontalScroll(editor);
    }
  }, [value]);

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

  editor.setScrollLeft(0);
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
