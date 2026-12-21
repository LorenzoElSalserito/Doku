/**
 * Hierarchical tags (PRD V2.8.2): `#area/sub` is a child of `#area`, and
 * looking for `#area` finds its children too. Tags here are already
 * normalized (see `normalizeTag`): lower case, no `#`, no trailing `/`.
 */

/** `area/sub/leaf` → `['area', 'area/sub', 'area/sub/leaf']`. */
export function tagWithAncestors(tag: string): string[] {
  const parts = tag.split('/').filter((part) => part !== '');
  return parts.map((_, index) => parts.slice(0, index + 1).join('/'));
}

/** True when `tag` is `parent` or one of its descendants. */
export function isTagOrChild(tag: string, parent: string): boolean {
  return tag === parent || tag.startsWith(`${parent}/`);
}

export interface TagNode {
  /** Full tag (`area/sub`). */
  name: string;
  /** Last segment (`sub`). */
  label: string;
  /** Notes with this tag or a descendant. */
  count: number;
  children: TagNode[];
}

/**
 * Builds the tag tree from flat entries (each tag and every ancestor with
 * its note count). A missing ancestor is created with the largest count of
 * its children. Siblings are sorted by label.
 */
export function buildTagTree(entries: readonly { name: string; count: number }[]): TagNode[] {
  const nodes = new Map<string, TagNode>();
  const roots: TagNode[] = [];
  const ensure = (name: string): TagNode => {
    let node = nodes.get(name);
    if (node) return node;
    const slash = name.lastIndexOf('/');
    node = { name, label: name.slice(slash + 1), count: 0, children: [] };
    nodes.set(name, node);
    if (slash < 0) roots.push(node);
    else ensure(name.slice(0, slash)).children.push(node);
    return node;
  };
  for (const entry of entries) {
    const name = tagWithAncestors(entry.name).pop();
    if (name === undefined) continue;
    const node = ensure(name);
    node.count = Math.max(node.count, entry.count);
  }
  const settle = (list: TagNode[]): void => {
    list.sort((a, b) => a.label.localeCompare(b.label));
    for (const node of list) {
      settle(node.children);
      for (const child of node.children) node.count = Math.max(node.count, child.count);
    }
  };
  settle(roots);
  return roots;
}
