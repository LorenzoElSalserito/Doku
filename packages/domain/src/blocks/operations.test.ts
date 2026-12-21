import { describe, expect, it } from 'vitest';
import { parseNote } from '../markdown/parse';
import {
  assignBlockId,
  blockIdAt,
  collapsedBlockLines,
  convertToBlocks,
  indentBlock,
  moveBlock,
  moveBlockTo,
  newBlockId,
  outdentBlock,
  setBlockCollapsed,
  splitBlock,
} from './operations';
import { ancestorsOf, blockAtLine, blockTitle, parseOutline } from './tree';

const at = (line: number, column = 2) => ({ line, column });
const join = (...lines: string[]) => lines.join('\n');

describe('outline tree', () => {
  const text = join('---', 'title: x', '---', '- a', '  k:: v', '  - b', '    - c', '- d', '', 'loose', '# Head');

  it('reads items with their own lines and subtree', () => {
    const outline = parseOutline(text);
    expect(outline.bodyStart).toBe(3);
    expect(outline.blocks.map((b) => [b.startLine, b.endLine, b.subtreeEnd, b.parent])).toEqual([
      [3, 4, 6, null],
      [5, 5, 6, 0],
      [6, 6, 6, 1],
      [7, 7, 7, null],
    ]);
    expect(outline.looseBlocks).toEqual([
      { startLine: 9, endLine: 9 },
      { startLine: 10, endLine: 10 },
    ]);
  });

  it('finds the innermost block, its ancestors and a readable title', () => {
    const outline = parseOutline(text);
    expect(blockAtLine(outline, 4)?.startLine).toBe(3);
    expect(blockAtLine(outline, 6)?.startLine).toBe(6);
    expect(blockAtLine(outline, 9)).toBeNull();
    expect(ancestorsOf(outline, blockAtLine(outline, 6)!).map((b) => b.startLine)).toEqual([3, 5]);
    const titled = parseOutline('- TODO Call [[Ada|Ada L.]] about [[Doku]] ^abc12345');
    expect(blockTitle(titled, titled.blocks[0]!)).toBe('Call Ada L. about Doku');
  });

  it('keeps CRLF and the missing final newline', () => {
    const crlf = '- a\r\n- b\r\n  - c';
    const result = moveBlock(crlf, at(1), 'up')!;
    expect(result.text).toBe('- b\r\n  - c\r\n- a');
  });
});

describe('indent and outdent', () => {
  it('indents a block with its children under the previous sibling', () => {
    const result = indentBlock(join('- a', '- b', '  - c', '- d'), at(1, 4))!;
    expect(result.text).toBe(join('- a', '  - b', '    - c', '- d'));
    expect(result.caret).toEqual({ line: 1, column: 6 });
    expect([result.startLine, result.endLine]).toEqual([1, 2]);
  });

  it('becomes the last child, aligned with the existing children', () => {
    const result = indentBlock(join('- a', '    - x', '- b'), at(2))!;
    expect(result.text).toBe(join('- a', '    - x', '    - b'));
  });

  it('follows tabs when the file indents with tabs (Logseq)', () => {
    expect(indentBlock(join('- a', '\t- x', '- b'), at(2))!.text).toBe(join('- a', '\t- x', '\t- b'));
    expect(indentBlock(join('- a', '\t- x', '\t- y'), at(2))!.text).toBe(join('- a', '\t- x', '\t\t- y'));
  });

  it('aligns on the text of a numbered parent', () => {
    expect(indentBlock(join('1. a', '2. b'), at(1, 3))!.text).toBe(join('1. a', '   2. b'));
  });

  it('cannot indent the first block of a level', () => {
    expect(indentBlock(join('- a', '  - b'), at(0))).toBeNull();
    expect(indentBlock(join('- a', '  - b'), at(1, 4))).toBeNull();
    expect(indentBlock('para', at(0))).toBeNull();
  });

  it('moves properties and lazy lines with the block', () => {
    const result = indentBlock(join('- a', '- b', '  id:: x', 'lazy'), at(1))!;
    expect(result.text).toBe(join('- a', '  - b', '    id:: x', '  lazy'));
  });

  it('outdents in place: the following siblings become children', () => {
    const result = outdentBlock(join('- a', '  - b', '    - c', '  - d', '- e'), at(1, 4))!;
    expect(result.text).toBe(join('- a', '- b', '  - c', '  - d', '- e'));
    expect(result.caret).toEqual({ line: 1, column: 2 });
  });

  it('cannot outdent a top-level block', () => {
    expect(outdentBlock(join('- a', '- b'), at(1))).toBeNull();
  });

  it('round-trips indent then outdent', () => {
    const text = join('- a', '- b', '  - c', '- d');
    const indented = indentBlock(text, at(1))!;
    expect(outdentBlock(indented.text, indented.caret)!.text).toBe(text);
  });
});

