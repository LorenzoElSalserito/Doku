import { useMemo, useState, type CSSProperties } from 'react';
import { Icon } from '@doku/ui';
import { buildTagTree, type TagNode } from '@doku/domain';
import type { TagCount } from '@doku/application';
import { useDict, useI18n } from '../../i18n/I18nProvider.js';
import { useEmptyText } from '../vault/indexReady.js';
import { handleTreeKeyDown } from '../workspace/WorkspaceExplorer.js';

interface TagsSectionProps {
  tags: readonly TagCount[];
  /** Tag whose page is open, highlighted in the tree. */
  activeTag: string | null;
  onOpenTag: (tag: string) => void;
}

function visibleTags(nodes: readonly TagNode[], expanded: ReadonlySet<string>, out: string[] = []): string[] {
  for (const node of nodes) {
    out.push(node.name);
    if (expanded.has(node.name)) visibleTags(node.children, expanded, out);
  }
  return out;
}

/**
 * The "Tags" section of the vault (PRD V2.8.2): tags as a tree,
 * `area/sub` under `area`, each with how many notes carry it or a child.
 * A click opens the tag page; the chevron or ←/→ fold a branch.
 */
export function TagsSection({ tags, activeTag, onOpenTag }: TagsSectionProps) {
  const copy = useDict().tags;
  const emptyText = useEmptyText();
  const tree = useMemo(() => buildTagTree(tags), [tags]);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [focused, setFocused] = useState<string | null>(null);

  const toggle = (name: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  if (tree.length === 0) return <p className="workspace-explorer__empty">{emptyText(copy.empty)}</p>;

  const visible = visibleTags(tree, expanded);
  const tabStop = [focused, activeTag].find((name) => name && visible.includes(name)) ?? visible[0] ?? null;

  return (
    <div
      className="workspace-explorer tag-tree"
      role="tree"
      aria-label={copy.treeLabel}
      onKeyDown={(event) => handleTreeKeyDown(event, toggle)}
    >
      {tree.map((node) => (
        <TagTreeNode
          key={node.name}
          node={node}
          depth={0}
          expanded={expanded}
          activeTag={activeTag}
          tabStop={tabStop}
          onFocus={setFocused}
          onToggle={toggle}
          onOpenTag={onOpenTag}
        />
      ))}
    </div>
  );
}

function TagTreeNode({
  node,
  depth,
  expanded,
  activeTag,
  tabStop,
  onFocus,
  onToggle,
  onOpenTag,
}: {
  node: TagNode;
  depth: number;
  expanded: ReadonlySet<string>;
  activeTag: string | null;
  tabStop: string | null;
  onFocus: (name: string) => void;
  onToggle: (name: string) => void;
  onOpenTag: (tag: string) => void;
}) {
  const copy = useDict().tags;
  const { language } = useI18n();
  const hasChildren = node.children.length > 0;
  const open = hasChildren && expanded.has(node.name);
  const active = activeTag === node.name;
  const count = new Intl.NumberFormat(language).format(node.count);

  return (
    <div className="workspace-explorer__node">
      <button
        type="button"
        role="treeitem"
        aria-expanded={hasChildren ? open : undefined}
        aria-current={active ? 'page' : undefined}
        tabIndex={node.name === tabStop ? 0 : -1}
        data-path={node.name}
        className={`workspace-explorer__item tag-tree__item${active ? ' workspace-explorer__item--active' : ''}`}
        style={{ '--explorer-depth': depth } as CSSProperties}
        title={`#${node.name} · ${copy.notesCount.replace('{{count}}', count)}`}
        onFocus={() => onFocus(node.name)}
        onClick={() => onOpenTag(node.name)}
      >
        <span
          className={`workspace-explorer__chevron${open ? ' workspace-explorer__chevron--open' : ''}`}
          aria-hidden="true"
          onClick={
            hasChildren
              ? (event) => {
                  event.stopPropagation();
                  onToggle(node.name);
                }
              : undefined
          }
        >
          {hasChildren ? <Icon name="chevron-right" size={10} /> : null}
        </span>
        <span className="workspace-explorer__icon" aria-hidden="true">
          <Icon name="hash" size={14} />
        </span>
        <span className="workspace-explorer__name">{node.label}</span>
        <span className="tag-tree__count" aria-label={copy.notesCount.replace('{{count}}', count)}>
          {count}
        </span>
      </button>
      {open ? (
        <div role="group" className="workspace-explorer__children">
          {node.children.map((child) => (
            <TagTreeNode
              key={child.name}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              activeTag={activeTag}
              tabStop={tabStop}
              onFocus={onFocus}
              onToggle={onToggle}
              onOpenTag={onOpenTag}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
