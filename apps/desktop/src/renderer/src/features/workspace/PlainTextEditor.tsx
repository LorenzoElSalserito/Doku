import { forwardRef, useCallback, useImperativeHandle, useRef } from 'react';
import type { MonacoEditorHandle } from './MonacoEditor.js';

/** Textarea fallback used in safe mode or when Monaco fails to start. */
interface TextEditorProps {
  value: string;
  onChange: (value: string) => void;
  onScrollChange?: (state: {
    scrollTop: number;
    scrollHeight: number;
    viewportHeight: number;
  }) => void;
  onCaretLineChange?: (line: number) => void;
}

export const PlainTextEditor = forwardRef<MonacoEditorHandle, TextEditorProps>(
  function PlainTextEditor({ value, onChange, onScrollChange, onCaretLineChange }, ref) {
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const caretLineRef = useRef(-1);
    const emitCaretLine = () => {
      const textarea = textareaRef.current;
      if (!textarea || !onCaretLineChange) return;
      const line = textarea.value.slice(0, textarea.selectionStart).split('\n').length - 1;
      if (line === caretLineRef.current) return;
      caretLineRef.current = line;
      onCaretLineChange(line);
    };

    const emitScrollSnapshot = useCallback(() => {
      const textarea = textareaRef.current;
      if (!textarea) {
        return;
      }
      onScrollChange?.({
        scrollTop: textarea.scrollTop,
        scrollHeight: textarea.scrollHeight,
        viewportHeight: textarea.clientHeight,
      });
    }, [onScrollChange]);

    const replaceSelection = useCallback(
      (
        text: string,
        options?: {
          selectionStartOffset?: number;
          selectionEndOffset?: number;
        },
      ) => {
        const textarea = textareaRef.current;
        if (!textarea) {
          return;
        }

        const selectionStart = textarea.selectionStart;
        const selectionEnd = textarea.selectionEnd;
        const nextValue = `${value.slice(0, selectionStart)}${text}${value.slice(selectionEnd)}`;
        onChange(nextValue);

        requestAnimationFrame(() => {
          const nextTextarea = textareaRef.current;
          if (!nextTextarea) {
            return;
          }
          const startOffset = options?.selectionStartOffset ?? text.length;
          const endOffset = options?.selectionEndOffset ?? startOffset;
          nextTextarea.selectionStart = selectionStart + startOffset;
          nextTextarea.selectionEnd = selectionStart + endOffset;
          nextTextarea.focus();
        });
      },
      [onChange, value],
    );

    useImperativeHandle(
      ref,
      () => ({
        focus: () => textareaRef.current?.focus(),
        layout: () => undefined,
        scrollBy: (deltaY) => {
          const textarea = textareaRef.current;
          if (!textarea) return false;
          const before = textarea.scrollTop;
          textarea.scrollTop += deltaY;
          emitScrollSnapshot();
          return textarea.scrollTop !== before;
        },
        insertText: (text) => replaceSelection(text),
        replaceSelection,
        surroundSelection: ({ before, after, placeholder }) => {
          const textarea = textareaRef.current;
          if (!textarea) {
            return;
          }
          const selectedText = value.slice(textarea.selectionStart, textarea.selectionEnd);
          const innerText = selectedText || placeholder;
          replaceSelection(`${before}${innerText}${after}`, {
            selectionStartOffset: before.length,
            selectionEndOffset: before.length + innerText.length,
          });
        },
        revealLine: (line) => {
          const textarea = textareaRef.current;
          if (!textarea) {
            return;
          }
          let offset = 0;
          for (let current = 0; current < line; current += 1) {
            const next = value.indexOf('\n', offset);
            if (next < 0) break;
            offset = next + 1;
          }
          textarea.focus();
          textarea.setSelectionRange(offset, offset);
          const lineHeight = Number.parseFloat(getComputedStyle(textarea).lineHeight) || 20;
          textarea.scrollTop = Math.max(0, line * lineHeight - textarea.clientHeight / 2);
        },
        // The parent owns the value: a controlled textarea follows it.
        applyText: () => false,
        editText: (build) => {
          const textarea = textareaRef.current;
          if (!textarea) return false;
          const result = build(value, { start: textarea.selectionStart, end: textarea.selectionEnd }, '\n');
          if (!result) return false;
          onChange(result.text);
          requestAnimationFrame(() => {
            const nextTextarea = textareaRef.current;
            if (!nextTextarea) return;
            nextTextarea.setSelectionRange(result.caret, result.caret);
            nextTextarea.focus();
          });
          return true;
        },
        runOutline: () => false,
        zoomOutline: () => undefined,
        caretLine: () => null,
        caretPoint: () => null,
        cycleTask: () => false,
      }),
      [emitScrollSnapshot, onChange, replaceSelection, value],
    );

    return (
      <textarea
        ref={textareaRef}
        className="workspace__plain-editor"
        value={value}
        spellCheck={false}
        onChange={(event) => onChange(event.currentTarget.value)}
        onScroll={emitScrollSnapshot}
        onSelect={emitCaretLine}
      />
    );
  },
);