describe('move', () => {
  const text = join('- a', '  - a1', '- b', '- c', '  - c1');

  it('swaps a block and its children with the previous sibling', () => {
    const result = moveBlock(text, at(2), 'up')!;
    expect(result.text).toBe(join('- b', '- a', '  - a1', '- c', '  - c1'));
    expect(result.caret.line).toBe(0);
  });

  it('swaps with the next sibling and follows the caret', () => {
    const result = moveBlock(text, { line: 1, column: 5 }, 'down');
    expect(result).toBeNull();
    const down = moveBlock(text, at(0), 'down')!;
    expect(down.text).toBe(join('- b', '- a', '  - a1', '- c', '  - c1'));
    expect([down.caret.line, down.startLine, down.endLine]).toEqual([1, 1, 2]);
  });

  it('stays among its siblings', () => {
    expect(moveBlock(text, at(0), 'up')).toBeNull();
    expect(moveBlock(text, at(3), 'down')).toBeNull();
  });

  it('keeps blank lines between blocks where they are', () => {
    expect(moveBlock(join('- a', '', '- b'), at(2), 'up')!.text).toBe(join('- b', '', '- a'));
  });

  it('round-trips up then down', () => {
    const up = moveBlock(text, at(3), 'up')!;
    expect(moveBlock(up.text, up.caret, 'down')!.text).toBe(text);
  });

  it('drops a block after another one, at its level', () => {
    const result = moveBlockTo(text, 0, 4, 'after')!;
    expect(result.text).toBe(join('- b', '- c', '  - c1', '  - a', '    - a1'));
    expect([result.startLine, result.endLine]).toEqual([3, 4]);
  });

  it('drops a block before another one', () => {
    expect(moveBlockTo(text, 3, 0, 'before')!.text).toBe(join('- c', '  - c1', '- a', '  - a1', '- b'));
  });

  it('refuses to drop a block into itself', () => {
    expect(moveBlockTo(text, 0, 1, 'after')).toBeNull();
    expect(moveBlockTo(text, 0, 0, 'before')).toBeNull();
    expect(moveBlockTo(text, 0, 9, 'after')).toBeNull();
  });

  it('moves the last line of a file without a final newline', () => {
    expect(moveBlockTo(join('- a', '- b'), 1, 0, 'before')!.text).toBe(join('- b', '- a'));
  });
});

describe('collapse', () => {
  it('writes and removes collapsed:: true on a parent', () => {
    const text = join('- a', '  - b');
    const collapsed = setBlockCollapsed(text, 0, true)!;
    expect(collapsed).toBe(join('- a', '  collapsed:: true', '  - b'));
    expect(collapsedBlockLines(collapsed)).toEqual([0]);
    expect(setBlockCollapsed(collapsed, 0, false)).toBe(text);
  });

  it('does nothing on a block without children or already in that state', () => {
    expect(setBlockCollapsed('- a', 0, true)).toBeNull();
    expect(setBlockCollapsed(join('- a', '  - b'), 0, false)).toBeNull();
  });
});

