import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IndexBuilder } from './IndexBuilder.js';

describe('blocks named by backlinks', () => {
  let root: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(join(tmpdir(), 'doku-blocks-'));
  });

  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  async function backlinks(files: Record<string, string>) {
    for (const [path, content] of Object.entries(files)) await fs.writeFile(join(root, path), content, 'utf-8');
    const builder = new IndexBuilder(root, { store: null });
    await builder.build();
    return builder.index.backlinks('Plan.md').map(({ sourcePath, line, blockIds }) => ({ sourcePath, line, blockIds }));
  }

  it('says which blocks a line points to, once each', async () => {
    const hits = await backlinks({
      'Plan.md': '# Plan\n\n- Goal ^goal\n- Date ^date\n',
      'Diary.md': 'See [[Plan]].\n\nBoth ((goal)) and [[Plan#^date|the date]], again ((goal)).\n\n{{embed ((goal))}}\n',
    });
    expect(hits).toEqual([
      { sourcePath: 'Diary.md', line: 0, blockIds: undefined },
      { sourcePath: 'Diary.md', line: 2, blockIds: ['goal', 'date'] },
      { sourcePath: 'Diary.md', line: 4, blockIds: ['goal'] },
    ]);
  });

  it('keeps the blocks of a line whose first link is to the whole note', async () => {
    const hits = await backlinks({ 'Plan.md': '- Goal ^goal\n', 'Diary.md': '[[Plan]], mostly ((goal))\n' });
    expect(hits).toEqual([{ sourcePath: 'Diary.md', line: 0, blockIds: ['goal'] }]);
  });

  it('leaves out blocks of other notes with the same id written in the link', async () => {
    const hits = await backlinks({
      'Plan.md': '- Goal ^goal\n',
      'Other.md': '- Goal ^aim\n',
      'Diary.md': '[[Other#^aim]] and [[Plan#^goal]]\n',
    });
    expect(hits).toEqual([{ sourcePath: 'Diary.md', line: 0, blockIds: ['goal'] }]);
  });
});
