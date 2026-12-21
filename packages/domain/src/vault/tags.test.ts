import { describe, expect, it } from 'vitest';
import { buildTagTree, isTagOrChild, tagWithAncestors } from './tags';

describe('hierarchical tags', () => {
  it('lists a tag with its ancestors', () => {
    expect(tagWithAncestors('area/sub/leaf')).toEqual(['area', 'area/sub', 'area/sub/leaf']);
    expect(tagWithAncestors('solo')).toEqual(['solo']);
  });

  it('matches a tag and its children, not its prefixes', () => {
    expect(isTagOrChild('area', 'area')).toBe(true);
    expect(isTagOrChild('area/sub', 'area')).toBe(true);
    expect(isTagOrChild('areas', 'area')).toBe(false);
  });

  it('builds a sorted tree, filling missing ancestors', () => {
    const tree = buildTagTree([
      { name: 'work', count: 3 },
      { name: 'work/client/acme', count: 2 },
      { name: 'idea', count: 5 },
      { name: 'work/admin', count: 1 },
    ]);
    expect(tree.map((node) => [node.name, node.count])).toEqual([
      ['idea', 5],
      ['work', 3],
    ]);
    const work = tree[1]!;
    expect(work.children.map((node) => [node.label, node.count])).toEqual([
      ['admin', 1],
      ['client', 2],
    ]);
    expect(work.children[1]!.children[0]).toMatchObject({ name: 'work/client/acme', label: 'acme', count: 2 });
  });
});