describe('block ids', () => {
  it('adds ^id only when the block has none, read back by the parser', () => {
    const text = join('- first', '  more text', '  k:: v', '  - child');
    const result = assignBlockId(text, 0, () => 'abcd1234')!;
    expect(result).toEqual({ text: join('- first', '  more text ^abcd1234', '  k:: v', '  - child'), id: 'abcd1234' });
    expect(parseNote('n.md', result.text).blocks[0]!.id).toBe('abcd1234');
    expect(assignBlockId(result.text, 0, () => 'other')).toEqual({ text: result.text, id: 'abcd1234' });
    expect(blockIdAt(result.text, 1)).toBe('abcd1234');
  });

  it('reuses an id:: property', () => {
    expect(assignBlockId(join('- a', '  id:: 65f0'), 0, () => 'zz')!.id).toBe('65f0');
  });

  it('writes id:: when the block ends with code', () => {
    const text = join('- code', '  ```', '  x', '  ```');
    const result = assignBlockId(text, 0, () => 'k3k3k3k3')!;
    expect(result.text).toBe(join('- code', '  id:: k3k3k3k3', '  ```', '  x', '  ```'));
  });

  it('creates 8-character ids that are not taken', () => {
    const values = [0, 0, 0, 0, 0, 0, 0, 0, 0.99, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
    let i = 0;
    const id = newBlockId((candidate) => candidate === 'aaaaaaaa', () => values[i++ % values.length]!);
    expect(id).toMatch(/^[a-z0-9]{8}$/);
    expect(id).not.toBe('aaaaaaaa');
    expect(() => newBlockId(() => true)).toThrow('block-id-exhausted');
  });
});

describe('convert to blocks', () => {
  it('turns paragraphs, headings and code into top-level items', () => {
    const text = join('---', 'a: 1', '---', '# Title', '', 'One line', 'two lines', '', '- kept', '', '```', 'x', '```');
    expect(convertToBlocks(text)).toBe(
      join('---', 'a: 1', '---', '- # Title', '', '- One line', '  two lines', '', '- kept', '', '- ```', '  x', '  ```'),
    );
  });

  it('leaves an outline as it is', () => {
    const text = join('- a', '  - b');
    expect(convertToBlocks(text)).toBe(text);
  });

  it('gives a note made of loose text a block structure the parser reads', () => {
    const converted = convertToBlocks(join('Alpha', '', 'Beta'));
    expect(parseOutline(converted).blocks).toHaveLength(2);
    expect(parseOutline(converted).looseBlocks).toEqual([]);
  });
});

describe('Enter', () => {
  it('splits the text at the caret into a new sibling', () => {
    const result = splitBlock(join('- hello world', '- next'), { line: 0, column: 7 })!;
    expect(result.text).toBe(join('- hello', '- world', '- next'));
    expect(result.caret).toEqual({ line: 1, column: 2 });
  });

  it('creates an empty sibling after the children when they are hidden', () => {
    const text = join('- a', '  - b');
    expect(splitBlock(text, { line: 0, column: 3 }, { childrenHidden: true })!.text).toBe(join('- a', '  - b', '- '));
  });

  it('creates the first child when the children are visible', () => {
    const result = splitBlock(join('- a', '  k:: v', '  - b'), { line: 0, column: 3 })!;
    expect(result.text).toBe(join('- a', '  k:: v', '  - ', '  - b'));
    expect(result.caret).toEqual({ line: 2, column: 4 });
  });

  it('numbers the next item', () => {
    expect(splitBlock(join('1. a', '2. b'), { line: 0, column: 4 })!.text).toBe(join('1. a', '2. ', '2. b'));
  });

  it('adds an empty block above when the caret is at the start of the text', () => {
    const result = splitBlock('- text', { line: 0, column: 2 })!;
    expect(result.text).toBe(join('- ', '- text'));
    expect(result.caret).toEqual({ line: 1, column: 2 });
  });

  it('outdents an empty nested block', () => {
    expect(splitBlock(join('- a', '  - '), { line: 1, column: 4 })!.text).toBe(join('- a', '- '));
  });

  it('leaves Enter alone outside the first line of an item and in code', () => {
    expect(splitBlock(join('- a', '  more'), { line: 1, column: 3 })).toBeNull();
    expect(splitBlock('plain', { line: 0, column: 2 })).toBeNull();
    expect(splitBlock('- a', { line: 0, column: 0 })).toBeNull();
  });

  it('works at the end of a file without a final newline', () => {
    expect(splitBlock('- a', { line: 0, column: 3 })!.text).toBe(join('- a', '- '));
  });
});
