// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { applyLineEdits } from './monacoTextEdit.js';

vi.mock('monaco-editor/esm/vs/editor/editor.api', () => ({
  Range: class {
    constructor(
      readonly startLineNumber: number,
      readonly startColumn: number,
      readonly endLineNumber: number,
      readonly endColumn: number,
    ) {}
  },
}));

interface Edit {
  range: { startLineNumber: number; startColumn: number; endLineNumber: number; endColumn: number };
  text: string;
}

/** An editor with the text, one line of 20 px each, and the first line in view at `top`. */
function fakeEditor(initial: string, eol = '\n', top = 1) {
  let text = initial;
  let scrollTop = (top - 1) * 20;
  const lines = () => text.split(eol);
  const offset = (line: number, column: number) => lines().slice(0, line - 1).reduce((sum, item) => sum + item.length + eol.length, 0) + column - 1;
  const editor = {
    getModel: () => ({
      getValue: () => text,
      getEOL: () => eol,
      getLineMaxColumn: (line: number) => lines()[line - 1]!.length + 1,
    }),
    getVisibleRanges: () => [{ startLineNumber: top }],
    getScrollTop: () => scrollTop,
    getTopForLineNumber: (line: number) => (line - 1) * 20,
    setScrollTop: (value: number) => void (scrollTop = value),
    pushUndoStop: vi.fn(),
    executeEdits: vi.fn((_source: string, edits: Edit[]) => {
      const pieces = edits
        .map(({ range, text: next }) => ({
          start: offset(range.startLineNumber, range.startColumn),
          end: offset(range.endLineNumber, range.endColumn),
          next,
        }))
        .sort((left, right) => right.start - left.start);
      pieces.forEach((piece, index) => {
        if (index > 0) expect(piece.end).toBeLessThanOrEqual(pieces[index - 1]!.start);
      });
      for (const { start, end, next } of pieces) text = text.slice(0, start) + next + text.slice(end);
      return true;
    }),
  };
  return { editor: editor as never as Parameters<typeof applyLineEdits>[0], edits: editor.executeEdits, text: () => text, scrollTop: () => scrollTop };
}

describe('applyLineEdits', () => {
  it('turns any text into any other, touching only the lines that differ', () => {
    const texts = ['', 'a', 'a\n', 'a\nb\nc\n', 'a\nx\nc\n', 'new\na\nb\nc\n', 'a\nb\nc\nend', 'b\nc\n', 'a\nb', 'c\n\n\na\n', '\n'];
    for (const eol of ['\n', '\r\n']) {
      for (const from of texts) {
        for (const to of texts) {
          const fake = fakeEditor(from.replaceAll('\n', eol), eol);
          expect(applyLineEdits(fake.editor, to.replaceAll('\n', eol), 'test'), JSON.stringify([from, to])).toBe(true);
          expect(fake.text()).toBe(to.replaceAll('\n', eol));
        }
      }
    }
    const fake = fakeEditor('a\nb\nc\nd\n');
    applyLineEdits(fake.editor, 'top\na\nb\nc\nd\nend\n', 'test');
    expect(fake.edits.mock.calls[0]![1].map(({ text }) => text)).toEqual(['top\n', 'end\n']);
  });

  it('keeps the same lines in view when some appear above them', () => {
    const lines = Array.from({ length: 40 }, (_, index) => `line ${index}`).join('\n');
    const fake = fakeEditor(lines, '\n', 20);
    applyLineEdits(fake.editor, `---\nmood: calm\n---\n${lines}\nend`, 'test');
    expect(fake.scrollTop()).toBe((19 + 3) * 20);
  });

  it('leaves a text with other line ends to the caller', () => {
    const fake = fakeEditor('a\nb\n');
    expect(applyLineEdits({ ...fake.editor, executeEdits: () => false } as never, 'a\r\nb\r\n', 'test')).toBe(false);
  });
});
